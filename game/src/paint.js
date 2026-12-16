// paint.js — Bramblewick's picture-book painting kit. Every stall, crate of
// plums, harbour rooftop and market cat is drawn procedurally on canvas:
// soft gradients, gentle outlines, dappled light. scenes.js composes these
// primitives into the four market scenes; a "mutation" is just a different
// argument to one of these painters, which is how the twin stall differs.

import { mulberry32 } from './rng.js';

export const PANEL_W = 600;
export const PANEL_H = 504;
const INK = 'rgba(46,29,64,0.28)';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function blob(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832);
  ctx.fill();
}

function outline(ctx, width = 2) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Vertical gradient sky with a soft vignette of light. */
export function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

export function sun(ctx, x, y, r, color = '#ffd166', glow = 'rgba(255,209,102,0.35)') {
  const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
  blob(ctx, x, y, r, r, color);
  blob(ctx, x - r * 0.25, y - r * 0.25, r * 0.55, r * 0.55, 'rgba(255,255,255,0.35)');
}

export function moon(ctx, x, y, r, crescent = false) {
  const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2);
  g.addColorStop(0, 'rgba(240,240,255,0.30)');
  g.addColorStop(1, 'rgba(240,240,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  blob(ctx, x, y, r, r, '#f4f1de');
  blob(ctx, x - r * 0.35, y + r * 0.2, r * 0.16, r * 0.16, 'rgba(190,185,160,0.55)');
  blob(ctx, x + r * 0.3, y - r * 0.35, r * 0.12, r * 0.12, 'rgba(190,185,160,0.5)');
  blob(ctx, x + r * 0.15, y + r * 0.45, r * 0.1, r * 0.1, 'rgba(190,185,160,0.45)');
  if (crescent) blob(ctx, x + r * 0.55, y - r * 0.3, r * 0.85, r * 0.85, 'rgba(38,32,84,0.92)');
}

export function stars(ctx, count, seed, alpha = 0.9) {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rng() * PANEL_W;
    const y = rng() * 240;
    const r = 0.8 + rng() * 1.7;
    ctx.globalAlpha = alpha * (0.35 + rng() * 0.65);
    blob(ctx, x, y, r, r, '#fffbe8');
  }
  ctx.globalAlpha = 1;
}

export function cloud(ctx, x, y, s, color = 'rgba(255,255,255,0.92)') {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 26], [-30, 6, 19], [30, 7, 20], [-12, -10, 20], [14, -8, 17]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.72 * s, 0, 0, 6.2832);
    ctx.fill();
  }
  blob(ctx, x, y + 13 * s, 44 * s, 9 * s, 'rgba(120,110,160,0.13)');
}

/** Little distant bird: two arcs. `flip` mirrors it. */
export function bird(ctx, x, y, s, color = 'rgba(46,29,64,0.75)', flip = false) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = 'round';
  const d = flip ? -1 : 1;
  ctx.beginPath();
  ctx.arc(x - 7 * s * d, y, 7 * s, Math.PI * 1.15, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 7 * s * d, y, 7 * s, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();
}

/** Row of crooked rooftops with chimneys and lit windows along the horizon. */
export function rooftops(ctx, baseY, palette, seed, litWindows = true, darkWindowAt = -1) {
  const rng = mulberry32(seed);
  let x = -14;
  let house = 0;
  while (x < PANEL_W + 10) {
    const w = 62 + rng() * 56;
    const h = 66 + rng() * 74;
    const body = palette.bodies[house % palette.bodies.length];
    const roof = palette.roofs[house % palette.roofs.length];
    ctx.fillStyle = body;
    ctx.fillRect(x, baseY - h, w, h);
    // pitched roof
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - 5, baseY - h);
    ctx.lineTo(x + w / 2, baseY - h - 26 - rng() * 14);
    ctx.lineTo(x + w + 5, baseY - h);
    ctx.closePath();
    ctx.fill();
    // chimney
    if (rng() > 0.35) {
      ctx.fillStyle = roof;
      ctx.fillRect(x + w * (0.2 + rng() * 0.55), baseY - h - 34, 11, 26);
    }
    // windows
    const cols = Math.max(1, Math.floor(w / 30));
    const rows = Math.max(1, Math.floor(h / 42));
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const wx = x + 10 + c * 28;
        const wy = baseY - h + 14 + r * 40;
        const idx = house * 10 + c * 3 + r;
        const lit = litWindows && rng() > 0.42 && idx !== darkWindowAt;
        ctx.fillStyle = lit ? palette.windowLit : palette.windowDark;
        rr(ctx, wx, wy, 15, 20, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(46,29,64,0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wx + 7.5, wy); ctx.lineTo(wx + 7.5, wy + 20);
        ctx.moveTo(wx, wy + 10); ctx.lineTo(wx + 15, wy + 10);
        ctx.stroke();
      }
    }
    x += w + 3;
    house++;
  }
}

