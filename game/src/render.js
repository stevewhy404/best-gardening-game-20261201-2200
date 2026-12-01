// Sunpatch Garden's drawing: one canvas, hand-drawn shapes, no images. The
// garden is the hero; the panels around it carry the seed and harvest
// inventories, the shop and the season calendar. All geometry lives here, and
// the hit-test helpers below tell main.js what the pointer is over.
import { BEDS, CROPS, DAYS_PER_SEASON, FIELD, FONT, PALETTE, SEASONS, STAGES } from './config.js';
import { cropById, dayInSeason, seasonForDay, seasonIndexForDay, yearForDay } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HELP = 'help';

/** Layout in logical pixels (the canvas is FIELD.width x FIELD.height). */
export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 64 },
  calendar: { x: 400, y: 12, w: 448, h: 40, cell: 14 },
  garden: { x: 16, y: 84, plotW: 128, plotH: 88, gapX: 12, gapY: 16, frame: 8 },
  sidebar: { x: 880, y: 84, w: 384, h: 616 },
  bottom: { x: 16, y: 540, w: 848, h: 164 },
};

const SEASON_EMOJI = { spring: '✿', summer: '☀', autumn: '🍂', winter: '❄' };

export function plotAtPoint(x, y) {
  const g = LAYOUT.garden;
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) {
      const px = g.x + col * (g.plotW + g.gapX);
      const py = g.y + row * (g.plotH + g.gapY + g.frame * 2);
      if (x >= px && x < px + g.plotW && y >= py && y < py + g.plotH) {
        return row * BEDS.cols + col;
      }
    }
  }
  return -1;
}

export function plotRect(index) {
  const g = LAYOUT.garden;
  const row = Math.floor(index / BEDS.cols);
  const col = index % BEDS.cols;
  return {
    x: g.x + col * (g.plotW + g.gapX),
    y: g.y + row * (g.plotH + g.gapY + g.frame * 2),
    w: g.plotW,
    h: g.plotH,
  };
}

export function toolButtonAt(x, y) {
  const b = LAYOUT.bottom;
  const buttons = [
    { id: 'seed', x: b.x + 250, y: b.y + 24, w: 150, h: 56 },
    { id: 'can', x: b.x + 412, y: b.y + 24, w: 150, h: 56 },
    { id: 'hand', x: b.x + 574, y: b.y + 24, w: 150, h: 56 },
  ];
  for (const btn of buttons) {
    if (x >= btn.x && x < btn.x + btn.w && y >= btn.y && y < btn.y + btn.h) return btn.id;
  }
  return null;
}

