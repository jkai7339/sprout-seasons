// Sprout Seasons — the rules and state, with no drawing and no browser in it: the beds and
// plots, the gardener with the watering can, planting, watering, harvesting, weeds and aphids,
// the shop and the sell stand, the days, the weather and the seasons. Actions return true when
// they did something; every action queues a sound name in state.sfx for main.js to play.
import { BEDS, CROPS, DAYS_PER_SEASON, GOAL_COINS, PLOTS_PER_BED, SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS, WEATHERS, plotRect, seasonOf } from './config.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_WEED = 'weed';

const MAX_WEEDS = 3;
const MAX_APHIDS = 2;
const GARDENER_SPEED = 320;

function emptyPlot() {
  return { crop: -1, progress: 0, moisture: 1, weed: false, aphid: false };
}

/** Growth stage 0..4 of a plot (-1 when empty): sprout, leaves, bush, buds, ripe fruit. */
export function stageOf(plot) {
  if (plot.crop < 0) return -1;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.days) return 4;
  return Math.min(3, Math.floor((plot.progress / crop.days) * 4));
}

/** Daily growth of `crop` in `season`: favoured crops grow half again as fast, hated ones half. */
export function growthGain(crop, season) {
  if (crop.fav === season) return 1.5;
  if (crop.hate === season) return 0.5;
  return 1;
}

