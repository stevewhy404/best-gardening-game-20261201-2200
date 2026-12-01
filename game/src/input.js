// Keyboard and mouse for Sunpatch Garden. Keys are read edge-triggered every
// frame (a held key does not repeat an action); the mouse position and clicks
// are handed to the loop, which asks render.js what is under them.
export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_END_DAY = 1 << 2;
export const ACTION_SELL = 1 << 3;
export const ACTION_BUY = 1 << 4;
export const ACTION_NEXT_SEED = 1 << 5;
export const ACTION_PREV_SEED = 1 << 6;
export const ACTION_MUTE = 1 << 7;
export const ACTION_HELP = 1 << 8;
export const ACTION_TOOL_SEED = 1 << 9;
export const ACTION_TOOL_CAN = 1 << 10;
export const ACTION_TOOL_HAND = 1 << 11;
export const ACTION_UP = 1 << 12;
export const ACTION_DOWN = 1 << 13;
export const ACTION_LEFT = 1 << 14;
export const ACTION_RIGHT = 1 << 15;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  Escape: ACTION_PAUSE,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  n: ACTION_END_DAY,
  N: ACTION_END_DAY,
  e: ACTION_END_DAY,
  E: ACTION_END_DAY,
  s: ACTION_SELL,
  S: ACTION_SELL,
  b: ACTION_BUY,
  B: ACTION_BUY,
  q: ACTION_PREV_SEED,
  Q: ACTION_PREV_SEED,
  Tab: ACTION_NEXT_SEED,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
  h: ACTION_HELP,
  H: ACTION_HELP,
  1: ACTION_TOOL_SEED,
  2: ACTION_TOOL_CAN,
  3: ACTION_TOOL_HAND,
  ArrowUp: ACTION_UP,
  ArrowDown: ACTION_DOWN,
  ArrowLeft: ACTION_LEFT,
  ArrowRight: ACTION_RIGHT,
  w: ACTION_UP,
  W: ACTION_UP,
  a: ACTION_LEFT,
  A: ACTION_LEFT,
  d: ACTION_RIGHT,
  D: ACTION_RIGHT,
};

export function createInput(canvas) {
  let queued = 0;
  const mouse = { x: -1, y: -1, clicked: false, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') event.preventDefault();
    const action = KEY_ACTIONS[event.key];
    if (action !== undefined) {
      if (!event.repeat) queued |= action;
      event.preventDefault();
    }
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    takeClick() {
      const clicked = mouse.clicked;
      mouse.clicked = false;
      return clicked;
    },
  };
}
