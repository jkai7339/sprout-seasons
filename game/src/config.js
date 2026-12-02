// Sprout Seasons — constants: the canvas, the seasons, the crops and the layout.
// One year is 20 days: four seasons of five days. Earn GOAL_COINS by the last day.
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const BEST_KEY = 'sprout-seasons-best';

export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = 20;
export const GOAL_COINS = 800;
export const START_COINS = 60;

export const SEASONS = [
  { name: 'Spring', short: 'SPRING', skyTop: '#a8dcf5', skyBottom: '#e9f8da', grass: '#79c74f', accent: '#ff9ecb', leaf: '#4da34d' },
  { name: 'Summer', short: 'SUMMER', skyTop: '#7ec8f7', skyBottom: '#fff3b0', grass: '#58b231', accent: '#ffd23f', leaf: '#2f8f3a' },
  { name: 'Autumn', short: 'AUTUMN', skyTop: '#f7c98a', skyBottom: '#ffe9c9', grass: '#c08a3e', accent: '#ff7f2a', leaf: '#c96a1e' },
  { name: 'Winter', short: 'WINTER', skyTop: '#b9d6ea', skyBottom: '#eef4f8', grass: '#9dbb92', accent: '#7fb8d9', leaf: '#5d8a6a' },
];

export const WEATHERS = ['Sunny', 'Cloudy', 'Rainy'];

// Crops pay off on different schedules: fast and cheap, or slow and rich. Each crop loves one
// season (it grows half again as fast there) and hates another (half speed there), so the real
// choice is what to plant now against what the season rewards.
export const CROPS = [
  { id: 'sunberry', name: 'Sunberry', days: 2, seedCost: 5, sell: 12, fav: 1, hate: 3, fruit: '#e5484d', fruitDark: '#b32e33', leaf: '#3f9e4d', blurb: 'Fast and sweet' },
  { id: 'ambercarrot', name: 'Amber Carrot', days: 3, seedCost: 8, sell: 20, fav: 0, hate: 1, fruit: '#ff8c2a', fruitDark: '#d96a12', leaf: '#4da34d', blurb: 'Spring favourite' },
  { id: 'moonmelon', name: 'Moonmelon', days: 4, seedCost: 15, sell: 42, fav: 2, hate: 3, fruit: '#9fd8c9', fruitDark: '#5fae97', leaf: '#2f7d4f', blurb: 'Cool autumn melon' },
  { id: 'starpumpkin', name: 'Star Pumpkin', days: 5, seedCost: 25, sell: 75, fav: 2, hate: 0, fruit: '#ff7f2a', fruitDark: '#d95f10', leaf: '#3f7d33', blurb: 'Slow, rich, autumn' },
];

export const START_SEEDS = [3, 2, 1, 0];

// ---- layout (canvas pixels, the canvas is fixed at 1280 x 800) ----
export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 58 };
export const CALENDAR = { x: 0, y: 58, w: 1280, h: 46 };
export const BEDS = 3;
export const PLOTS_PER_BED = 6;
export const BED = { x: 20, width: 1240, height: 138, gap: 22, firstY: 126 };
export const BOTTOM_BAR = { x: 0, y: 606, w: 1280, h: 194 };

/** The soil rectangle of plot `index` (0..17, bed-major). */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  const bedX = BED.x;
  const bedY = BED.firstY + bed * (BED.height + BED.gap);
  const cellW = BED.width / PLOTS_PER_BED;
  return {
    x: bedX + col * cellW + 7,
    y: bedY + 8,
    w: cellW - 14,
    h: BED.height - 16,
    cx: bedX + col * cellW + cellW / 2,
    cy: bedY + BED.height / 2,
    bedY,
  };
}

/** Bottom-bar panels, shared by the renderer and the click handling in main.js. */
export const SEED_CARDS = CROPS.map((_, i) => ({ x: 16 + i * 122, y: 616, w: 114, h: 168 }));
export const TOOL_BUTTONS = [
  { x: 520, y: 616, w: 106, h: 80, id: 'plant', label: 'Plant', key: '1-4' },
  { x: 634, y: 616, w: 106, h: 80, id: 'water', label: 'Water', key: 'W' },
  { x: 520, y: 704, w: 106, h: 80, id: 'harvest', label: 'Harvest', key: 'H' },
  { x: 634, y: 704, w: 106, h: 80, id: 'weed', label: 'Weed', key: 'X' },
];
export const SELL_BUTTON = { x: 776, y: 704, w: 150, h: 80 };
export const END_DAY_BUTTON = { x: 1096, y: 616, w: 168, h: 168 };
export const HARVEST_PANEL = { x: 756, y: 616, w: 324, h: 80 };

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}
