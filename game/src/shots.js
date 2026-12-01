// The screenshot scenes behind ?shot=start|play|harvest. Each one plays the real
// rules forward from a fresh garden for a fixed number of days, steered by a
// simple autopilot (plant the best in-season seed in every empty plot, water
// everything, harvest what is ripe), so each frame is what real play looks like
// and the same seed always gives the same frame.
import { CROPS } from './config.js';
import { buySeed, createGarden, endDay, harvestPlot, plantSeed, seasonForDay, sellHarvest, waterPlot } from './state.js';
import { SCREEN_PLAY } from './render.js';

/** One day of autopilot: harvest, sell, plant, water, then end the day.
 * Planting is staggered in cohorts ((plot + day) % 3): a real garden is planted
 * over several days, so the beds show several growth stages at once. The final
 * call of a scene passes plantAll to fill every bed for the photo, and skips
 * the harvest so ripe crops stay on screen with their gold READY glow. */
function autopilotDay(garden, rng, plantAll = false, harvestFirst = true) {
  const season = seasonForDay(garden.day).id;
  const inSeason = CROPS.filter((c) => c.seasons.includes(season) && garden.level >= c.unlockLevel);
  const order = [...inSeason].sort((a, b) => b.sell / b.days - a.sell / a.days);
  if (harvestFirst) {
    for (let i = 0; i < garden.plots.length; i += 1) {
      const plot = garden.plots[i];
      if (plot.crop && plot.stage >= 4) harvestPlot(garden, i);
    }
    sellHarvest(garden);
  }
  // Plant a mix: round-robin through the in-season crops, so the beds show
  // several crops at several stages on any day, not one monoculture.
  for (let i = 0; i < garden.plots.length; i += 1) {
    const plot = garden.plots[i];
    if (plot.crop) continue;
    if (!plantAll && (i + garden.day) % 3 === 0) continue;
    const crop = order[i % order.length];
    if (!crop) break;
    if ((garden.seeds[crop.id] ?? 0) <= 0) buySeed(garden, crop.id);
    if (plantSeed(garden, i, crop.id) !== 'ok') {
      const fallback = CROPS.find((c) => (garden.seeds[c.id] ?? 0) > 0 && garden.level >= c.unlockLevel);
      if (fallback) plantSeed(garden, i, fallback.id);
    }
  }
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (garden.plots[i].crop) waterPlot(garden, i);
  }
}

/**
 * Set `garden` to the named scene (start, play or harvest; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, garden, rng) {
  const fresh = createGarden();
  Object.assign(garden, fresh);
  // A stocked pantry for the photo: the autopilot then plays the real rules
  // forward, so every bed is planted and the shelves are full.
  garden.coins = 150;
  garden.seeds = { sunpetal: 12, frostlettuce: 12, moonberry: 12, emberpumpkin: 6, starmelon: 6 };
  if (name === 'play' || name === 'harvest') {
    const days = name === 'harvest' ? 19 : 9;
    for (let d = 0; d < days; d += 1) {
      autopilotDay(garden, rng);
      endDay(garden);
    }
    autopilotDay(garden, rng, true, false);
    // A basket of the day's pickings, for the harvest inventory on screen.
    garden.harvest = name === 'harvest'
      ? { sunpetal: 8, moonberry: 6, emberpumpkin: 4, frostlettuce: 5 }
      : { sunpetal: 4, moonberry: 2 };
    garden.tool = 'can';
    return { screen: SCREEN_PLAY };
  }
  // start: a young spring garden, a few days in, can in hand.
  for (let d = 0; d < 2; d += 1) {
    autopilotDay(garden, rng);
    endDay(garden);
  }
  autopilotDay(garden, rng, true, false);
  garden.tool = 'can';
  return { screen: SCREEN_PLAY };
}