/** Rolling hill silhouettes behind the rooftops. */
export function hills(ctx, baseY, colors, seed) {
  const rng = mulberry32(seed);
  colors.forEach((color, layer) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    const amp = 34 - layer * 9;
    const lift = layer * 26;
    for (let x = 0; x <= PANEL_W; x += 30) {
      ctx.lineTo(x, baseY - lift - amp * (0.5 + 0.5 * Math.sin(x * 0.011 + seed + layer * 2.1)) - rng() * 5);
    }
    ctx.lineTo(PANEL_W, baseY);
    ctx.closePath();
    ctx.fill();
  });
}

/** Harbour masts and sails peeking over the rooftops. */
export function masts(ctx, baseY, color = 'rgba(46,29,64,0.55)') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (const [x, h] of [[52, 150], [128, 116], [492, 138], [552, 104]]) {
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - h);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 26, baseY - h + 34);
    ctx.lineTo(x + 26, baseY - h + 34);
    ctx.stroke();
    ctx.lineWidth = 3;
    // furled sail
    ctx.fillStyle = 'rgba(244,241,222,0.8)';
    ctx.beginPath();
    ctx.moveTo(x + 3, baseY - h + 8);
    ctx.lineTo(x + 3, baseY - h + 66);
    ctx.lineTo(x + 30, baseY - h + 66);
    ctx.closePath();
    ctx.fill();
  }
}

