// Sunpatch Garden's state: the beds, the day and season, the gardener's coins,
// XP and inventories, and the day's work. Pure data and rules; drawing lives in
// render.js, input in input.js.
import { BEDS, CROPS, DAYS_PER_SEASON, SEASONS, START, XP } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1 << 0;
export const EVENT_SEASON = 1 << 1;
export const EVENT_LEVEL = 1 << 2;

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** A plot: empty soil, or a crop at a growth stage with a water flag. */
export function emptyPlot() {
  return { crop: null, stage: 0, progress: 0, wet: false };
}

export function createGarden() {
  const plots = [];
  for (let i = 0; i < BEDS.rows * BEDS.cols; i += 1) plots.push(emptyPlot());
  return {
    day: 1,
    coins: START.coins,
    xp: 0,
    level: 1,
    seeds: { ...START.seeds },
    harvest: {},
    plots,
    message: '',
    messageUntil: 0,
    totalPlanted: 0,
    totalHarvested: 0,
    totalEarned: 0,
  };
}

/** Season index (0-3) for a day number (1-based). */
export function seasonIndexForDay(day) {
  return Math.floor(((day - 1) % (DAYS_PER_SEASON * 4)) / DAYS_PER_SEASON);
}

export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}

/** Day within the current season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Year number, 1-based. */
export function yearForDay(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * 4)) + 1;
}

/** Growth speed multiplier for a crop in the current season. */
export function seasonMultiplier(crop, day) {
  return crop.seasons.includes(seasonForDay(day).id) ? 1 : 0.5;
}

export function addXp(garden, amount) {
  garden.xp += amount;
  let leveled = false;
  while (garden.xp >= garden.level * XP.perLevel) {
    garden.xp -= garden.level * XP.perLevel;
    garden.level += 1;
    garden.coins += XP.levelBonusCoins;
    leveled = true;
  }
  return leveled;
}

export function plantSeed(garden, plotIndex, cropId) {
  const plot = garden.plots[plotIndex];
  if (!plot || plot.crop) return 'occupied';
  if ((garden.seeds[cropId] ?? 0) <= 0) return 'noseed';
  const crop = cropById(cropId);
  if (!crop || garden.level < crop.unlockLevel) return 'locked';
  garden.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.stage = 0;
  plot.progress = 0;
  garden.totalPlanted += 1;
  addXp(garden, XP.plant);
  return 'ok';
}

export function waterPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop) return 'empty';
  if (plot.wet) return 'wet';
  plot.wet = true;
  addXp(garden, XP.water);
  return 'ok';
}

export function harvestPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop) return 'empty';
  if (plot.stage < 4) return 'unripe';
  const crop = cropById(plot.crop);
  garden.harvest[plot.crop] = (garden.harvest[plot.crop] ?? 0) + crop.yield;
  garden.totalHarvested += crop.yield;
  addXp(garden, XP.harvest);
  garden.plots[plotIndex] = emptyPlot();
  return 'ok';
}

/** Sell every harvested crop for coins. Returns coins earned. */
export function sellHarvest(garden) {
  let earned = 0;
  for (const [id, count] of Object.entries(garden.harvest)) {
    if (count <= 0) continue;
    earned += count * cropById(id).sell;
    garden.harvest[id] = 0;
  }
  garden.coins += earned;
  garden.totalEarned += earned;
  return earned;
}

export function buySeed(garden, cropId) {
  const crop = cropById(cropId);
  if (!crop || garden.level < crop.unlockLevel) return 'locked';
  if (garden.coins < crop.seedCost) return 'poor';
  garden.coins -= crop.seedCost;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + 1;
  return 'ok';
}

/**
 * End the day: watered crops grow (a full stage per watered day in season,
 * half a stage out of it), soil dries, the calendar advances. Returns events.
 */
export function endDay(garden) {
  let events = EVENT_DAY;
  const before = seasonIndexForDay(garden.day);
  garden.day += 1;
  if (seasonIndexForDay(garden.day) !== before) events |= EVENT_SEASON;
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.wet && plot.stage < 4) {
      plot.progress += seasonMultiplier(crop, garden.day - 1);
      while (plot.progress >= 1 && plot.stage < 4) {
        plot.progress -= 1;
        plot.stage += 1;
      }
      if (plot.stage >= 4) plot.progress = 0;
    }
    plot.wet = false;
  }
  return events;
}

export function saveGarden(garden) {
  try {
    const { message, messageUntil, ...rest } = garden;
    window.localStorage.setItem('sunpatch-garden.save.v1', JSON.stringify(rest));
  } catch {
    // Storage can be off (private windows): the garden then lasts this visit only.
  }
}

export function loadGarden() {
  try {
    const raw = window.localStorage.getItem('sunpatch-garden.save.v1');
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.plots) || saved.plots.length !== BEDS.rows * BEDS.cols) return null;
    const garden = createGarden();
    Object.assign(garden, saved);
    garden.message = '';
    garden.messageUntil = 0;
    return garden;
  } catch {
    return null;
  }
}
