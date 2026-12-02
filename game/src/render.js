// Sprout Seasons — everything the eye sees, drawn on one canvas: the season-tinted sky and
// grass, the three beds with their crops at every stage, the gardener with the watering can in
// hand, the season calendar, the seed and harvest inventory, the tools, and the title, pause,
// day-banner and year-end screens. No drawing code lives anywhere else.
import { BED, BOTTOM_BAR, CALENDAR, CROPS, DAYS_PER_SEASON, END_DAY_BUTTON, GOAL_COINS, HARVEST_PANEL, PLOTS_PER_BED, SEASONS, SEED_CARDS, SELL_BUTTON, TOOL_BUTTONS, TOP_BAR, TOTAL_DAYS, VIEW, plotRect, seasonOf } from './config.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    const season = SEASONS[seasonOf(state.day)];
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(0.55, season.skyBottom);
    grad.addColorStop(0.551, season.grass);
    grad.addColorStop(1, season.grass);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A few soft clouds drifting with the clock, faint enough to leave the calendar readable.
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((state.time * 6 + i * 430) % 1400) - 60;
      ellipse(ctx, cx, 84 + i * 14, 46, 13);
      ellipse(ctx, cx + 30, 88 + i * 14, 34, 11);
    }
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(28, 58, 26, 0.88)';
    ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
    // Sprout logo + title.
    leaf(ctx, 40, 34, 18, -0.7, '#7ed957');
    leaf(ctx, 44, 34, 18, -2.4, '#4da34d');
    text(ctx, 'SPROUT SEASONS', 56, 37, 24, '#ffffff', 'left', '800');
    // Coins.
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(330, 29, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${state.coins}`, 350, 37, 24, '#ffd23f', 'left', '800');
    text(ctx, 'coins', 350 + ctx.measureText(`${state.coins}`).width + 8, 37, 15, '#d8e8c8');
    // Day and season.
    const season = SEASONS[seasonOf(state.day)];
    text(ctx, `Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 560, 37, 22, '#ffffff', 'left', '800');
    ctx.fillStyle = season.accent;
    roundRect(ctx, 700, 12, 128, 34, 17);
    ctx.fill();
    text(ctx, season.name.toUpperCase(), 764, 36, 18, '#20301a', 'center', '800');
    // Weather.
    text(ctx, state.weather, 860, 37, 20, '#ffffff', 'left', '700');
    // Goal progress.
    const goalW = 200;
    const frac = Math.min(1, state.coins / GOAL_COINS);
    text(ctx, `Goal ${GOAL_COINS}`, 1000, 24, 14, '#d8e8c8');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 1000, 30, goalW, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, 1000, 30, Math.max(12, goalW * frac), 12, 6);
    ctx.fill();
  }

  function drawCalendar(state) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h);
    const groupW = (VIEW.width - 32 - 3 * 18) / 4;
    for (let s = 0; s < 4; s += 1) {
      const gx = 16 + s * (groupW + 18);
      text(ctx, SEASONS[s].short, gx, CALENDAR.y + 15, 11, '#5a6b52', 'left', '800');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNum = s * DAYS_PER_SEASON + d + 1;
        const cx = gx + d * ((groupW - 4) / DAYS_PER_SEASON) + 2;
        const cy = CALENDAR.y + 19;
        const cw = (groupW - 4) / DAYS_PER_SEASON - 4;
        const ch = 22;
        const past = dayNum < state.day;
        const today = dayNum === state.day && !state.over;
        ctx.fillStyle = past ? SEASONS[s].accent : 'rgba(255,255,255,0.85)';
        roundRect(ctx, cx, cy, cw, ch, 5);
        ctx.fill();
        if (today) {
          ctx.strokeStyle = '#b8860b';
          ctx.lineWidth = 3;
          roundRect(ctx, cx - 1, cy - 1, cw + 2, ch + 2, 6);
          ctx.stroke();
        }
        text(ctx, `${dayNum}`, cx + cw / 2, cy + 16, 13, past ? '#ffffff' : '#33402e', 'center', today ? '800' : '600');
      }
    }
  }

  function drawCrop(plot, time) {
    const crop = CROPS[plot.crop];
    const r = plotRect(statePlotsIndex(plot));
    const cx = r.cx;
    const baseY = r.y + r.h - 14;
    const sway = Math.sin(time * 1.6 + plotSwaySeed(plot)) * 2;
    const stage = stageOf(plot);
    ctx.fillStyle = crop.leaf;
    if (stage === 0) {
      leaf(ctx, cx - 4, baseY, 14, -0.9, crop.leaf);
      leaf(ctx, cx + 4, baseY, 14, -2.2, crop.leaf);
    } else if (stage === 1) {
      leaf(ctx, cx, baseY - 4, 20, -1.2, crop.leaf);
      leaf(ctx, cx - 8, baseY, 16, -0.6, crop.leaf);
      leaf(ctx, cx + 8, baseY, 16, -2.5, crop.leaf);
    } else if (stage === 2) {
      for (let i = 0; i < 5; i += 1) leaf(ctx, cx + sway * 0.4, baseY - 8 - i * 3, 26, -1.9 + i * 0.55, crop.leaf);
      ctx.fillStyle = '#2f7d33';
      ellipse(ctx, cx, baseY - 6, 16, 9);
    } else if (stage === 3) {
      for (let i = 0; i < 5; i += 1) leaf(ctx, cx + sway * 0.5, baseY - 12 - i * 3, 30, -1.9 + i * 0.55, crop.leaf);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i += 1) ellipse(ctx, cx - 14 + i * 14, baseY - 34, 5, 5);
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i += 1) ellipse(ctx, cx - 14 + i * 14, baseY - 34, 2, 2);
    } else {
      drawRipeFruit(crop, cx + sway * 0.5, baseY);
    }
    // Growth pips: how far along this crop is.
    if (stage >= 0 && stage < 4) {
      const frac = plot.progress / crop.days;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, cx - 22, r.y + 8, 44, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#7ed957';
      roundRect(ctx, cx - 22, r.y + 8, 44 * Math.min(1, frac), 6, 3);
      ctx.fill();
    }
  }

  function statePlotsIndex(plot) {
    return currentPlots.indexOf(plot);
  }
  let currentPlots = [];

  function plotSwaySeed(plot) {
    return currentPlots.indexOf(plot) * 1.7;
  }

  function drawRipeFruit(crop, cx, baseY) {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 5; i += 1) leaf(ctx, cx, baseY - 14 - i * 2, 30, -1.9 + i * 0.55, crop.leaf);
    if (crop.id === 'sunberry') {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-16, -26], [0, -34], [16, -26], [-8, -18], [10, -18]]) ellipse(ctx, cx + dx, baseY + dy, 7, 7);
      ctx.fillStyle = crop.fruitDark;
      ellipse(ctx, cx, baseY - 34, 3, 3);
    } else if (crop.id === 'ambercarrot') {
      ctx.fillStyle = crop.leaf;
      for (let i = 0; i < 4; i += 1) leaf(ctx, cx, baseY - 26, 24, -1.7 + i * 0.5, '#5db85d');
      // Only the orange shoulders show above the soil; the root stays buried.
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 9, baseY - 10);
      ctx.lineTo(cx + 9, baseY - 10);
      ctx.lineTo(cx, baseY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = crop.fruitDark;
      ctx.fillRect(cx - 9, baseY - 10, 18, 3);
    } else if (crop.id === 'moonmelon') {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx, baseY - 14, 20, 16);
      ctx.strokeStyle = crop.fruitDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 20, baseY - 14);
      ctx.quadraticCurveTo(cx, baseY - 34, cx + 20, baseY - 14);
      ctx.stroke();
    } else {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx, baseY - 12, 24, 19);
      ctx.fillStyle = crop.fruitDark;
      ctx.lineWidth = 2;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, baseY - 30);
        ctx.quadraticCurveTo(cx + dx * 1.3, baseY - 12, cx + dx, baseY + 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a4a1e';
      ctx.fillRect(cx - 2, baseY - 34, 4, 8);
    }
  }

  function drawPlot(plot, index, state) {
    const r = plotRect(index);
    const moist = plot.moisture;
    ctx.fillStyle = moist === 2 ? '#4a3220' : moist === 1 ? '#5d4028' : '#7a5a38';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
      ctx.stroke();
    }
    if (plot.crop >= 0) drawCrop(plot, state.time);
    // Moisture drops, bottom-left of the plot.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < moist ? '#5db9e8' : 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(r.x + 16 + i * 16, r.y + r.h - 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Weed: spiky grey-green tuft. Aphid: a dark cluster with a warning bubble.
    if (plot.weed) {
      ctx.strokeStyle = '#8a9a5b';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) {
        const wx = r.x + r.w - 34 + i * 9;
        ctx.beginPath();
        ctx.moveTo(wx, r.y + r.h - 18);
        ctx.lineTo(wx + (i % 2 === 0 ? -4 : 4), r.y + r.h - 44);
        ctx.stroke();
      }
      text(ctx, '!', r.x + r.w - 14, r.y + 22, 20, '#ffe066', 'center', '800');
    }
    if (plot.aphid) {
      ctx.fillStyle = '#2b2b2b';
      for (const [dx, dy] of [[-6, 0], [4, -4], [8, 4], [0, 6]]) ellipse(ctx, r.x + r.w - 24 + dx, r.y + 30 + dy, 3, 3);
      text(ctx, '!', r.x + r.w - 14, r.y + 22, 20, '#ff6b6b', 'center', '800');
    }
  }

  function drawGardener(state) {
    const g = state.gardener;
    const bob = g.moving ? Math.sin(state.time * 12) * 2 : 0;
    const x = g.x;
    const y = g.y + bob;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, x, g.y + 26, 22, 6);
    // Body: green overalls.
    ctx.fillStyle = '#3f7d33';
    roundRect(ctx, x - 13, y - 6, 26, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#2f5e26';
    ctx.fillRect(x - 13, y + 8, 26, 5);
    // Head and straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c25a';
    ellipse(ctx, x, y - 22, 17, 5);
    ctx.beginPath();
    ctx.arc(x, y - 24, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(x - 9, y - 27, 18, 3);
    // The watering can, always in hand.
    const canX = x + 16 * g.facing;
    ctx.fillStyle = '#7fa8c9';
    roundRect(ctx, canX - 9, y - 4, 18, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#5d84a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(canX + 9 * g.facing, y + 2);
    ctx.lineTo(canX + 20 * g.facing, y - 8);
    ctx.stroke();
    ctx.fillStyle = '#5d84a3';
    ellipse(ctx, canX + 21 * g.facing, y - 9, 3, 3);
    ctx.strokeStyle = '#5d84a3';
    ctx.beginPath();
    ctx.arc(canX - 10, y + 3, 6, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    // Watering: droplets fall from the spout onto the plot.
    if (g.action === 'water' && g.actionT > 0) {
      ctx.fillStyle = '#5db9e8';
      for (let i = 0; i < 6; i += 1) {
        const t = (g.actionT * 3 + i * 0.35) % 1;
        ellipse(ctx, canX + 21 * g.facing + (i % 2 === 0 ? 3 : -3), y + 8 + t * 46, 2.5, 4);
      }
    }
    // A little sparkle when planting or harvesting.
    if ((g.action === 'plant' || g.action === 'harvest') && g.actionT > 0) {
      ctx.fillStyle = '#ffd23f';
      ellipse(ctx, x + 10 * g.facing, y - 30, 3, 3);
      ellipse(ctx, x - 6 * g.facing, y - 36, 2, 2);
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.max);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'drop' || p.kind === 'rain') {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size * 2, p.size, p.size * 4);
      } else if (p.kind === 'spark') {
        ellipse(ctx, p.x, p.y, p.size, p.size);
      } else if (p.kind === 'drift') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      } else {
        ellipse(ctx, p.x, p.y, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, f.t / 1.4);
      text(ctx, f.text, f.x, f.y, 17, f.color, 'center', '800');
    }
    ctx.globalAlpha = 1;
  }

  function drawBottomBar(state) {
    ctx.fillStyle = 'rgba(28, 58, 26, 0.92)';
    ctx.fillRect(BOTTOM_BAR.x, BOTTOM_BAR.y, BOTTOM_BAR.w, BOTTOM_BAR.h);
    // Seed cards: the seed inventory, click to choose what to plant.
    text(ctx, 'SEEDS — click to plant', 16, 612, 12, '#d8e8c8', 'left', '800');
    for (let i = 0; i < CROPS.length; i += 1) {
      const card = SEED_CARDS[i];
      const crop = CROPS[i];
      const selected = state.tool === 'plant' && state.selectedSeed === i;
      ctx.fillStyle = selected ? '#fff3b0' : 'rgba(255,255,255,0.12)';
      roundRect(ctx, card.x, card.y, card.w, card.h, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffd23f';
        ctx.lineWidth = 3;
        roundRect(ctx, card.x, card.y, card.w, card.h, 10);
        ctx.stroke();
      }
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, card.x + card.w / 2, card.y + 30, 16, 13);
      ctx.fillStyle = crop.fruitDark;
      ellipse(ctx, card.x + card.w / 2, card.y + 30, 6, 5);
      text(ctx, crop.name, card.x + card.w / 2, card.y + 62, 14, '#ffffff', 'center', '700');
      text(ctx, crop.blurb, card.x + card.w / 2, card.y + 80, 11, '#d8e8c8', 'center');
      text(ctx, `${crop.days}d  ·  sells ${crop.sell}`, card.x + card.w / 2, card.y + 100, 12, '#ffffff', 'center');
      text(ctx, `Cost ${crop.seedCost}`, card.x + card.w / 2, card.y + 122, 12, '#ffd23f', 'center', '700');
      const owned = state.seeds[i];
      ctx.fillStyle = owned > 0 ? '#7ed957' : '#ff6b6b';
      roundRect(ctx, card.x + 14, card.y + 134, card.w - 28, 26, 6);
      ctx.fill();
      text(ctx, `Owned × ${owned}`, card.x + card.w / 2, card.y + 152, 13, '#20301a', 'center', '800');
    }
    // Tool buttons.
    text(ctx, 'TOOLS', 520, 612, 12, '#d8e8c8', 'left', '800');
    for (const btn of TOOL_BUTTONS) {
      const selected = state.tool === btn.id;
      ctx.fillStyle = selected ? '#ffd23f' : 'rgba(255,255,255,0.14)';
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
        ctx.stroke();
      }
      text(ctx, btn.label, btn.x + btn.w / 2, btn.y + 36, 17, selected ? '#20301a' : '#ffffff', 'center', '800');
      text(ctx, `key ${btn.key}`, btn.x + btn.w / 2, btn.y + 60, 12, selected ? '#5a4a00' : '#d8e8c8', 'center');
    }
    // Harvest inventory + sell.
    text(ctx, 'HARVEST', HARVEST_PANEL.x, 612, 12, '#d8e8c8', 'left', '800');
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, HARVEST_PANEL.x, HARVEST_PANEL.y, HARVEST_PANEL.w, HARVEST_PANEL.h, 10);
    ctx.fill();
    let totalValue = 0;
    for (let i = 0; i < CROPS.length; i += 1) {
      const hx = HARVEST_PANEL.x + 12 + i * 78;
      ctx.fillStyle = CROPS[i].fruit;
      ellipse(ctx, hx + 10, HARVEST_PANEL.y + 34, 10, 8);
      text(ctx, `× ${state.harvest[i]}`, hx + 26, HARVEST_PANEL.y + 39, 15, '#ffffff', 'left', '700');
      totalValue += state.harvest[i] * CROPS[i].sell;
    }
    text(ctx, `Basket worth ${totalValue} coins`, HARVEST_PANEL.x + HARVEST_PANEL.w - 12, HARVEST_PANEL.y + 70, 13, '#ffd23f', 'right', '700');
    ctx.fillStyle = totalValue > 0 ? '#7ed957' : 'rgba(255,255,255,0.2)';
    roundRect(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 10);
    ctx.fill();
    text(ctx, 'Sell harvest', SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 36, 18, totalValue > 0 ? '#20301a' : '#d8e8c8', 'center', '800');
    text(ctx, totalValue > 0 ? `+${totalValue} coins` : 'nothing yet', SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 60, 12, totalValue > 0 ? '#20301a' : '#d8e8c8', 'center');
    // End Day.
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 3;
    roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 12);
    ctx.stroke();
    text(ctx, 'End Day', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 66, 26, '#20301a', 'center', '800');
    text(ctx, 'crops grow · N key', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 94, 13, '#5a4a00', 'center');
    text(ctx, 'soil dries overnight', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 114, 13, '#5a4a00', 'center');
    text(ctx, 'water carries the day', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 134, 13, '#5a4a00', 'center');
  }

  function drawToasts(state) {
    let y = 596;
    for (let i = state.toasts.length - 1; i >= 0; i -= 1) {
      const t = state.toasts[i];
      ctx.globalAlpha = Math.min(1, t.t);
      const w = ctx.measureText(t.text).width + 28;
      ctx.fillStyle = 'rgba(20, 30, 18, 0.85)';
      roundRect(ctx, 16, y - 24, w, 30, 8);
      ctx.fill();
      text(ctx, t.text, 30, y - 3, 14, '#ffffff');
      y -= 36;
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(state) {
    if (state.banner.t <= 0) return;
    const alpha = Math.min(1, state.banner.t);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(20, 30, 18, 0.55)';
    ctx.fillRect(0, 250, VIEW.width, 110);
    text(ctx, state.banner.text, VIEW.width / 2, 300, 40, '#ffffff', 'center', '800');
    text(ctx, state.banner.sub, VIEW.width / 2, 336, 19, '#d8e8c8', 'center');
    ctx.globalAlpha = 1;
  }

  function overlayPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(16, 28, 16, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fdf8e7';
    roundRect(ctx, 290, 130, 700, 470, 18);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    roundRect(ctx, 290, 130, 700, 470, 18);
    ctx.stroke();
    text(ctx, title, 640, 196, 44, '#20301a', 'center', '800');
    let y = 246;
    for (const line of lines) {
      text(ctx, line, 640, y, 19, '#33402e', 'center');
      y += 32;
    }
    return y;
  }

  function drawTitle(state, best) {
    const y = overlayPanel('SPROUT SEASONS', [
      'A year in the garden: 20 days, four seasons, one harvest to make.',
      '',
      'Click a bed to plant, water, harvest or weed — the gardener walks over,',
      'can in hand. Water carries the day: a watered crop grows overnight,',
      'a dry one waits. Each crop loves one season and hates another.',
      'Sell the harvest, buy more seeds, and reach 800 coins by Day 20.',
      '',
      '1-4 choose seeds · W water · H harvest · X weed · N end day · P pause · M mute',
    ], '#7ed957');
    text(ctx, 'Press Enter or click to start', 640, y + 26, 22, '#2f7d2f', 'center', '800');
    if (best > 0) text(ctx, `Best year so far: ${best} coins`, 640, y + 58, 17, '#8a6a45', 'center');
  }

  function drawPaused() {
    overlayPanel('PAUSED', ['The garden waits. The crops are patient.', '', 'Press P to keep gardening'], '#ffd23f');
  }

  function drawOver(state, best) {
    const won = state.won;
    const y = overlayPanel(won ? 'A BOUNTIFUL YEAR!' : 'THE YEAR IS DONE', [
      won ? `You reached ${state.coins} coins — past the goal of ${GOAL_COINS}.` : `You ended with ${state.coins} coins — the goal was ${GOAL_COINS}.`,
      '',
      `Crops harvested: ${state.harvestedTotal}      Coins earned selling: ${state.earnedTotal}`,
      `Best year so far: ${best} coins`,
      '',
      won ? 'The garden overflows. Plant it all again next year?' : 'The soil remembers. Try a new plan next year?',
    ], won ? '#ffd23f' : '#7fb8d9');
    text(ctx, 'Press R to play again', 640, y + 26, 22, '#2f7d2f', 'center', '800');
  }

  function draw(state, screen, best) {
    currentPlots = state.plots;
    drawSky(state);
    // Beds: wooden frames behind the plots.
    for (let b = 0; b < 3; b += 1) {
      const bedY = BED.firstY + b * (BED.height + BED.gap);
      ctx.fillStyle = '#8a6a45';
      roundRect(ctx, BED.x - 6, bedY - 6, BED.width + 12, BED.height + 12, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(BED.x - 6, bedY + BED.height - 2, BED.width + 12, 8);
    }
    for (let i = 0; i < state.plots.length; i += 1) drawPlot(state.plots[i], i, state);
    if (screen !== SCREEN_TITLE) drawGardener(state);
    drawParticles(state);
    drawTopBar(state);
    drawCalendar(state);
    drawBottomBar(state);
    drawToasts(state);
    drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
