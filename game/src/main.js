// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and year-end.
// Click a seed card to choose it (its Owned strip buys one), a tool to pick it up, a bed to use
// the tool there, Sell to sell the harvest, End Day to grow the garden overnight.
// ?seed=N fixes the weather and pests. ?shot=start|play|harvest|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, CROPS, END_DAY_BUTTON, HARVEST_PANEL, SEED_CARDS, SELL_BUTTON, STEP, TOOL_BUTTONS, VIEW, plotRect } from './config.js';
import { createRandom } from './random.js';
import { TOOL_HARVEST, TOOL_PLANT, TOOL_WATER, TOOL_WEED, createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const state = world.state;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  window.__sprout = {
    get world() { return world; },
    get state() { return state; },
    get screen() { return scene.screen; },
    startGame: () => {},
  };
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const sfx = audio;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest, and reach 800 coins by Day 20.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.coins > best) {
      best = state.coins;
      saveBest(best);
    }
    announce(`The year is done. ${state.coins} coins. Best ${best}.`);
  }

  function drainSounds() {
    while (state.sfx.length > 0) sfx.play(state.sfx.shift());
  }

  function applyTool(plotIndex) {
    if (plotIndex < 0) return;
    if (state.tool === TOOL_PLANT) world.plantSeed(plotIndex);
    else if (state.tool === TOOL_WATER) world.waterPlot(plotIndex);
    else if (state.tool === TOOL_HARVEST) world.harvestCrop(plotIndex);
    else if (state.tool === TOOL_WEED) {
      if (!world.pullWeed(plotIndex)) {
        state.sfx.push('error');
      }
    }
    drainSounds();
  }

  function nearestPlot(x, y) {
    let bestIndex = -1;
    let bestDist = 130;
    for (let i = 0; i < state.plots.length; i += 1) {
      const rect = plotRect(i);
      const d = Math.hypot(rect.cx - x, rect.cy - y);
      if (d < bestDist) {
        bestDist = d;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  function inRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function handleClick(x, y) {
    sfx.ensure();
    if (screen === SCREEN_TITLE) {
      sfx.play('click');
      startGame();
      return;
    }
    if (screen === SCREEN_OVER) return;
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    // Seed cards: the Owned strip buys a seed, the rest of the card selects it.
    for (let i = 0; i < CROPS.length; i += 1) {
      const card = SEED_CARDS[i];
      if (inRect(x, y, card)) {
        if (y >= card.y + 134) {
          if (world.buySeed(i)) announce(`Bought one ${CROPS[i].name} seed.`);
        } else {
          state.selectedSeed = i;
          state.tool = TOOL_PLANT;
          sfx.play('click');
          announce(`${CROPS[i].name} seeds selected.`);
        }
        drainSounds();
        return;
      }
    }
    for (const btn of TOOL_BUTTONS) {
      if (inRect(x, y, btn)) {
        state.tool = btn.id;
        sfx.play('click');
        announce(`${btn.label} tool.`);
        return;
      }
    }
    if (inRect(x, y, SELL_BUTTON)) {
      world.sellHarvest();
      drainSounds();
      return;
    }
    if (inRect(x, y, END_DAY_BUTTON)) {
      if (world.endDay()) {
        drainSounds();
        if (state.over) endGame();
      }
      return;
    }
    if (inRect(x, y, HARVEST_PANEL)) return;
    // The garden: use the tool on the bed, and walk the gardener over.
    const plotIndex = world.plotAt(x, y);
    if (plotIndex >= 0) {
      applyTool(plotIndex);
      return;
    }
    if (y > 104 && y < 606) {
      state.gardener.tx = Math.max(40, Math.min(1240, x));
      state.gardener.ty = Math.max(150, Math.min(590, y));
      state.gardener.moving = true;
    }
  }

  function handleKeys() {
    if (input.wasPressed('Enter')) {
      if (screen === SCREEN_TITLE) {
        sfx.ensure();
        startGame();
      }
      return;
    }
    if (input.wasPressed('KeyM')) {
      const muted = sfx.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (input.wasPressed('KeyR') && screen === SCREEN_OVER) startGame();
      return;
    }
    if (input.wasPressed('KeyP')) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (input.wasPressed('Digit1')) { state.selectedSeed = 0; state.tool = TOOL_PLANT; }
    if (input.wasPressed('Digit2')) { state.selectedSeed = 1; state.tool = TOOL_PLANT; }
    if (input.wasPressed('Digit3')) { state.selectedSeed = 2; state.tool = TOOL_PLANT; }
    if (input.wasPressed('Digit4')) { state.selectedSeed = 3; state.tool = TOOL_PLANT; }
    if (input.wasPressed('KeyW')) state.tool = TOOL_WATER;
    if (input.wasPressed('KeyH')) state.tool = TOOL_HARVEST;
    if (input.wasPressed('KeyX')) state.tool = TOOL_WEED;
    if (input.wasPressed('KeyN')) {
      if (world.endDay()) {
        drainSounds();
        if (state.over) endGame();
      }
    }
    if (input.wasPressed('Space')) {
      const plotIndex = nearestPlot(state.gardener.x, state.gardener.y);
      applyTool(plotIndex);
    }
    // Walk the gardener with WASD or the arrow keys.
    const speed = 320;
    let mx = 0;
    let my = 0;
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) mx -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) mx += 1;
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) my -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) my += 1;
    if (mx !== 0 || my !== 0) {
      const g = state.gardener;
      const len = Math.hypot(mx, my);
      g.tx = Math.max(40, Math.min(1240, g.x + (mx / len) * speed * 0.12));
      g.ty = Math.max(150, Math.min(590, g.y + (my / len) * speed * 0.12));
      g.moving = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      let click;
      while ((click = input.consumeClick()) !== null) handleClick(click.x, click.y);
      handleKeys();
      accumulator += elapsed;
      while (accumulator >= STEP) {
        world.update(STEP);
        accumulator -= STEP;
      }
      drainSounds();
    } else {
      handleKeys();
      let click;
      while ((click = input.consumeClick()) !== null) {
        // On the title and pause screens a click starts or resumes; on the year-end
        // screen clicks are ignored (R restarts).
        if (screen === SCREEN_TITLE || screen === SCREEN_PAUSED) handleClick(click.x, click.y);
      }
    }
    input.endFrame();
    renderer.draw(state, screen, best);
  }

  window.__sprout = {
    get world() { return world; },
    get state() { return state; },
    get screen() { return screen; },
    startGame,
  };
  announce('Sprout Seasons. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
