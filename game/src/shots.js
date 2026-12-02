// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real rules
// forward from a fresh world for a fixed number of days, steered by a simple scripted gardener
// (plant what the season likes, water everything, harvest what's ripe, pull the weeds, sell when
// the basket is full), so every frame is what a real game looks like and the same seed always
// gives the same frame.
import { CROPS, START_SEEDS, TOTAL_DAYS, plotRect, seasonOf } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function seasonOrder(day) {
  const season = seasonOf(day);
  return CROPS.map((_, i) => i).sort((a, b) => {
    const fa = CROPS[a].fav === season ? 0 : CROPS[a].hate === season ? 2 : 1;
    const fb = CROPS[b].fav === season ? 0 : CROPS[b].hate === season ? 2 : 1;
    return fa - fb || CROPS[a].days - CROPS[b].days;
  });
}

/** One scripted day: plant, water, harvest, weed, sell, then sleep. */
function playDay(world) {
  const s = world.state;
  for (const c of seasonOrder(s.day)) {
    if (s.seeds[c] < 2 && s.coins >= CROPS[c].seedCost + 12) world.buySeed(c);
  }
  for (let i = 0; i < s.plots.length; i += 1) {
    const plot = s.plots[i];
    if (plot.crop < 0 && !plot.weed) {
      for (const c of seasonOrder(s.day)) {
        if (s.seeds[c] > 0) {
          s.selectedSeed = c;
          s.tool = 'plant';
          world.plantSeed(i);
          break;
        }
      }
    }
  }
  for (let i = 0; i < s.plots.length; i += 1) {
    const plot = s.plots[i];
    if (plot.crop >= 0 && plot.moisture < 2) {
      s.tool = 'water';
      world.waterPlot(i);
    }
  }
  for (let i = 0; i < s.plots.length; i += 1) {
    const plot = s.plots[i];
    if (plot.crop >= 0 && plot.progress >= CROPS[plot.crop].days) {
      s.tool = 'harvest';
      world.harvestCrop(i);
    }
  }
  for (let i = 0; i < s.plots.length; i += 1) {
    s.tool = 'weed';
    world.pullWeed(i);
  }
  if (world.harvestValue() >= 40) world.sellHarvest();
  s.banner.t = 0;
  world.endDay();
}

function clearTransient(world) {
  const s = world.state;
  s.banner.t = 0;
  s.toasts = [];
  s.floaters = [];
  s.particles = [];
}

function firstPlanted(world, skip = []) {
  return world.state.plots.findIndex((p, i) => p.crop >= 0 && !skip.includes(i));
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score.
 * start: title over a freshly planted spring garden. play: a summer morning mid-watering.
 * harvest: an autumn afternoon with ripe crops and a full basket. end: the year-end summary.
 */
export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'start') {
    const plan = [0, 0, 0, 1, 1, 2];
    for (let i = 0; i < 6; i += 1) {
      s.selectedSeed = plan[i];
      s.tool = 'plant';
      world.plantSeed(i);
    }
    s.tool = 'water';
    for (const i of [0, 1, 3]) world.waterPlot(i);
    clearTransient(world);
    // The cover shows the garden before play begins, so the seed rack shows the
    // starting inventory the fresh seeds came from.
    s.seeds = [...START_SEEDS];
    s.gardener.x = 330;
    s.gardener.y = 250;
    s.gardener.tx = 330;
    s.gardener.ty = 250;
    return { screen: SCREEN_TITLE, best: 0 };
  }

  const days = name === 'end' ? TOTAL_DAYS : name === 'harvest' ? 13 : 7;
  for (let d = 0; d < days; d += 1) {
    if (s.over) break;
    playDay(world);
  }
  clearTransient(world);

  if (name === 'end') {
    return { screen: SCREEN_OVER, best: s.coins };
  }

  if (name === 'harvest') {
    // Leave a few crops ripe on the vine and fill the basket, so the shot shows both.
    let ripeLeft = 0;
    for (let i = 0; i < s.plots.length; i += 1) {
      const plot = s.plots[i];
      if (plot.crop < 0) continue;
      plot.progress = CROPS[plot.crop].days;
      if (ripeLeft < 2) {
        s.tool = 'harvest';
        world.harvestCrop(i);
        ripeLeft += 1;
      }
    }
    clearTransient(world);
    // Stand at the head of a middle bed, beside a ripe crop, can in hand.
    const bedTwo = s.plots.findIndex((p, i) => i >= 6 && p.crop >= 0);
    const target = bedTwo >= 0 ? bedTwo : firstPlanted(world);
    s.tool = 'harvest';
    if (target >= 0) {
      // Stand at the head of the bed, beside a ripe crop, can in hand.
      const r = plotRect(target);
      s.gardener.x = r.cx;
      s.gardener.y = r.y - 30;
      s.gardener.tx = r.cx;
      s.gardener.ty = r.y - 30;
      s.gardener.action = 'harvest';
      s.gardener.actionT = 0.55;
      s.gardener.actionPlot = target;
    }
    // A late-game gardener keeps seeds on hand for the next round of planting.
    s.seeds = [1, 2, 1, 1];
    s.coins = Math.max(0, s.coins - (5 + 2 * 8 + 15 + 25));
    return { screen: SCREEN_PLAY, best: s.coins };
  }

  // play: the gardener mid-watering at the head of a bed, droplets falling on the crop.
  const bedTwo = s.plots.findIndex((p, i) => i >= 6 && p.crop >= 0);
  const target = bedTwo >= 0 ? bedTwo : firstPlanted(world);
  s.tool = 'water';
  s.selectedSeed = 1;
  if (target >= 0) {
    const plot = s.plots[target];
    plot.moisture = 1;
    world.waterPlot(target);
  }
  clearTransient(world);
  if (target >= 0) {
    const r = plotRect(target);
    s.gardener.x = r.cx;
    s.gardener.y = r.y - 30;
    s.gardener.tx = r.cx;
    s.gardener.ty = r.y - 30;
    s.gardener.action = 'water';
    s.gardener.actionT = 0.55;
    s.gardener.actionPlot = target;
  }
  // One weed left standing, so the shot shows the pest the player must pull.
  const weedy = s.plots.findIndex((p) => p.crop >= 0 && !p.weed && !p.aphid);
  if (weedy >= 0) s.plots[weedy].weed = true;
  // A mid-game gardener keeps seeds on hand for the next round of planting.
  s.seeds = [2, 1, 1, 0];
  s.coins = Math.max(0, s.coins - (2 * 5 + 8 + 15));
  return { screen: SCREEN_PLAY, best: s.coins };
}