/** Cobblestone market square floor from y to the bottom of the panel. */
export function cobbles(ctx, y, base, stone, seed) {
  ctx.fillStyle = base;
  ctx.fillRect(0, y, PANEL_W, PANEL_H - y);
  const rng = mulberry32(seed);
  for (let row = 0; row < 5; row++) {
    const cy = y + 14 + row * ((PANEL_H - y) / 4.4);
    const w = 46 + row * 13;
    for (let x = -20 + (row % 2) * 26; x < PANEL_W + 30; x += w) {
      ctx.fillStyle = stone;
      ctx.globalAlpha = 0.16 + rng() * 0.16;
      ctx.beginPath();
      ctx.ellipse(x + rng() * 8, cy + rng() * 5, w * 0.44, 11 + row * 2.4, 0, 0, 6.2832);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Striped scalloped awning. `oddStripe` recolours one stripe (a mutation). */
export function awning(ctx, x, y, w, h, c1, c2, oddStripe = -1, oddColor = '#c77dff') {
  const stripes = 11;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i === oddStripe ? oddColor : i % 2 ? c2 : c1;
    const sx = x + i * sw;
    const sag = Math.sin((i / (stripes - 1)) * Math.PI) * 7;
    ctx.beginPath();
    ctx.moveTo(sx, y + sag * 0.3);
    ctx.lineTo(sx + sw + 1, y + sag * 0.3);
    ctx.lineTo(sx + sw + 1, y + h);
    ctx.arc(sx + sw / 2, y + h, sw / 2, 0, Math.PI);
    ctx.lineTo(sx, y + h);
    ctx.closePath();
    ctx.fill();
    // soft shading down each stripe
    const g = ctx.createLinearGradient(sx, y, sx + sw, y);
    g.addColorStop(0, 'rgba(46,29,64,0.14)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.10)');
    g.addColorStop(1, 'rgba(46,29,64,0.14)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, y, sw, h + sw / 2);
  }
  // top valance bar
  ctx.fillStyle = 'rgba(46,29,64,0.18)';
  ctx.fillRect(x, y, w, 5);
}

/** The stall skeleton: two posts, counter with planks, side boards, shadow. */
export function stallFrame(ctx, wood, woodDark) {
  // ground shadow
  blob(ctx, 300, 486, 272, 20, 'rgba(30,18,48,0.28)');
  // back board (inside of stall, in shade)
  const g = ctx.createLinearGradient(0, 150, 0, 400);
  g.addColorStop(0, 'rgba(46,29,64,0.30)');
  g.addColorStop(1, 'rgba(46,29,64,0.06)');
  ctx.fillStyle = g;
  ctx.fillRect(78, 148, 444, 240);
  // posts
  for (const px of [66, 518]) {
    ctx.fillStyle = wood;
    rr(ctx, px, 118, 16, 356, 5);
    ctx.fill();
    outline(ctx, 1.6);
    ctx.fillStyle = woodDark;
    ctx.fillRect(px + 11, 118, 5, 356);
    blob(ctx, px + 8, 114, 11, 11, woodDark); // finial knob
  }
  // counter top + front planks
  ctx.fillStyle = woodDark;
  rr(ctx, 52, 372, 496, 20, 6);
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = wood;
  ctx.fillRect(62, 392, 476, 76);
  ctx.strokeStyle = 'rgba(46,29,64,0.30)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(62 + i * 59.5, 392);
    ctx.lineTo(62 + i * 59.5, 468);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(62, 430); ctx.lineTo(538, 430);
  ctx.stroke();
  // counter cloth runner
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.fillRect(52, 372, 496, 9);
}

/** Wooden crate; `fill` paints the goods heaped inside, above the rim. */
export function crate(ctx, x, y, w, h, wood = '#b07d4f', woodDark = '#8a5a33') {
  ctx.fillStyle = wood;
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  outline(ctx, 1.8);
  ctx.strokeStyle = 'rgba(46,29,64,0.32)';
  ctx.lineWidth = 2;
  for (const fy of [0.34, 0.67]) {
    ctx.beginPath();
    ctx.moveTo(x + 3, y + h * fy);
    ctx.lineTo(x + w - 3, y + h * fy);
    ctx.stroke();
  }
  ctx.fillStyle = woodDark;
  ctx.fillRect(x, y, w, 7);
  ctx.fillRect(x, y + h - 7, w, 7);
  for (const fx of [0, 1]) ctx.fillRect(x + fx * (w - 8), y, 8, h);
}

/** A heaped pile of round fruit with leaves; deterministic per seed. */
export function fruitPile(ctx, cx, baseY, w, colors, seed, r = 13, rows = 3) {
  const rng = mulberry32(seed);
  for (let row = rows - 1; row >= 0; row--) {
    const n = Math.max(2, Math.round(w / (r * 1.72)) - row);
    const y = baseY - row * r * 1.28;
    for (let i = 0; i < n; i++) {
      const x = cx - ((n - 1) * r * 1.72) / 2 + i * r * 1.72 + (rng() - 0.5) * 4;
      const color = colors[(rng() * colors.length) | 0];
      blob(ctx, x, y, r, r * 0.94, color);
      blob(ctx, x - r * 0.34, y - r * 0.36, r * 0.34, r * 0.26, 'rgba(255,255,255,0.5)');
      if (rng() > 0.55) {
        ctx.fillStyle = '#5a9367';
        ctx.beginPath();
        ctx.ellipse(x + 3, y - r - 1, 6, 3.2, -0.6, 0, 6.2832);
        ctx.fill();
      }
    }
  }
}

/** Glass preserve jar with lid and a paper label. */
export function jar(ctx, x, y, w, h, fill, lid = '#c0392b') {
  ctx.fillStyle = fill;
  rr(ctx, x, y + 8, w, h - 8, 6);
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, x + 4, y + 12, w * 0.26, h - 22, 4);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  rr(ctx, x + w * 0.24, y + h * 0.42, w * 0.52, h * 0.3, 3);
  ctx.fill();
  ctx.fillStyle = lid;
  rr(ctx, x - 2, y, w + 4, 11, 4);
  ctx.fill();
  outline(ctx, 1.4);
}

export function bottle(ctx, x, y, w, h, glass, label = '#fff8e7') {
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.34);
  ctx.quadraticCurveTo(x, y + h * 0.16, x + w * 0.34, y + h * 0.12);
  ctx.lineTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.66, y);
  ctx.lineTo(x + w * 0.66, y + h * 0.12);
  ctx.quadraticCurveTo(x + w, y + h * 0.16, x + w, y + h * 0.34);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = label;
  rr(ctx, x + 3, y + h * 0.48, w - 6, h * 0.3, 3);
  ctx.fill();
  ctx.fillStyle = '#d9a05b';
  ctx.fillRect(x + w * 0.34, y - 5, w * 0.32, 8);
}

