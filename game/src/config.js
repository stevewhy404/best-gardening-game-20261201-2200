// Sunpatch Garden: every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Beds: 4 rows x 6 plots. Plot geometry is derived in render.js from these. */
export const BEDS = { rows: 4, cols: 6 };

/** Days in each season; a year is 32 days. */
export const DAYS_PER_SEASON = 8;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#a8e08a', sky: '#bfe8ff' },
  { id: 'summer', name: 'Summer', color: '#f2b705', light: '#ffd94d', sky: '#aee3ff' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', light: '#f2a56b', sky: '#ffd9a8' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', light: '#b8d4e8', sky: '#dfeef7' },
];

/** Growth stages every crop passes through. */
export const STAGES = ['seed', 'sprout', 'growing', 'budding', 'ready'];

/**
 * Crops. days: watered days to reach ready. seasons: where it grows at full speed
 * (half speed elsewhere). yield: harvest count, sell: coins each, seedCost: shop price,
 * unlockLevel: 0 means available from the start.
 */
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', days: 2, seasons: ['spring', 'summer'],
    yield: 2, sell: 6, seedCost: 2, unlockLevel: 0,
    petal: '#ffd94d', core: '#e07b39', leaf: '#4d9e3f',
    blurb: 'Quick golden blooms. Loves spring sun.',
  },
  {
    id: 'frostlettuce', name: 'Frost Lettuce', days: 2, seasons: ['winter', 'spring'],
    yield: 2, sell: 8, seedCost: 3, unlockLevel: 0,
    petal: '#8fd694', core: '#d8f7c5', leaf: '#3f8f4f',
    blurb: 'Crisp leaves that shrug off the cold.',
  },
  {
    id: 'moonberry', name: 'Moonberry', days: 3, seasons: ['summer', 'autumn'],
    yield: 3, sell: 12, seedCost: 5, unlockLevel: 0,
    petal: '#9b7ede', core: '#5b3fa8', leaf: '#4d9e3f',
    blurb: 'Violet berries that ripen after dusk.',
  },
  {
    id: 'emberpumpkin', name: 'Ember Pumpkin', days: 4, seasons: ['autumn'],
    yield: 2, sell: 22, seedCost: 9, unlockLevel: 2,
    petal: '#e07b39', core: '#a34d12', leaf: '#5d7a2e',
    blurb: 'Slow, heavy, worth the wait. Autumn only.',
  },
  {
    id: 'starmelon', name: 'Star Melon', days: 5, seasons: ['summer'],
    yield: 2, sell: 35, seedCost: 15, unlockLevel: 3,
    petal: '#7ed6a5', core: '#ffd94d', leaf: '#2f7a4d',
    blurb: 'A summer giant striped with starlight.',
  },
];

/** Tools the gardener carries. */
export const TOOLS = {
  seed: { id: 'seed', name: 'Seeds', key: '1', hint: 'Plant the selected seed' },
  can: { id: 'can', name: 'Watering Can', key: '2', hint: 'Water a plot' },
  hand: { id: 'hand', name: 'Harvest Hand', key: '3', hint: 'Pick ripe crops' },
};

/** XP and coins. */
export const XP = {
  plant: 2, water: 1, harvest: 3, sellEach: 0,
  perLevel: 20, levelBonusCoins: 10,
};
export const START = { coins: 12, seeds: { sunpetal: 3, frostlettuce: 2, moonberry: 1 } };

export const PALETTE = {
  grass: '#6fae4e', grassDark: '#5d9a42', soil: '#7a5230', soilWet: '#5d3d22',
  soilEdge: '#4a2f1c', bedWood: '#8a6a42', panel: '#fff8e7', panelEdge: '#c9a86a',
  text: '#3a2a18', muted: '#8a6a4a', accent: '#e07b39', gold: '#f2b705',
  skyDay: '#bfe8ff', header: '#2f5d23',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the save lives between visits (this browser only). */
export const SAVE_KEY = 'sunpatch-garden.save.v1';