export function endDayButtonAt(x, y) {
  const b = LAYOUT.bottom;
  const rect = { x: b.x + 250, y: b.y + 96, w: 220, h: 44 };
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function sellButtonAt(x, y) {
  const b = LAYOUT.bottom;
  const rect = { x: b.x + 486, y: b.y + 96, w: 238, h: 44 };
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/** Which seed row (crop id) the pointer is over in the sidebar, or null. */
export function seedRowAt(x, y) {
  const s = LAYOUT.sidebar;
  const top = s.y + 76;
  const rowH = 42;
  for (let i = 0; i < CROPS.length; i += 1) {
    const ry = top + i * rowH;
    if (x >= s.x + 8 && x < s.x + s.w - 8 && y >= ry && y < ry + rowH - 6) return CROPS[i].id;
  }
  return null;
}

/** Which crop's Buy button the pointer is over, or null. */
export function buyButtonAt(x, y) {
  const s = LAYOUT.sidebar;
  const top = s.y + 76;
  const rowH = 42;
  for (let i = 0; i < CROPS.length; i += 1) {
    const ry = top + i * rowH;
    const bx = s.x + s.w - 76;
    if (x >= bx && x < bx + 64 && y >= ry + 6 && y < ry + 32) return CROPS[i].id;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** A tiny crop icon drawn at (cx, cy) with radius r. */
export function drawCropIcon(ctx, crop, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  if (crop.id === 'sunpetal') {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'frostlettuce') {
    ctx.fillStyle = crop.petal;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(0, (i - 1) * r * 0.4, r * (0.9 - i * 0.18), r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.core;
    ctx.beginPath();
    ctx.arc(0, -r * 0.2, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'moonberry') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.petal;
    for (const [dx, dy] of [[-0.4, -0.3], [0.35, -0.35], [0, 0.3], [-0.1, -0.05]]) {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'emberpumpkin') {
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.core;
    ctx.lineWidth = 2;
    for (const dx of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(dx * r, 0, r * 0.28, r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(-2, -r - 4, 4, 8);
  } else {
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.05, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f7a4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.4);
    ctx.lineTo(r * 0.5, r * 0.4);
    ctx.moveTo(r * 0.5, -r * 0.4);
    ctx.lineTo(-r * 0.5, r * 0.4);
    ctx.stroke();
    ctx.fillStyle = crop.core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A crop at a growth stage, rooted at (cx, groundY), size s. */
function drawPlant(ctx, crop, stage, cx, groundY, s, time) {
  ctx.save();
  ctx.translate(cx, groundY);
  if (stage === 0) {
    ctx.fillStyle = crop.petal;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(dx * s * 0.4, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 2;
  const stemH = [0, 14, 26, 34, 40][stage] * s;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway, -stemH * 0.6, sway, -stemH);
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 10 * s, -stemH * 0.45, 10 * s, 5 * s, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 1) {
    ctx.fillStyle = '#8fd694';
    ctx.beginPath();
    ctx.ellipse(sway, -stemH - 4, 7 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    drawCropIcon(ctx, crop, sway, -stemH - 6, 12 * s);
  } else if (stage === 3) {
    drawCropIcon(ctx, crop, sway, -stemH - 8, 15 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(sway - 4, -stemH - 12, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const big = crop.id === 'emberpumpkin' || crop.id === 'starmelon' ? 20 : 15;
    drawCropIcon(ctx, crop, sway, -stemH - 8, big * s);
    if (crop.id === 'sunpetal' || crop.id === 'moonberry') {
      drawCropIcon(ctx, crop, sway - 16 * s, -stemH + 2, 10 * s);
      drawCropIcon(ctx, crop, sway + 16 * s, -stemH + 2, 10 * s);
    }
    const tw = (time * 2 + cx) % 2;
    if (tw < 0.6) {
      ctx.fillStyle = `rgba(255, 240, 150, ${0.9 - tw})`;
      ctx.beginPath();
      ctx.arc(sway + 14, -stemH - 22, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Water droplets flung by the can; purely cosmetic, they fade in half a second. */
const droplets = [];
export function addSplash(x, y) {
  for (let i = 0; i < 14; i += 1) {
    droplets.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y - Math.random() * 10,
      vx: (Math.random() - 0.5) * 60,
      vy: 40 + Math.random() * 80,
      life: 0.5,
    });
  }
}

function drawHeader(ctx, garden) {
  const h = LAYOUT.header;
  ctx.fillStyle = PALETTE.header;
  ctx.fillRect(h.x, h.y, h.w, h.h);
  // Sun logo.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(34, 32, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(34 + Math.cos(a) * 17, 32 + Math.sin(a) * 17);
    ctx.lineTo(34 + Math.cos(a) * 23, 32 + Math.sin(a) * 23);
    ctx.stroke();
  }
  text(ctx, 'Sunpatch Garden', 58, 33, 24, '#fff8e7', 'left', true);

  // Season calendar: 32 day cells, one per day of the year, coloured by season.
  const cal = LAYOUT.calendar;
  const season = seasonForDay(garden.day);
  const dayIdx = (garden.day - 1) % (DAYS_PER_SEASON * 4);
  text(ctx, `Year ${yearForDay(garden.day)} · ${season.name} · Day ${dayInSeason(garden.day)} of ${DAYS_PER_SEASON}`, cal.x, cal.y + 2, 13, '#cfe8c0', 'left', true);
  for (let i = 0; i < DAYS_PER_SEASON * 4; i += 1) {
    const sIdx = Math.floor(i / DAYS_PER_SEASON);
    const cx = cal.x + i * cal.cell;
    ctx.fillStyle = SEASONS[sIdx].color;
    roundRect(ctx, cx + 1, cal.y + 12, cal.cell - 2, 18, 3);
    ctx.fill();
    if (i === dayIdx) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, cx, cal.y + 10, cal.cell, 22, 4);
      ctx.stroke();
      text(ctx, '▼', cx + cal.cell / 2, cal.y + 36, 10, '#ffd94d', 'center', true);
    }
    if (i % DAYS_PER_SEASON === 0) {
      text(ctx, SEASONS[sIdx].name.slice(0, 3), cx + 1, cal.y + 48, 9, '#9dc49a', 'left');
    }
  }

  // Coins, level, XP.
  const right = 1256;
  text(ctx, `◉ ${garden.coins} coins`, right, 22, 18, '#ffd94d', 'right', true);
  text(ctx, `Level ${garden.level}`, right, 44, 13, '#fff8e7', 'right');
  const xpNeed = garden.level * 20;
  ctx.fillStyle = '#1d3a17';
  roundRect(ctx, right - 150, 52, 150, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, right - 150, 52, 150 * Math.min(1, garden.xp / xpNeed), 7, 3);
  ctx.fill();
  text(ctx, `Day ${garden.day}`, 340, 33, 16, '#fff8e7', 'left', true);
}

function drawGarden(ctx, garden, hoverPlot, cursorPlot, time) {
  const g = LAYOUT.garden;
  const season = seasonForDay(garden.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 64, 1280, 656);
  // Grass with a soft vignette of darker blades.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 64, 1280, 656);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173) % 1280) + 8;
    const y = 90 + ((i * 97) % 560);
    ctx.fillRect(x, y, 3, 9);
  }
  // Seasonal weather: winter snow, autumn drifting leaves.
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 36; i += 1) {
      const x = ((i * 211 + time * 12) % 1300) - 10;
      const y = ((i * 137 + time * 30) % 720);
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season.id === 'autumn') {
    ctx.fillStyle = 'rgba(224,123,57,0.7)';
    for (let i = 0; i < 12; i += 1) {
      const x = ((i * 271 + time * 26) % 1300) - 10;
      const y = 100 + ((i * 173 + time * 18) % 560);
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let row = 0; row < BEDS.rows; row += 1) {
    const by = g.y + row * (g.plotH + g.gapY + g.frame * 2);
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, g.x - g.frame, by - g.frame, g.plotW * BEDS.cols + g.gapX * (BEDS.cols - 1) + g.frame * 2, g.plotH + g.frame * 2, 10);
    ctx.fill();
    for (let col = 0; col < BEDS.cols; col += 1) {
      const index = row * BEDS.cols + col;
      const plot = garden.plots[index];
      const px = g.x + col * (g.plotW + g.gapX);
      const py = by;
      ctx.fillStyle = plot.wet ? PALETTE.soilWet : PALETTE.soil;
      roundRect(ctx, px, py, g.plotW, g.plotH, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.soilEdge;
      ctx.lineWidth = 2;
      roundRect(ctx, px, py, g.plotW, g.plotH, 8);
      ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (const fy of [py + 26, py + 52, py + 74]) {
        ctx.beginPath();
        ctx.moveTo(px + 8, fy);
        ctx.lineTo(px + g.plotW - 8, fy);
        ctx.stroke();
      }
      if (plot.wet) {
        ctx.fillStyle = 'rgba(90,160,255,0.35)';
        roundRect(ctx, px + 4, py + g.plotH - 16, g.plotW - 8, 10, 5);
        ctx.fill();
      }
      if (plot.crop) {
        const crop = cropById(plot.crop);
        drawPlant(ctx, crop, plot.stage, px + g.plotW / 2, py + g.plotH - 8, 1, time);
        if (plot.stage >= 4) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          roundRect(ctx, px + 2, py + 2, g.plotW - 4, g.plotH - 4, 8);
          ctx.stroke();
          text(ctx, 'READY', px + g.plotW / 2, py + 14, 11, '#ffd94d', 'center', true);
        } else {
          text(ctx, STAGES[plot.stage], px + g.plotW / 2, py + 13, 10, 'rgba(255,248,231,0.75)', 'center');
        }
      }
      if (index === hoverPlot || index === cursorPlot) {
        ctx.strokeStyle = index === cursorPlot ? '#ffffff' : '#ffd94d';
        ctx.lineWidth = index === cursorPlot ? 3 : 2;
        roundRect(ctx, px - 2, py - 2, g.plotW + 4, g.plotH + 4, 9);
        ctx.stroke();
      }
    }
  }

  // Droplets.
  for (const d of droplets) {
    ctx.fillStyle = 'rgba(120,190,255,0.9)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGardener(ctx, tool, time) {
  const b = LAYOUT.bottom;
  const x = b.x + 110;
  const y = b.y + 128;
  const bob = Math.sin(time * 2) * 2;
  // Body.
  ctx.fillStyle = '#3f7a3a';
  roundRect(ctx, x - 22, y - 62 + bob, 44, 58, 12);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 76 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(x, y - 86 + bob, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98f2e';
  ctx.beginPath();
  ctx.arc(x, y - 88 + bob, 13, Math.PI, 0);
  ctx.fill();
  // Arm + watering can in hand.
  ctx.strokeStyle = '#3f7a3a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 48 + bob);
  ctx.lineTo(x + 44, y - 30 + bob);
  ctx.stroke();
  const canX = x + 58;
  const canY = y - 34 + bob;
  ctx.fillStyle = tool === 'can' ? '#4a90d9' : '#7fa8c9';
  roundRect(ctx, canX - 16, canY - 12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6aa8';
  ctx.beginPath();
  ctx.moveTo(canX + 16, canY - 6);
  ctx.lineTo(canX + 34, canY + 2);
  ctx.lineTo(canX + 30, canY + 8);
  ctx.lineTo(canX + 16, canY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6aa8';
  ctx.fillRect(canX - 22, canY - 8, 6, 14);
  text(ctx, 'You', x, y + 22, 12, PALETTE.text, 'center', true);
  if (tool === 'can') {
    text(ctx, '💧 in hand', x + 70, y - 52, 12, '#2f6aa8', 'left', true);
  }
}

function drawBottomBar(ctx, garden, tool, selectedSeed, time) {
  const b = LAYOUT.bottom;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();

  drawGardener(ctx, tool, time);
  text(ctx, 'Tools — 1 Seeds · 2 Watering Can · 3 Harvest', b.x + 250, b.y + 12, 13, PALETTE.muted, 'left', true);
  const tools = [
    { id: 'seed', label: '🌱 Seeds', sub: cropById(selectedSeed)?.name ?? '' },
    { id: 'can', label: '💧 Watering Can', sub: 'in hand' },
    { id: 'hand', label: '✋ Harvest', sub: 'pick ripe crops' },
  ];
  for (const t of tools) {
    const btn = { x: b.x + 250 + (t.id === 'seed' ? 0 : t.id === 'can' ? 162 : 324), y: b.y + 24, w: 150, h: 56 };
    const active = tool === t.id;
    ctx.fillStyle = active ? '#2f5d23' : '#e8dcc3';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd94d' : PALETTE.panelEdge;
    ctx.lineWidth = active ? 3 : 1;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.stroke();
    text(ctx, t.label, btn.x + btn.w / 2, btn.y + 20, 15, active ? '#fff8e7' : PALETTE.text, 'center', true);
    text(ctx, t.sub, btn.x + btn.w / 2, btn.y + 40, 11, active ? '#cfe8c0' : PALETTE.muted, 'center');
  }

  // End Day + Sell buttons.
  ctx.fillStyle = '#2f5d23';
  roundRect(ctx, b.x + 250, b.y + 96, 220, 44, 8);
  ctx.fill();
  text(ctx, '🌙 End Day  (N)', b.x + 360, b.y + 119, 16, '#fff8e7', 'center', true);
  const harvestTotal = Object.values(garden.harvest).reduce((a, n) => a + n, 0);
  ctx.fillStyle = harvestTotal > 0 ? '#b8860b' : '#c9b896';
  roundRect(ctx, b.x + 486, b.y + 96, 238, 44, 8);
  ctx.fill();
  text(ctx, `Sell Harvest (${harvestTotal})  (S)`, b.x + 605, b.y + 119, 16, '#fff8e7', 'center', true);

  if (garden.message) {
    text(ctx, garden.message, b.x + 250, b.y + 156, 13, PALETTE.text, 'left');
  } else {
    text(ctx, 'Click a bed to use your tool · Arrow keys move the plot cursor · H for help', b.x + 250, b.y + 156, 12, PALETTE.muted, 'left');
  }
}

function drawSidebar(ctx, garden, selectedSeed) {
  const s = LAYOUT.sidebar;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.stroke();

  text(ctx, '🌱 Seed Inventory', s.x + 16, s.y + 22, 17, PALETTE.text, 'left', true);
  text(ctx, 'click a row to pick · B to buy', s.x + s.w - 16, s.y + 22, 11, PALETTE.muted, 'right');
  text(ctx, 'Seeds', s.x + 52, s.y + 52, 12, PALETTE.muted, 'left', true);
  text(ctx, 'Have', s.x + 218, s.y + 52, 12, PALETTE.muted, 'center');
  text(ctx, 'Price', s.x + 268, s.y + 52, 12, PALETTE.muted, 'center');

  const top = s.y + 76;
  const rowH = 42;
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const ry = top + i * rowH;
    const locked = garden.level < crop.unlockLevel;
    const selected = selectedSeed === crop.id;
    if (selected) {
      ctx.fillStyle = '#e8f2d8';
      roundRect(ctx, s.x + 8, ry, s.w - 16, rowH - 6, 8);
      ctx.fill();
    }
    drawCropIcon(ctx, crop, s.x + 34, ry + 19, 13);
    text(ctx, crop.name + (locked ? `  (Lv ${crop.unlockLevel})` : ''), s.x + 52, ry + 14, 14, locked ? PALETTE.muted : PALETTE.text, 'left', selected);
    text(ctx, crop.blurb, s.x + 52, ry + 30, 10, PALETTE.muted, 'left');
    text(ctx, String(garden.seeds[crop.id] ?? 0), s.x + 218, ry + 19, 15, PALETTE.text, 'center', true);
    text(ctx, `${crop.seedCost}c`, s.x + 268, ry + 19, 13, PALETTE.text, 'center');
    ctx.fillStyle = locked ? '#c9b896' : garden.coins >= crop.seedCost ? '#2f5d23' : '#b8a88a';
    roundRect(ctx, s.x + s.w - 76, ry + 6, 64, 26, 6);
    ctx.fill();
    text(ctx, 'Buy', s.x + s.w - 44, ry + 20, 13, '#fff8e7', 'center', true);
  }

  const hy = top + CROPS.length * rowH + 8;
  text(ctx, '🧺 Harvest Inventory', s.x + 16, hy + 10, 17, PALETTE.text, 'left', true);
  let hyRow = hy + 34;
  let anyHarvest = false;
  let totalValue = 0;
  for (const crop of CROPS) {
    const count = garden.harvest[crop.id] ?? 0;
    if (count <= 0) continue;
    anyHarvest = true;
    totalValue += count * crop.sell;
    drawCropIcon(ctx, crop, s.x + 34, hyRow + 10, 11);
    text(ctx, `${crop.name} × ${count}`, s.x + 52, hyRow + 10, 14, PALETTE.text, 'left');
    text(ctx, `${count * crop.sell} coins`, s.x + s.w - 16, hyRow + 10, 13, '#b8860b', 'right', true);
    hyRow += 28;
  }
  if (!anyHarvest) {
    text(ctx, 'Nothing harvested yet — ripe crops glow gold.', s.x + 16, hyRow + 10, 12, PALETTE.muted, 'left');
    hyRow += 28;
  }
  text(ctx, `Harvest value: ${totalValue} coins`, s.x + 16, hyRow + 14, 13, PALETTE.text, 'left', true);

  const sy = hyRow + 34;
  const season = seasonForDay(garden.day);
  text(ctx, `${SEASON_EMOJI[season.id]} ${season.name} — Day ${dayInSeason(garden.day)} of ${DAYS_PER_SEASON}`, s.x + 16, sy + 8, 15, PALETTE.text, 'left', true);
  const best = CROPS.filter((c) => c.seasons.includes(season.id)).map((c) => c.name);
  text(ctx, `In season now: ${best.join(', ')}.`, s.x + 16, sy + 30, 12, PALETTE.muted, 'left');
  text(ctx, 'In-season crops grow a full stage per watered day;', s.x + 16, sy + 50, 12, PALETTE.muted, 'left');
  text(ctx, 'out-of-season crops grow half as fast. Water daily!', s.x + 16, sy + 68, 12, PALETTE.muted, 'left');
  text(ctx, `Planted ${garden.totalPlanted} · Harvested ${garden.totalHarvested} · Earned ${garden.totalEarned}c`, s.x + 16, sy + 96, 12, PALETTE.muted, 'left');
}

function drawOverlay(ctx, title, lines, footnote) {
  ctx.fillStyle = 'rgba(20, 40, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 150, 600, 420, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 150, 600, 420, 16);
  ctx.stroke();
  text(ctx, title, 640, 196, 30, PALETTE.text, 'center', true);
  let y = 244;
  for (const line of lines) {
    text(ctx, line, 640, y, 15, PALETTE.text, 'center');
    y += 30;
  }
  if (footnote) text(ctx, footnote, 640, 530, 14, PALETTE.muted, 'center', true);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function stepDroplets(dt) {
    for (let i = droplets.length - 1; i >= 0; i -= 1) {
      const d = droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.life <= 0) droplets.splice(i, 1);
    }
  }

  return {
    draw(garden, screen, ui, dt) {
      time += dt;
      stepDroplets(dt);
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawHeader(ctx, garden);
      drawGarden(ctx, garden, ui.hoverPlot, ui.cursorPlot, time);
      drawSidebar(ctx, garden, ui.selectedSeed);
      drawBottomBar(ctx, garden, ui.tool, ui.selectedSeed, time);

      // Watering-can cursor: a small can follows the pointer over the beds.
      if (screen === SCREEN_PLAY && ui.tool === 'can' && ui.mouse.x >= 0 && ui.mouse.y >= LAYOUT.garden.y && ui.mouse.y < LAYOUT.garden.y + 500) {
        ctx.fillStyle = '#4a90d9';
        roundRect(ctx, ui.mouse.x - 12, ui.mouse.y - 26, 26, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#2f6aa8';
        ctx.beginPath();
        ctx.moveTo(ui.mouse.x + 12, ui.mouse.y - 20);
        ctx.lineTo(ui.mouse.x + 26, ui.mouse.y - 14);
        ctx.lineTo(ui.mouse.x + 23, ui.mouse.y - 10);
        ctx.lineTo(ui.mouse.x + 12, ui.mouse.y - 14);
        ctx.closePath();
        ctx.fill();
      }

      if (screen === SCREEN_TITLE) {
        drawOverlay(ctx, '☀ Sunpatch Garden', [
          'Grow a garden through four seasons.',
          'Plant seeds, water them daily, harvest when ripe,',
          'sell the harvest and buy better seeds.',
          '',
          'Mouse: click a bed to use your tool.',
          'Keys: 1 seeds · 2 watering can · 3 harvest · Q pick seed',
          'N end day · S sell harvest · B buy seed · H help · M mute',
          '',
          'Crops grow fastest in their own season —',
          'check the calendar up top before you plant.',
        ], 'Press Space or click to start  ·  your garden is saved in this browser');
      } else if (screen === SCREEN_PAUSED) {
        drawOverlay(ctx, 'Paused', ['The garden waits for you.', 'Your plots stay watered until you come back.'], 'Press P or Esc to keep gardening');
      } else if (screen === SCREEN_HELP) {
        drawOverlay(ctx, 'How to play', [
          '1 / 2 / 3 — pick Seeds, Watering Can, Harvest Hand',
          'Click a plot — plant, water or pick with the picked tool',
          'Arrow keys / WASD — move the plot cursor, Space to use the tool',
          'Q — cycle the seed to plant · B — buy one of the picked seed',
          'N — end the day: watered crops grow overnight, soil dries',
          'S — sell everything in the harvest basket for coins',
          'Seasons last 8 days. In-season crops grow twice as fast.',
          'Earn XP to level up and unlock Ember Pumpkin and Star Melon.',
        ], 'Press H or Esc to close');
      }
    },
  };
}
