// Boot and the one loop: input is read every frame, the renderer paints what is
// there, and the garden autosaves after every action. The game moves between
// four screens: title, play, paused and help.
//
// ?seed=N fixes the garden's randomness. ?shot=start|play|harvest (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_DAY,
  EVENT_SEASON,
  buySeed,
  createGarden,
  cropById,
  endDay,
  harvestPlot,
  loadGarden,
  plantSeed,
  saveGarden,
  sellHarvest,
  waterPlot,
} from './state.js';
import {
  ACTION_BUY,
  ACTION_CONFIRM,
  ACTION_DOWN,
  ACTION_END_DAY,
  ACTION_HELP,
  ACTION_LEFT,
  ACTION_MUTE,
  ACTION_NEXT_SEED,
  ACTION_PAUSE,
  ACTION_PREV_SEED,
  ACTION_RIGHT,
  ACTION_SELL,
  ACTION_TOOL_CAN,
  ACTION_TOOL_HAND,
  ACTION_TOOL_SEED,
  ACTION_UP,
  createInput,
} from './input.js';
import {
  SCREEN_HELP,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  addSplash,
  buyButtonAt,
  createRenderer,
  endDayButtonAt,
  plotAtPoint,
  plotRect,
  seedRowAt,
  sellButtonAt,
  toolButtonAt,
} from './render.js';
import { stageShot } from './shots.js';
import { isMuted, playSound, toggleMute } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const rng = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

let garden = loadGarden() ?? createGarden();
let screen = SCREEN_TITLE;
let tool = 'can';
let selectedSeed = 'sunpetal';
let cursorPlot = 0;
let hoverPlot = -1;
let messageAt = 0;

function announce(message) {
  status.textContent = message;
}

function say(message) {
  garden.message = message;
  messageAt = performance.now();
}

/** The next unlocked seed after the selected one. */
function cycleSeed(direction) {
  const unlocked = CROPS.filter((c) => garden.level >= c.unlockLevel);
  const index = unlocked.findIndex((c) => c.id === selectedSeed);
  const next = unlocked[(index + direction + unlocked.length) % unlocked.length];
  selectedSeed = next.id;
  playSound('click');
}

function useToolOn(plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot) return;
  if (tool === 'seed') {
    const result = plantSeed(garden, plotIndex, selectedSeed);
    if (result === 'ok') {
      playSound('plant');
      say(`Planted ${cropById(selectedSeed).name}. Water it every day!`);
    } else if (result === 'noseed') {
      playSound('error');
      say(`No ${cropById(selectedSeed).name} seeds left — buy more in the shop (B).`);
    } else if (result === 'locked') {
      playSound('error');
      say(`${cropById(selectedSeed).name} unlocks at a higher level.`);
    } else {
      playSound('error');
      say('That bed is already planted.');
    }
  } else if (tool === 'can') {
    const result = waterPlot(garden, plotIndex);
    if (result === 'ok') {
      playSound('water');
      const rect = plotRect(plotIndex);
      addSplash(rect.x + rect.w / 2, rect.y + rect.h / 2);
      say('Watered. It will grow overnight.');
    } else if (result === 'wet') {
      say('Already watered today.');
    } else {
      playSound('error');
      say('Nothing planted there to water.');
    }
  } else {
    const result = harvestPlot(garden, plotIndex);
    if (result === 'ok') {
      playSound('harvest');
      say('Harvested! Sell it from the basket (S).');
    } else if (result === 'unripe') {
      playSound('error');
      say('Not ripe yet — wait for the gold READY glow.');
    } else {
      playSound('error');
      say('Nothing to harvest there.');
    }
  }
  saveGarden(garden);
}

function doEndDay() {
  const events = endDay(garden);
  playSound('day');
  if (events & EVENT_SEASON) {
    say(`A new season begins — check the calendar for what grows best now.`);
  } else {
    say(`Day ${garden.day}. Your watered crops grew overnight.`);
  }
  saveGarden(garden);
}

function doSell() {
  const earned = sellHarvest(garden);
  if (earned > 0) {
    playSound('coin');
    say(`Sold the harvest for ${earned} coins!`);
  } else {
    playSound('error');
    say('The harvest basket is empty — pick some ripe crops first.');
  }
  saveGarden(garden);
}