export function createWorld(random) {
  const state = {
    day: 1,
    weather: 'Sunny',
    coins: START_COINS,
    seeds: [...START_SEEDS],
    harvest: [0, 0, 0, 0],
    plots: [],
    tool: TOOL_PLANT,
    selectedSeed: 0,
    gardener: { x: 640, y: 330, tx: 640, ty: 330, moving: false, facing: 1, action: null, actionT: 0, actionPlot: -1 },
    particles: [],
    floaters: [],
    toasts: [],
    sfx: [],
    banner: { text: '', sub: '', t: 0 },
    time: 0,
    over: false,
    won: false,
    harvestedTotal: 0,
    earnedTotal: 0,
    rainTimer: 0,
  };

  function reset() {
    state.day = 1;
    state.weather = rollWeather();
    state.coins = START_COINS;
    state.seeds = [...START_SEEDS];
    state.harvest = [0, 0, 0, 0];
    state.plots = [];
    for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) state.plots.push(emptyPlot());
    state.tool = TOOL_PLANT;
    state.selectedSeed = 0;
    state.gardener = { x: 640, y: 330, tx: 640, ty: 330, moving: false, facing: 1, action: null, actionT: 0, actionPlot: -1 };
    state.particles = [];
    state.floaters = [];
    state.toasts = [];
    state.sfx = [];
    state.banner = { text: `Day 1 — ${SEASONS[0].name}`, sub: weatherLine(), t: 1.2 };
    state.time = 0;
    state.over = false;
    state.won = false;
    state.harvestedTotal = 0;
    state.earnedTotal = 0;
  }

  function weatherLine() {
    return state.weather === 'Rainy' ? 'Rain waters every bed for free' : state.weather === 'Cloudy' ? 'A soft grey day' : 'A bright sunny day';
  }

  function rollWeather() {
    const r = random.next();
    return r < 0.55 ? 'Sunny' : r < 0.8 ? 'Cloudy' : 'Rainy';
  }

  function toast(text) {
    state.toasts.push({ text, t: 3 });
    if (state.toasts.length > 3) state.toasts.shift();
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, t: 1.4 });
  }

  function puff(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-speed, speed), vy: random.range(-speed * 1.4, -speed * 0.3),
        life: random.range(0.4, 0.9), max: 0.9, kind: 'puff', color, size: random.range(3, 6),
      });
    }
  }

  function droplets(plot) {
    const r = plotRect(plot);
    for (let i = 0; i < 14; i += 1) {
      state.particles.push({
        x: r.cx + random.range(-46, 46), y: r.y + 6,
        vx: random.range(-12, 12), vy: random.range(140, 240),
        life: random.range(0.3, 0.55), max: 0.55, kind: 'drop', color: '#5db9e8', size: random.range(2, 4),
      });
    }
  }

  function sparkles(plot) {
    const r = plotRect(plot);
    for (let i = 0; i < 12; i += 1) {
      state.particles.push({
        x: r.cx + random.range(-40, 40), y: r.cy + random.range(-30, 30),
        vx: random.range(-30, 30), vy: random.range(-70, -20),
        life: random.range(0.5, 0.9), max: 0.9, kind: 'spark', color: '#ffd23f', size: random.range(2, 4),
      });
    }
  }

  function gardenerActs(action, plotIndex) {
    const g = state.gardener;
    g.action = action;
    g.actionT = 0.55;
    g.actionPlot = plotIndex;
    if (plotIndex >= 0) {
      const r = plotRect(plotIndex);
      g.tx = Math.max(40, Math.min(1240, r.cx));
      g.ty = Math.max(150, Math.min(590, r.y + r.h + 26));
      g.moving = true;
    }
  }

  function plantSeed(plotIndex) {
    const plot = state.plots[plotIndex];
    if (!plot || plot.crop >= 0) return false;
    const crop = CROPS[state.selectedSeed];
    if (state.seeds[state.selectedSeed] <= 0) {
      toast(`No ${crop.name} seeds — buy more below`);
      state.sfx.push('error');
      return false;
    }
    state.seeds[state.selectedSeed] -= 1;
    plot.crop = state.selectedSeed;
    plot.progress = 0;
    plot.weed = false;
    plot.aphid = false;
    gardenerActs('plant', plotIndex);
    puff(plotRect(plotIndex).cx, plotRect(plotIndex).cy + 20, '#8a6a45', 8, 40);
    state.sfx.push('plant');
    return true;
  }

  function waterPlot(plotIndex) {
    const plot = state.plots[plotIndex];
    if (!plot || plot.crop < 0) {
      toast('Water a planted bed — nothing grows here yet');
      state.sfx.push('error');
      return false;
    }
    if (plot.moisture >= 2) {
      toast('That bed is already soaked');
      state.sfx.push('error');
      return false;
    }
    plot.moisture += 1;
    gardenerActs('water', plotIndex);
    droplets(plotIndex);
    state.sfx.push('water');
    return true;
  }

  function harvestCrop(plotIndex) {
    const plot = state.plots[plotIndex];
    if (!plot || plot.crop < 0) return false;
    const crop = CROPS[plot.crop];
    if (plot.progress < crop.days) {
      toast(`${crop.name} is not ripe yet — stage ${stageOf(plot) + 1} of 5`);
      state.sfx.push('error');
      return false;
    }
    state.harvest[plot.crop] += 1;
    state.harvestedTotal += 1;
    const r = plotRect(plotIndex);
    floater(r.cx, r.y - 6, `+1 ${crop.name}`, '#2f7d2f');
    sparkles(plotIndex);
    gardenerActs('harvest', plotIndex);
    plot.crop = -1;
    plot.progress = 0;
    state.sfx.push('harvest');
    return true;
  }

  function pullWeed(plotIndex) {
    const plot = state.plots[plotIndex];
    if (!plot) return false;
    const r = plotRect(plotIndex);
    if (plot.weed) {
      plot.weed = false;
      gardenerActs('weed', plotIndex);
      floater(r.cx, r.y - 6, 'Weed pulled', '#7a5a2e');
      state.sfx.push('weed');
      return true;
    }
    if (plot.aphid) {
      plot.aphid = false;
      gardenerActs('weed', plotIndex);
      floater(r.cx, r.y - 6, 'Aphids shooed!', '#7a5a2e');
      state.sfx.push('weed');
      return true;
    }
    return false;
  }

  function buySeed(cropIndex) {
    const crop = CROPS[cropIndex];
    if (state.coins < crop.seedCost) {
      toast(`Not enough coins for ${crop.name} seeds (${crop.seedCost})`);
      state.sfx.push('error');
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropIndex] += 1;
    state.sfx.push('coin');
    return true;
  }

  function harvestValue() {
    let total = 0;
    for (let i = 0; i < CROPS.length; i += 1) total += state.harvest[i] * CROPS[i].sell;
    return total;
  }

  function sellHarvest() {
    const value = harvestValue();
    if (value <= 0) {
      toast('Nothing harvested to sell yet');
      state.sfx.push('error');
      return false;
    }
    state.coins += value;
    state.earnedTotal += value;
    state.harvest = [0, 0, 0, 0];
    floater(930, 640, `+${value} coins`, '#b8860b');
    state.sfx.push('coin');
    toast(`Sold the harvest for ${value} coins`);
    return true;
  }

  function spawnPests() {
    const weeds = state.plots.filter((p) => p.weed).length;
    const aphids = state.plots.filter((p) => p.aphid).length;
    if (weeds < MAX_WEEDS && random.chance(0.35)) {
      const grown = state.plots.map((p, i) => (p.crop >= 0 && !p.weed ? i : -1)).filter((i) => i >= 0);
      if (grown.length > 0) {
        const pick = grown[Math.floor(random.next() * grown.length)];
        state.plots[pick].weed = true;
        toast('A weed sprouted in one of your beds!');
      }
    }
    if (aphids < MAX_APHIDS && random.chance(0.22)) {
      const grown = state.plots.map((p, i) => (p.crop >= 0 && !p.aphid ? i : -1)).filter((i) => i >= 0);
      if (grown.length > 0) {
        const pick = grown[Math.floor(random.next() * grown.length)];
        state.plots[pick].aphid = true;
        toast('Aphids! They nibble growth until you shoo them');
      }
    }
  }

  /** End the day: crops grow on watered soil, soil dries, pests may arrive, the season turns. */
  function endDay() {
    if (state.over || state.banner.t > 0.6) return false;
    const season = seasonOf(state.day);
    const rainy = state.weather === 'Rainy';
    for (const plot of state.plots) {
      if (plot.crop < 0) continue;
      if (!plot.weed && plot.moisture > 0) {
        plot.progress += growthGain(CROPS[plot.crop], season);
        if (plot.aphid) plot.progress = Math.max(0, plot.progress - 0.5);
      }
      plot.moisture = rainy ? 2 : Math.max(0, plot.moisture - 1);
    }
    spawnPests();
    const oldSeason = season;
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      state.sfx.push(state.won ? 'win' : 'lose');
      return true;
    }
    state.weather = rollWeather();
    if (state.weather === 'Rainy') {
      for (const plot of state.plots) plot.moisture = 2;
      toast('Rain! Every bed is watered for free');
      state.sfx.push('rain');
    }
    const newSeason = seasonOf(state.day);
    if (newSeason !== oldSeason) {
      const favoured = CROPS.find((c) => c.fav === newSeason);
      toast(favoured
        ? `${SEASONS[newSeason].name} has arrived — ${favoured.name} grows fast now`
        : `${SEASONS[newSeason].name} has arrived — growth slows in the cold`);
      state.sfx.push('season');
    } else {
      state.sfx.push('day');
    }
    state.banner = { text: `Day ${state.day} — ${SEASONS[newSeason].name}`, sub: weatherLine(), t: 1.6 };
    return true;
  }

  function plotAt(x, y) {
    for (let i = 0; i < state.plots.length; i += 1) {
      const r = plotRect(i);
      if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 4 && y <= r.y + r.h + 4) return i;
    }
    return -1;
  }

  function update(dt) {
    state.time += dt;
    const g = state.gardener;
    if (g.moving) {
      const dx = g.tx - g.x;
      const dy = g.ty - g.y;
      const dist = Math.hypot(dx, dy);
      const step = GARDENER_SPEED * dt;
      if (dist <= step) {
        g.x = g.tx;
        g.y = g.ty;
        g.moving = false;
      } else {
        g.x += (dx / dist) * step;
        g.y += (dy / dist) * step;
        g.facing = dx < -2 ? -1 : dx > 2 ? 1 : g.facing;
      }
    }
    if (g.actionT > 0) {
      g.actionT -= dt;
      if (g.actionT <= 0) g.action = null;
    }
    if (state.banner.t > 0) state.banner.t -= dt;
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) { state.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'drop') p.vy += 500 * dt;
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.t -= dt;
      f.y -= 26 * dt;
      if (f.t <= 0) state.floaters.splice(i, 1);
    }
    for (let i = state.toasts.length - 1; i >= 0; i -= 1) {
      state.toasts[i].t -= dt;
      if (state.toasts[i].t <= 0) state.toasts.splice(i, 1);
    }
    if (state.weather === 'Rainy') {
      state.rainTimer -= dt;
      if (state.rainTimer <= 0) {
        state.rainTimer = 0.12;
        state.particles.push({
          x: random.range(0, 1280), y: -8,
          vx: -30, vy: random.range(300, 420),
          life: 1.1, max: 1.1, kind: 'rain', color: '#7fb8d9', size: 2,
        });
      }
    }
    // Drifting petals in spring, leaves in autumn, snowflakes in winter: pure ambience.
    if (random.chance(dt * 0.9)) {
      const season = seasonOf(state.day);
      const colors = ['#ff9ecb', '#fff3b0', '#ff9f43', '#ffffff'];
      state.particles.push({
        x: random.range(0, 1280), y: -8,
        vx: random.range(-24, 8), vy: random.range(22, 46),
        life: random.range(6, 9), max: 9, kind: 'drift', color: colors[season], size: random.range(3, 5),
      });
    }
  }

  reset();
  return {
    state, reset, plantSeed, waterPlot, harvestCrop, pullWeed, buySeed, sellHarvest,
    endDay, plotAt, update, harvestValue, stageOf,
  };
}