export function barrel(ctx, x, y, w, h, wood = '#9c6642', bands = 3) {
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x - 5, y + h / 2, x + 4, y + h);
  ctx.lineTo(x + w - 4, y + h);
  ctx.quadraticCurveTo(x + w + 5, y + h / 2, x + w - 4, y);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.8);
  ctx.strokeStyle = 'rgba(46,29,64,0.3)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 5) * i, y + 2);
    ctx.quadraticCurveTo(x + (w / 5) * i + (i < 2.5 ? -3 : 3), y + h / 2, x + (w / 5) * i, y + h - 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d4a68';
  for (let i = 0; i < bands; i++) {
    const by = y + (h / (bands + 1)) * (i + 1) - 4;
    ctx.fillRect(x - 2, by, w + 4, 8);
  }
  blob(ctx, x + w / 2, y + 2, w / 2 - 3, 7, '#c08b57');
}

export function sack(ctx, x, y, w, h, color = '#cbb593', tie = '#a03d63') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + 12);
  ctx.quadraticCurveTo(x - 4, y + h * 0.55, x + 4, y + h);
  ctx.lineTo(x + w - 4, y + h);
  ctx.quadraticCurveTo(x + w + 4, y + h * 0.55, x + w * 0.7, y + 12);
  ctx.quadraticCurveTo(x + w / 2, y + 2, x + w * 0.3, y + 12);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.8);
  ctx.fillStyle = tie;
  rr(ctx, x + w * 0.26, y + 9, w * 0.48, 9, 4);
  ctx.fill();
  blob(ctx, x + w * 0.36, y + h * 0.55, w * 0.16, h * 0.2, 'rgba(255,255,255,0.25)');
}

/** Chalkboard A-sign with hand-lettered lines. */
export function chalkboard(ctx, x, y, w, h, title, lines, titleColor = '#ffd166') {
  ctx.fillStyle = '#6d4c2f';
  rr(ctx, x - 5, y - 5, w + 10, h + 10, 7);
  ctx.fill();
  ctx.fillStyle = '#2e4053';
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = `700 ${Math.round(w * 0.17)}px Georgia, serif`;
  ctx.fillText(title, x + w / 2, y + h * 0.26);
  ctx.strokeStyle = 'rgba(255,248,231,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + h * 0.34);
  ctx.lineTo(x + w - 12, y + h * 0.34);
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = `${Math.round(w * 0.145)}px Georgia, serif`;
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h * (0.52 + i * 0.2)));
}