function doBuy() {
  const result = buySeed(garden, selectedSeed);
  if (result === 'ok') {
    playSound('coin');
    say(`Bought one ${cropById(selectedSeed).name} seed.`);
  } else if (result === 'poor') {
    playSound('error');
    say('Not enough coins — sell some harvest first.');
  } else {
    playSound('error');
    say(`${cropById(selectedSeed).name} unlocks at a higher level.`);
  }
  saveGarden(garden);
}

function moveCursor(dx, dy) {
  const cols = 6;
  const row = Math.floor(cursorPlot / cols);
  const col = cursorPlot % cols;
  const nextRow = Math.max(0, Math.min(3, row + dy));
  const nextCol = Math.max(0, Math.min(cols - 1, col + dx));
  cursorPlot = nextRow * cols + nextCol;
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    toggleMute();
    say(isMuted() ? 'Sound off (M to turn back on).' : 'Sound on.');
  }
  if (screen === SCREEN_TITLE) {
    if (actions & ACTION_CONFIRM) {
      screen = SCREEN_PLAY;
      playSound('click');
      announce('Playing. Plant seeds, water them, harvest when ripe.');
    }
    return;
  }
  if (screen === SCREEN_HELP) {
    if (actions & (ACTION_HELP | ACTION_PAUSE | ACTION_CONFIRM)) screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_PAUSED) {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    return;
  }
  // SCREEN_PLAY
  if (actions & ACTION_PAUSE) {
    screen = SCREEN_PAUSED;
    announce('Paused.');
    return;
  }
  if (actions & ACTION_HELP) {
    screen = SCREEN_HELP;
    return;
  }
  if (actions & ACTION_TOOL_SEED) { tool = 'seed'; playSound('click'); }
  if (actions & ACTION_TOOL_CAN) { tool = 'can'; playSound('click'); }
  if (actions & ACTION_TOOL_HAND) { tool = 'hand'; playSound('click'); }
  if (actions & ACTION_NEXT_SEED) cycleSeed(1);
  if (actions & ACTION_PREV_SEED) cycleSeed(-1);
  if (actions & ACTION_UP) moveCursor(0, -1);
  if (actions & ACTION_DOWN) moveCursor(0, 1);
  if (actions & ACTION_LEFT) moveCursor(-1, 0);
  if (actions & ACTION_RIGHT) moveCursor(1, 0);
  if (actions & ACTION_CONFIRM) useToolOn(cursorPlot);
  if (actions & ACTION_END_DAY) doEndDay();
  if (actions & ACTION_SELL) doSell();
  if (actions & ACTION_BUY) doBuy();
}

function handleMouse() {
  const { mouse } = input;
  hoverPlot = plotAtPoint(mouse.x, mouse.y);
  if (!input.takeClick()) return;
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_PLAY;
    playSound('click');
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  const toolId = toolButtonAt(mouse.x, mouse.y);
  if (toolId) {
    tool = toolId;
    playSound('click');
    return;
  }
  if (endDayButtonAt(mouse.x, mouse.y)) {
    doEndDay();
    return;
  }
  if (sellButtonAt(mouse.x, mouse.y)) {
    doSell();
    return;
  }
  const buyId = buyButtonAt(mouse.x, mouse.y);
  if (buyId) {
    selectedSeed = buyId;
    doBuy();
    return;
  }
  const rowId = seedRowAt(mouse.x, mouse.y);
  if (rowId) {
    selectedSeed = rowId;
    tool = 'seed';
    playSound('click');
    return;
  }
  const plot = plotAtPoint(mouse.x, mouse.y);
  if (plot >= 0) {
    cursorPlot = plot;
    useToolOn(plot);
  }
}

function runShot(name) {
  garden = createGarden();
  tool = 'can';
  selectedSeed = 'sunpetal';
  const scene = stageShot(name, garden, rng);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(garden, screen, {
      hoverPlot: -1,
      cursorPlot: -1,
      tool,
      selectedSeed,
      mouse: { x: -1, y: -1 },
    }, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  const ui = () => ({
    hoverPlot,
    cursorPlot,
    tool,
    selectedSeed,
    mouse: input.mouse,
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    if (garden.message && now - messageAt > 6000) garden.message = '';
    handleActions();
    handleMouse();
    while (accumulator >= STEP) {
      accumulator -= STEP;
    }
    renderer.draw(garden, screen, ui(), Math.min(0.05, (now - last) / 1000 + STEP));
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