/** Hanging wooden sign on a bracket; `arrow` -1/0/1 points left/none/right. */
export function hangingSign(ctx, x, y, w, h, text, board = '#7a4a2b', arrow = 0) {
  ctx.strokeStyle = 'rgba(46,29,64,0.8)';
  ctx.lineWidth = 3;
  for (const fx of [0.18, 0.82]) {
    ctx.beginPath();
    ctx.moveTo(x + w * fx, y - 16);
    ctx.lineTo(x + w * fx, y);
    ctx.stroke();
  }
  ctx.fillStyle = board;
  rr(ctx, x, y, w, h, 9);
  ctx.fill();
  outline(ctx, 2);
  ctx.strokeStyle = 'rgba(255,248,231,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 6);
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(h * 0.42)}px Georgia, serif`;
  ctx.fillText(text, x + w / 2 - arrow * 8, y + h * 0.66);
  if (arrow !== 0) {
    ctx.fillStyle = '#ffd166';
    const ax = x + w / 2 + arrow * (w / 2 - 20);
    ctx.beginPath();
    ctx.moveTo(ax + arrow * 11, y + h / 2);
    ctx.lineTo(ax - arrow * 7, y + h / 2 - 9);
    ctx.lineTo(ax - arrow * 7, y + h / 2 + 9);
    ctx.closePath();
    ctx.fill();
  }
}

/** Bunting strung between two points; `oddFlag` recolours one flag. */
export function bunting(ctx, x1, y1, x2, y2, colors, flags = 9, oddFlag = -1, oddColor = '#2ec4b6') {
  const sag = 34;
  const pt = (t) => [
    x1 + (x2 - x1) * t,
    y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag,
  ];
  ctx.strokeStyle = 'rgba(46,29,64,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const [x, y] = pt(i / 24);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < flags; i++) {
    const t0 = (i + 0.12) / flags;
    const t1 = (i + 0.88) / flags;
    const [ax, ay] = pt(t0);
    const [bx, by] = pt(t1);
    ctx.fillStyle = i === oddFlag ? oddColor : colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo((ax + bx) / 2, Math.max(ay, by) + 30);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 1.2);
  }
}

/** Festoon string lights; `darkBulb` leaves one bulb unlit. */
export function stringLights(ctx, x1, y1, x2, y2, bulbs = 11, darkBulb = -1) {
  const sag = 40;
  const pt = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag];
  ctx.strokeStyle = 'rgba(20,14,40,0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const [x, y] = pt(i / 24);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  const hues = ['#ffd166', '#ff9fb2', '#8ecae6', '#7be0a3', '#f4a261'];
  for (let i = 0; i < bulbs; i++) {
    const [x, y] = pt((i + 0.5) / bulbs);
    const lit = i !== darkBulb;
    ctx.strokeStyle = 'rgba(20,14,40,0.85)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
    if (lit) {
      const g = ctx.createRadialGradient(x, y + 15, 2, x, y + 15, 26);
      g.addColorStop(0, 'rgba(255,220,140,0.55)');
      g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 26, y - 11, 52, 52);
    }
    blob(ctx, x, y + 15, 6.5, 7.5, lit ? hues[i % hues.length] : '#4a4560');
    if (lit) blob(ctx, x - 2, y + 12, 2, 2.6, 'rgba(255,255,255,0.85)');
  }
}

/** The market cat, sitting. Options drive several classic mutations. */
export function cat(ctx, x, y, s = 1, { fur = '#e8913a', stripes = '#c96f22', tailUp = true, bow = false, eyesOpen = true } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // tail
  ctx.strokeStyle = fur;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (tailUp) {
    ctx.moveTo(16, -6);
    ctx.quadraticCurveTo(38, -14, 34, -46);
  } else {
    ctx.moveTo(16, -4);
    ctx.quadraticCurveTo(40, 2, 48, -8);
  }
  ctx.stroke();
  ctx.strokeStyle = stripes;
  ctx.lineWidth = 9;
  ctx.beginPath();
  if (tailUp) { ctx.moveTo(35, -38); ctx.lineTo(34, -46); } else { ctx.moveTo(42, -4); ctx.lineTo(48, -8); }
  ctx.stroke();
  // body (sitting pear)
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-24, -34, -8, -48);
  ctx.quadraticCurveTo(0, -54, 9, -48);
  ctx.quadraticCurveTo(24, -34, 20, 0);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.8);
  // chest patch + stripes
  blob(ctx, 0, -22, 9, 15, 'rgba(255,248,231,0.85)');
  ctx.strokeStyle = stripes;
  ctx.lineWidth = 3.4;
  for (const [sx, sy] of [[-17, -30], [-18, -18], [17, -30], [18, -18]]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx * 0.72, sy + 3);
    ctx.stroke();
  }
  // front paws
  blob(ctx, -9, -2, 7, 4.5, fur);
  blob(ctx, 9, -2, 7, 4.5, fur);
  // head + ears
  for (const d of [-1, 1]) {
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(d * 15, -64);
    ctx.lineTo(d * 19, -84);
    ctx.lineTo(d * 4, -72);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 1.6);
    ctx.fillStyle = '#f4a7b9';
    ctx.beginPath();
    ctx.moveTo(d * 13, -66);
    ctx.lineTo(d * 16, -78);
    ctx.lineTo(d * 7, -70);
    ctx.closePath();
    ctx.fill();
  }
  blob(ctx, 0, -60, 19, 16.5, fur);
  ctx.strokeStyle = stripes;
  ctx.lineWidth = 3;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(dx, -75);
    ctx.lineTo(dx, -68);
    ctx.stroke();
  }
  // face
  if (eyesOpen) {
    blob(ctx, -7, -61, 2.6, 3.4, '#2e1d40');
    blob(ctx, 7, -61, 2.6, 3.4, '#2e1d40');
    blob(ctx, -7.8, -62.4, 0.9, 1.1, '#fff');
    blob(ctx, 6.2, -62.4, 0.9, 1.1, '#fff');
  } else {
    ctx.strokeStyle = '#2e1d40';
    ctx.lineWidth = 2.2;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(d * 7, -62, 3.4, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
  blob(ctx, 0, -55, 2.6, 1.9, '#e5638c');
  ctx.strokeStyle = 'rgba(46,29,64,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-2.6, -53.5, 2.8, 0.2, Math.PI * 0.75);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2.6, -53.5, 2.8, Math.PI * 0.25, Math.PI - 0.2);
  ctx.stroke();
  // whiskers
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  for (const d of [-1, 1]) {
    for (const dy of [-2, 1.5]) {
      ctx.beginPath();
      ctx.moveTo(d * 12, -56 + dy);
      ctx.lineTo(d * 26, -57 + dy * 1.8);
      ctx.stroke();
    }
  }
  if (bow) {
    ctx.fillStyle = '#ef476f';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(13, -76);
      ctx.lineTo(13 + d * 11, -83);
      ctx.lineTo(13 + d * 11, -69);
      ctx.closePath();
      ctx.fill();
    }
    blob(ctx, 13, -76, 3.6, 3.6, '#c9184a');
  }
  ctx.restore();
}

/** Brass balance scale with goods in the pans. */
export function balanceScale(ctx, x, y, s = 1, leftCount = 3, rightCount = 2, fruit = '#e63946') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#8a6d2f';
  ctx.fillStyle = '#b8912f';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
  blob(ctx, 0, -68, 6, 6, '#d4af37');
  ctx.beginPath(); ctx.moveTo(-52, -58); ctx.lineTo(52, -58); ctx.stroke();
  ctx.fillRect(-20, -4, 40, 6);
  for (const [px, count] of [[-52, leftCount], [52, rightCount]]) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#8a6d2f';
    for (const dx of [-17, 17]) {
      ctx.beginPath();
      ctx.moveTo(px, -58);
      ctx.lineTo(px + dx, -30);
      ctx.stroke();
    }
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(px, -32, 21, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 1.4);
    for (let i = 0; i < count; i++) {
      const fx = px + (i - (count - 1) / 2) * 13;
      blob(ctx, fx, -36 - (i === 1 && count === 3 ? 9 : 0), 8, 7.4, fruit);
      blob(ctx, fx - 2.6, -39 - (i === 1 && count === 3 ? 9 : 0), 2.4, 1.8, 'rgba(255,255,255,0.55)');
    }
  }
  ctx.restore();
}

/** Bucket of cut flowers. */
export function flowerBucket(ctx, x, y, w, h, blooms, seed, bucket = '#5d7a8c') {
  const rng = mulberry32(seed);
  // stems + leaves first
  ctx.strokeStyle = '#4a7c59';
  ctx.lineWidth = 3;
  const heads = [];
  for (let i = 0; i < 9; i++) {
    const hx = x + w * (0.14 + 0.72 * (i / 8)) + (rng() - 0.5) * 8;
    const hy = y - 34 - rng() * 44;
    heads.push([hx, hy]);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 6);
    ctx.quadraticCurveTo(hx, y - 16, hx, hy + 6);
    ctx.stroke();
    ctx.fillStyle = '#5a9367';
    ctx.beginPath();
    ctx.ellipse((hx + x + w / 2) / 2 + 7, y - 18 - rng() * 12, 9, 4, -0.7, 0, 6.2832);
    ctx.fill();
  }
  // bucket
  ctx.fillStyle = bucket;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 6, y + h);
  ctx.lineTo(x + w - 6, y + h);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.8);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 7, y + 4, 9, h - 10);
  blob(ctx, x + w / 2, y + 2, w / 2, 6, 'rgba(46,29,64,0.35)');
  // blooms: petal rosettes
  heads.forEach(([hx, hy], i) => {
    const color = blooms[i % blooms.length];
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * 6.2832 + i;
      blob(ctx, hx + Math.cos(a) * 7.5, hy + Math.sin(a) * 7.5, 6.4, 6.4, color);
    }
    blob(ctx, hx, hy, 5, 5, '#ffd166');
    blob(ctx, hx, hy, 2.2, 2.2, '#e08e2b');
  });
}

/** Potted herb with leafy sprigs. */
export function herbPot(ctx, x, y, s = 1, pot = '#c1666b', leaf = '#5a9367', sprigs = 7, seed = 5) {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#4a7c59';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < sprigs; i++) {
    const a = -Math.PI / 2 + (i / (sprigs - 1) - 0.5) * 1.5;
    const len = 34 + rng() * 20;
    const tx = Math.cos(a) * len;
    const ty = -14 + Math.sin(a) * len;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(tx * 0.4, ty * 0.7, tx, ty);
    ctx.stroke();
    for (let j = 1; j <= 3; j++) {
      const t = j / 3.4;
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.ellipse(tx * t + 5, ty * t - 4, 7.5, 3.6, a + 0.7, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(tx * t - 5, ty * t - 4, 7.5, 3.6, a - 0.7, 0, 6.2832);
      ctx.fill();
    }
  }
  ctx.fillStyle = pot;
  ctx.beginPath();
  ctx.moveTo(-21, -16);
  ctx.lineTo(-16, 16);
  ctx.lineTo(16, 16);
  ctx.lineTo(21, -16);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.8);
  ctx.fillStyle = 'rgba(46,29,64,0.18)';
  ctx.fillRect(-21, -16, 42, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.restore();
}

/** A fish on crushed ice. `flip` turns it head-to-tail. */
export function fish(ctx, x, y, s = 1, body = '#7fb3c8', flip = false, eye = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((flip ? -1 : 1) * s, s);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-12, -15, 18, -11);
  ctx.quadraticCurveTo(36, -6, 38, 0);
  ctx.quadraticCurveTo(36, 7, 18, 12);
  ctx.quadraticCurveTo(-12, 16, -34, 0);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.7);
  // tail + fin
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.lineTo(-48, -13);
  ctx.lineTo(-45, 0);
  ctx.lineTo(-48, 13);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.5);
  ctx.beginPath();
  ctx.moveTo(-2, -12);
  ctx.quadraticCurveTo(6, -22, 14, -11);
  ctx.closePath();
  ctx.fill();
  // belly sheen + scales
  blob(ctx, 2, 5, 26, 6, 'rgba(255,255,255,0.4)');
  ctx.strokeStyle = 'rgba(46,29,64,0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-14 + i * 11, 0, 8, -1.1, 1.1);
    ctx.stroke();
  }
  // gill + eye
  ctx.beginPath();
  ctx.arc(22, 0, 10, -1.2, 1.2);
  ctx.stroke();
  if (eye) {
    blob(ctx, 29, -3, 3, 3, '#2e1d40');
    blob(ctx, 28, -4.2, 1.1, 1.1, '#fff');
  }
  ctx.restore();
}

/** Crushed-ice bed with sparkle. */
export function iceBed(ctx, x, y, w, h, seed = 9) {
  ctx.fillStyle = '#dceef5';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  outline(ctx, 1.8);
  const rng = mulberry32(seed);
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(150,195,220,0.55)';
    const ix = x + 8 + rng() * (w - 16);
    const iy = y + 6 + rng() * (h - 12);
    ctx.beginPath();
    ctx.moveTo(ix, iy - 4);
    ctx.lineTo(ix + 5, iy + 3);
    ctx.lineTo(ix - 5, iy + 3);
    ctx.closePath();
    ctx.fill();
  }
}

export function breadLoaf(ctx, x, y, w, h, crust = '#d9a05b', slashes = 3) {
  ctx.fillStyle = crust;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x - 4, y + h * 0.25, x + w * 0.22, y + 4);
  ctx.quadraticCurveTo(x + w / 2, y - 6, x + w * 0.78, y + 4);
  ctx.quadraticCurveTo(x + w + 4, y + h * 0.25, x + w, y + h);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.8);
  blob(ctx, x + w / 2, y + h * 0.3, w * 0.34, h * 0.2, 'rgba(255,240,200,0.45)');
  ctx.strokeStyle = 'rgba(122,74,43,0.65)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < slashes; i++) {
    const sx = x + w * (0.28 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(sx - 6, y + h * 0.42);
    ctx.lineTo(sx + 6, y + h * 0.2);
    ctx.stroke();
  }
}

export function cheeseWheel(ctx, x, y, r, rind = '#e9b44c', wedge = false) {
  blob(ctx, x, y, r, r * 0.82, rind);
  outline(ctx, 1.8);
  blob(ctx, x, y - r * 0.1, r * 0.8, r * 0.58, '#f6d67c');
  for (const [dx, dy, hr] of [[-0.35, -0.1, 0.16], [0.25, 0.12, 0.2], [0.05, -0.34, 0.12], [0.5, -0.22, 0.1]]) {
    blob(ctx, x + dx * r, y + dy * r, hr * r, hr * r * 0.8, 'rgba(201,143,44,0.55)');
  }
  if (wedge) {
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + r * 1.02, y - r * 0.42);
    ctx.lineTo(x + r * 1.02, y + r * 0.3);
    ctx.closePath();
    ctx.fill();
  }
}

export function pumpkin(ctx, x, y, r, color = '#e07a2f', face = false) {
  for (const [dx, w] of [[-0.62, 0.55], [0.62, 0.55], [-0.3, 0.62], [0.3, 0.62], [0, 0.66]]) {
    blob(ctx, x + dx * r, y, w * r, r * 0.88, color);
  }
  outline(ctx, 1.6);
  ctx.strokeStyle = 'rgba(122,58,20,0.4)';
  ctx.lineWidth = 2;
  for (const dx of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * r, y, r * 0.3, r * 0.86, 0, -1.2, 1.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a7d3c';
  rr(ctx, x - 4, y - r - 8, 9, 14, 3);
  ctx.fill();
  if (face) {
    ctx.fillStyle = '#3a2410';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + d * r * 0.42, y - r * 0.28);
      ctx.lineTo(x + d * r * 0.16, y - r * 0.02);
      ctx.lineTo(x + d * r * 0.66, y - r * 0.02);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y + r * 0.34);
    for (let i = 0; i < 5; i++) {
      ctx.lineTo(x - r * 0.5 + (i + 0.5) * r * 0.2, y + r * (i % 2 ? 0.34 : 0.52));
      ctx.lineTo(x - r * 0.5 + (i + 1) * r * 0.2, y + r * 0.34);
    }
    ctx.closePath();
    ctx.fill();
  }
}

/** Paper price tag on a string. */
export function priceTag(ctx, x, y, text, color = '#fff8e7') {
  ctx.strokeStyle = 'rgba(46,29,64,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = color;
  rr(ctx, x - 21, y, 42, 24, 5);
  ctx.fill();
  outline(ctx, 1.4);
  blob(ctx, x, y + 5, 2.6, 2.6, '#cbb593');
  ctx.fillStyle = '#7a4a2b';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 19);
}

/** Wheelbarrow with a heap of goods. */
export function wheelbarrow(ctx, x, y, s = 1, heapColor = '#e63946', seed = 3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // legs + handles
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, -16); ctx.lineTo(66, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -14); ctx.lineTo(34, 8); ctx.stroke();
  // tub
  ctx.fillStyle = '#4a7c59';
  ctx.beginPath();
  ctx.moveTo(-58, -34);
  ctx.lineTo(48, -34);
  ctx.lineTo(34, -8);
  ctx.lineTo(-38, -8);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(-58, -34, 106, 7);
  // heap
  fruitPile(ctx, -4, -36, 84, [heapColor, heapColor, '#f4a261'], seed, 11, 2);
  // wheel
  blob(ctx, -46, 2, 15, 15, '#5d4a68');
  blob(ctx, -46, 2, 9, 9, '#8d7ba8');
  blob(ctx, -46, 2, 3.4, 3.4, '#3a2c4a');
  ctx.restore();
}

/** Hanging herb/garlic braid from the awning. */
export function braid(ctx, x, y, bulbs, color = '#f1e3c6', leaf = '#7a9b5a') {
  ctx.strokeStyle = 'rgba(90,70,40,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + bulbs * 17);
  ctx.stroke();
  for (let i = 0; i < bulbs; i++) {
    const by = y + 14 + i * 17;
    const d = i % 2 ? 1 : -1;
    blob(ctx, x + d * 7, by, 9, 11, color);
    outline(ctx, 1.3);
    ctx.strokeStyle = 'rgba(160,130,80,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + d * 7, by - 9);
    ctx.lineTo(x + d * 7, by + 9);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(x + d * 15, by - 8, 7, 3, d * 0.8, 0, 6.2832);
    ctx.fill();
  }
}

/** Arched arcade backdrop for the flower scene. */
export function arcade(ctx, baseY, stone, stoneDark, archGlow) {
  ctx.fillStyle = stone;
  ctx.fillRect(0, 60, PANEL_W, baseY - 60);
  for (let i = 0; i < 4; i++) {
    const ax = 26 + i * 148;
    const g = ctx.createLinearGradient(0, 110, 0, baseY);
    g.addColorStop(0, archGlow);
    g.addColorStop(1, 'rgba(46,29,64,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(ax, baseY);
    ctx.lineTo(ax, 190);
    ctx.arc(ax + 58, 190, 58, Math.PI, 0);
    ctx.lineTo(ax + 116, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = stoneDark;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.fillStyle = stoneDark;
  ctx.fillRect(0, 52, PANEL_W, 16);
  for (let x = 10; x < PANEL_W; x += 42) blob(ctx, x, 60, 5, 5, 'rgba(255,248,231,0.5)');
}
