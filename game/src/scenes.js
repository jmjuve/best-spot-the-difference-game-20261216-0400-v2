// scenes.js — the four Bramblewick Market stalls. Each scene is a painter
// composed from paint.js primitives plus a pool of planted differences.
// Painting with an empty mutation set gives the true stall; painting with a
// set of difference ids gives the enchanted twin. A round picks a seeded
// subset of the pool, so no two visits to a stall hide quite the same tricks.

import {
  PANEL_W, PANEL_H, rr, sky, sun, moon, stars, cloud, bird, rooftops, hills,
  masts, cobbles, awning, stallFrame, crate, fruitPile, jar, bottle, barrel,
  sack, chalkboard, hangingSign, bunting, stringLights, cat, balanceScale,
  flowerBucket, herbPot, fish, iceBed, breadLoaf, cheeseWheel, pumpkin,
  priceTag, wheelbarrow, braid, arcade,
} from './paint.js';

// ---- small scene-local painters -------------------------------------------

function gull(ctx, x, y, s = 1, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((flip ? -1 : 1) * s, s);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-11, 0, 11, Math.PI * 1.12, Math.PI * 1.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, 0, 11, Math.PI * 1.08, Math.PI * 1.88);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 3, 9, 4.6, 0, 0, 6.2832);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9, 0, 4.2, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  ctx.moveTo(12.5, -1);
  ctx.lineTo(19, 1);
  ctx.lineTo(12.5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function crab(ctx, x, y, s = 1, color = '#e4572e', claws = 2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(d * 16, 2 + i * 3);
      ctx.quadraticCurveTo(d * 30, -2 + i * 5, d * 34, 8 + i * 4);
      ctx.stroke();
    }
    if (claws === 2 || d < 0) {
      ctx.beginPath();
      ctx.moveTo(d * 14, -6);
      ctx.quadraticCurveTo(d * 28, -16, d * 30, -24);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(d * 31, -27, 8.5, 0.6, 5.6);
      ctx.lineTo(d * 31, -27);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 14, 0, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-5, -5, 11, 6, -0.3, 0, 6.2832);
  ctx.fill();
  for (const d of [-1, 1]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(d * 6, -12);
    ctx.lineTo(d * 7, -20);
    ctx.stroke();
    ctx.fillStyle = '#2e1d40';
    ctx.beginPath();
    ctx.arc(d * 7, -21, 3.2, 0, 6.2832);
    ctx.fill();
  }
  ctx.restore();
}

function lemonHalf(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f6d743';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#fdf0a6';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = '#e9c33c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.stroke();
  }
}

function wateringCan(ctx, x, y, s = 1, color = '#2a9d8f') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); // spout
  ctx.moveTo(-16, -12);
  ctx.lineTo(-46, -34);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); // rose head
  ctx.ellipse(-50, -37, 9, 6, -0.7, 0, 6.2832);
  ctx.fill();
  ctx.beginPath(); // handle
  ctx.arc(16, -26, 17, -1.9, 1.2);
  ctx.stroke();
  ctx.fillStyle = color;
  rr(ctx, -22, -42, 46, 44, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, -18, -38, 10, 36, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(46,29,64,0.35)';
  ctx.beginPath();
  ctx.ellipse(1, -42, 15, 4.5, 0, 0, 6.2832);
  ctx.fill();
  ctx.restore();
}

function bee(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(220,240,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-3, -10, 9, 5, -0.6, 0, 6.2832);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6, -11, 8, 4.6, 0.5, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#f6c945';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9.5, 0, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#2e1d40';
  for (const dx of [-5, 2]) {
    ctx.beginPath();
    ctx.ellipse(dx, 0, 3, 9, 0, 0, 6.2832);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(11, -2, 2.2, 0, 6.2832);
  ctx.fill();
  ctx.restore();
}

function candleJar(ctx, x, y, lit = true) {
  if (lit) {
    const g = ctx.createRadialGradient(x, y - 14, 3, x, y - 14, 44);
    g.addColorStop(0, 'rgba(255,190,90,0.55)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 44, y - 58, 88, 88);
  }
  jar(ctx, x - 15, y - 34, 30, 36, 'rgba(255,214,150,0.9)', '#8a5a33');
  if (lit) {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.ellipse(x, y - 16, 4.6, 8.5, 0.12, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x, y - 13, 2.2, 4.4, 0.12, 0, 6.2832);
    ctx.fill();
  }
}

function sunflower(ctx, x, y, r = 17, petals = 12) {
  ctx.fillStyle = '#f6b73c';
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * 6.2832;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.52, r * 0.26, a, 0, 6.2832);
    ctx.fill();
  }
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = 'rgba(46,29,64,0.4)';
  for (const [dx, dy] of [[-0.25, -0.2], [0.2, 0.1], [0, -0.35], [-0.1, 0.3], [0.32, -0.25]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, 2.2, 0, 6.2832);
    ctx.fill();
  }
}

function shelf(ctx, x, y, w) {
  ctx.fillStyle = '#8a5a33';
  rr(ctx, x, y, w, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#6d4c2f';
  for (const fx of [0.08, 0.92]) {
    ctx.beginPath();
    ctx.moveTo(x + w * fx, y + 10);
    ctx.lineTo(x + w * fx + 12, y + 10);
    ctx.lineTo(x + w * fx, y + 26);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- Scene 1: First Light Fruit Stall --------------------------------------

function paintFruitStall(ctx, mut) {
  const m = (id) => mut.has(id);
  sky(ctx, [[0, '#ffe3c2'], [0.45, '#ffd0a8'], [0.75, '#f7b98a'], [1, '#e89b7a']]);
  sun(ctx, 508, 76, m('shy-sun') ? 17 : 27, '#ffb703');
  cloud(ctx, 132, 88, 0.85, 'rgba(255,244,230,0.95)');
  cloud(ctx, 348, 58, 0.62, 'rgba(255,244,230,0.9)');
  bird(ctx, 118, 58, 1);
  if (!m('lost-bird')) bird(ctx, 168, 42, 0.85);
  bird(ctx, 216, 66, 1.1);
  hills(ctx, 318, ['rgba(150,110,140,0.45)', 'rgba(120,95,130,0.5)'], 7);
  rooftops(ctx, 330, {
    bodies: ['#c98a6b', '#b57a63', '#d29a76', '#a9715c'],
    roofs: ['#7a4a5e', '#8a5468', '#6d4256'],
    windowLit: '#ffe9a8', windowDark: 'rgba(90,55,70,0.8)',
  }, 11, true);
  cobbles(ctx, 452, '#c98d6e', '#8a5a48', 21);
  stallFrame(ctx, '#a9713f', '#7d4f28');
  awning(ctx, 50, 96, 500, 66, '#e4572e', '#fff3e0', m('plum-stripe') ? 3 : -1, '#8e44ad');
  // hanging sign + braid + preserve shelf
  hangingSign(ctx, 206, 184, 128, 46, 'FRUIT', '#7a4a2b', m('sign-arrow') ? -1 : 1);
  braid(ctx, 104, 178, m('short-braid') ? 4 : 5);
  shelf(ctx, 398, 248, 148);
  jar(ctx, 408, 196, 32, 52, '#c9184a');
  if (!m('missing-jar')) jar(ctx, 452, 196, 32, 52, '#e07a2f');
  jar(ctx, 496, 196, 32, 52, '#7a9b3a');
  // counter goods: apples, oranges, scale, pears
  fruitPile(ctx, 145, 340, 104, m('green-apples') ? ['#7fb069', '#95c46a', '#6a9a4f'] : ['#d62828', '#e63946', '#c1121f'], 31);
  crate(ctx, 86, 338, 118, 38);
  fruitPile(ctx, 273, 340, 104, ['#f4842c', '#f59b3c', '#e8730c'], 37);
  crate(ctx, 214, 338, 118, 38);
  priceTag(ctx, 273, 300, m('orange-price') ? '5' : '2');
  balanceScale(ctx, 386, 374, 0.92, m('light-pan') ? 2 : 3, 2, '#e63946');
  fruitPile(ctx, 496, 340, 84, m('plum-pears') ? ['#7b2d8b', '#9333a8', '#66247a'] : ['#b7c94e', '#c9d66b', '#a3b83e'], 41);
  crate(ctx, 448, 338, 96, 38);
  // front row: chalkboard, sack, plum crate, cat crate, barrel
  chalkboard(ctx, 16, 390, 96, 106, 'TODAY', [m('chalk-price') ? 'plums 8' : 'plums 3', 'pears 2']);
  sack(ctx, 120, 428, 58, 68, '#cbb593', m('sack-tie') ? '#2a9d8f' : '#a03d63');
  fruitPile(ctx, 308, 448, 118, ['#7b2d8b', '#9333a8', '#5e1f6e'], 43, 12, 2);
  crate(ctx, 238, 446, 140, 50);
  crate(ctx, 398, 444, 130, 52);
  cat(ctx, 452, 446, 0.95, { tailUp: !m('cat-tail'), bow: m('cat-bow') });
  barrel(ctx, 534, 412, 56, 84, '#9c6642', m('barrel-bands') ? 2 : 3);
  bunting(ctx, 26, 22, 574, 22, ['#e4572e', '#f6c945', '#2a9d8f', '#ef476f', '#8ecae6'], 9, m('teal-flag') ? 4 : -1, '#123f7b');
}

const FRUIT_DIFFS = [
  { id: 'plum-stripe', x: 208, y: 132, r: 42, label: 'a plum stripe crept into the awning' },
  { id: 'shy-sun', x: 508, y: 76, r: 40, label: 'the sun shrank, shy of the market' },
  { id: 'lost-bird', x: 168, y: 44, r: 34, label: 'one dawn bird flew off' },
  { id: 'teal-flag', x: 300, y: 62, r: 38, label: 'the middle bunting flag turned navy' },
  { id: 'sign-arrow', x: 300, y: 207, r: 44, label: 'the FRUIT sign points the wrong way' },
  { id: 'short-braid', x: 104, y: 248, r: 36, label: 'the garlic braid lost a bulb' },
  { id: 'missing-jar', x: 468, y: 222, r: 38, label: 'a preserve jar vanished from the shelf' },
  { id: 'green-apples', x: 145, y: 322, r: 44, label: 'the red apples turned green' },
  { id: 'orange-price', x: 273, y: 312, r: 36, label: 'oranges quietly cost 5 now' },
  { id: 'light-pan', x: 338, y: 334, r: 38, label: 'the scale pan lost an apple' },
  { id: 'plum-pears', x: 496, y: 322, r: 44, label: 'the pears became plums' },
  { id: 'chalk-price', x: 64, y: 452, r: 40, label: 'the chalkboard raised plum prices' },
  { id: 'sack-tie', x: 149, y: 442, r: 36, label: 'the sack tie changed colour' },
  { id: 'cat-bow', x: 466, y: 374, r: 36, label: 'someone tied a bow on the cat' },
  { id: 'cat-tail', x: 488, y: 410, r: 38, label: 'the cat dropped her tail' },
  { id: 'barrel-bands', x: 562, y: 454, r: 40, label: 'the barrel lost an iron band' },
];

// ---- Scene 2: The Harbour Fish Counter -------------------------------------

function paintFishStall(ctx, mut) {
  const m = (id) => mut.has(id);
  sky(ctx, [[0, '#bfe8f2'], [0.5, '#9fd8e8'], [0.8, '#7fc4d8'], [1, '#6db3c9']]);
  sun(ctx, 84, 70, 24, '#fff3b0', 'rgba(255,243,176,0.4)');
  cloud(ctx, 300, 64, 0.8);
  cloud(ctx, 492, 96, 0.66);
  gull(ctx, 196, 56, 1);
  if (!m('lost-gull')) gull(ctx, 262, 38, 0.85, true);
  gull(ctx, 428, 52, 1.05);
  masts(ctx, 322);
  rooftops(ctx, 334, {
    bodies: ['#7d9db5', '#6d8fa8', '#8fabbf', '#5f8099'],
    roofs: ['#3d5a73', '#33506a', '#476a85'],
    windowLit: '#fff3c4', windowDark: 'rgba(40,70,95,0.85)',
  }, 23, false);
  cobbles(ctx, 452, '#7d9db0', '#4a6b7d', 29);
  stallFrame(ctx, '#5d7a8c', '#3f5a6b');
  awning(ctx, 50, 96, 500, 66, '#177e89', '#f4fbfb', m('coral-stripe') ? 7 : -1, '#e4572e');
  hangingSign(ctx, 232, 184, 136, 46, m('sign-word') ? 'FISH!' : 'FISH', '#2c4a5e', 0);
  braid(ctx, 104, 178, m('short-braid') ? 4 : 5, '#f1e3c6');
  shelf(ctx, 404, 248, 142);
  jar(ctx, 412, 196, 32, 52, '#5a9367', '#2c4a5e');
  jar(ctx, 454, 196, 32, 52, m('pickle-jar') ? '#e4572e' : '#8fae4e', '#2c4a5e');
  bottle(ctx, 500, 188, 30, 60, '#2a7f62');
  // ice beds with fish
  iceBed(ctx, 84, 322, 196, 54, 13);
  fish(ctx, 140, 340, 0.95, '#7fb3c8', m('flipped-fish'));
  fish(ctx, 216, 356, 0.85, '#5d8fa8');
  fish(ctx, 150, 362, 0.7, '#9fc6d8');
  lemonHalf(ctx, 252, 336);
  if (!m('lost-lemon')) lemonHalf(ctx, 230, 330, 9);
  iceBed(ctx, 322, 322, 196, 54, 17);
  fish(ctx, 382, 340, 0.95, m('salmon-fish') ? '#f2a49b' : '#7fb3c8');
  fish(ctx, 458, 356, 0.85, '#6d9db5');
  crab(ctx, 470, 334, 0.82, '#e4572e', m('crab-claw') ? 1 : 2);
  lemonHalf(ctx, 348, 360, 10);
  priceTag(ctx, 420, 296, m('cod-price') ? '9' : '4', '#e8f6f8');
  // front row
  chalkboard(ctx, 16, 390, 96, 106, 'CATCH', ['cod 4', m('chalk-crab') ? 'crab 9' : 'crab 6']);
  wheelbarrow(ctx, 196, 478, 1.02, m('barrow-heap') ? '#f6c945' : '#7fb3c8', 19);
  crate(ctx, 308, 444, 128, 52, '#7d9db5', '#55707f');
  cat(ctx, 372, 446, 0.95, { fur: '#8d99ae', stripes: '#5d6b82', eyesOpen: !m('sleepy-cat') });
  barrel(ctx, 456, 412, 58, 84, '#6d8fa8', m('barrel-bands') ? 2 : 3);
  sack(ctx, 524, 430, 56, 66, '#b8c9c2', m('sack-tie') ? '#e4572e' : '#177e89');
  bunting(ctx, 26, 22, 574, 22, ['#177e89', '#f4fbfb', '#f6c945', '#e4572e'], 9, m('odd-flag') ? 2 : -1, '#8e44ad');
}

const FISH_DIFFS = [
  { id: 'coral-stripe', x: 388, y: 132, r: 42, label: 'a coral stripe snuck into the awning' },
  { id: 'lost-gull', x: 262, y: 40, r: 36, label: 'a gull slipped away over the harbour' },
  { id: 'odd-flag', x: 180, y: 56, r: 38, label: 'one bunting flag turned purple' },
  { id: 'sign-word', x: 300, y: 207, r: 46, label: 'the FISH sign got excited' },
  { id: 'short-braid', x: 104, y: 248, r: 36, label: 'the garlic braid lost a bulb' },
  { id: 'pickle-jar', x: 470, y: 222, r: 38, label: 'the pickles turned into peppers' },
  { id: 'flipped-fish', x: 140, y: 340, r: 44, label: 'a fish turned tail-first' },
  { id: 'lost-lemon', x: 230, y: 330, r: 34, label: 'a lemon half rolled away' },
  { id: 'salmon-fish', x: 382, y: 340, r: 44, label: 'the cod blushed salmon-pink' },
  { id: 'crab-claw', x: 496, y: 312, r: 38, label: 'the crab hid a claw' },
  { id: 'cod-price', x: 420, y: 308, r: 36, label: 'cod prices jumped to 9' },
  { id: 'chalk-crab', x: 64, y: 472, r: 40, label: 'the chalkboard repriced the crab' },
  { id: 'barrow-heap', x: 192, y: 440, r: 42, label: 'the barrow heap turned to lemons' },
  { id: 'sleepy-cat', x: 372, y: 388, r: 38, label: 'the harbour cat fell asleep' },
  { id: 'barrel-bands', x: 485, y: 454, r: 40, label: 'the barrel lost an iron band' },
  { id: 'sack-tie', x: 552, y: 444, r: 36, label: 'the sack tie changed colour' },
];

// ---- Scene 3: The Flower Arcade --------------------------------------------

function paintFlowerStall(ctx, mut) {
  const m = (id) => mut.has(id);
  sky(ctx, [[0, '#fdeef4'], [0.6, '#f9dce8'], [1, '#f3c6d8']]);
  arcade(ctx, 356, '#e8c8b8', '#c49a82', 'rgba(255,236,200,0.85)');
  cobbles(ctx, 452, '#d9a8a0', '#a87870', 33);
  stallFrame(ctx, '#8a6d8f', '#654e6b');
  awning(ctx, 50, 96, 500, 66, '#c77dff', '#fff5fa', m('mint-stripe') ? 5 : -1, '#2ec4b6');
  hangingSign(ctx, 216, 184, 168, 46, m('sign-word') ? 'BLOOM' : 'BLOOMS', '#5e3a6e', 0);
  // hanging plant, left; honey shelf, right
  if (!m('lost-plant')) {
    ctx.strokeStyle = 'rgba(46,29,64,0.7)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(104, 168); ctx.lineTo(104, 196); ctx.stroke();
    herbPot(ctx, 104, 232, 0.95, '#c1666b', '#5a9367', 7, 51);
  }
  shelf(ctx, 404, 248, 142);
  jar(ctx, 412, 196, 32, 52, '#f2b33d', m('honey-lid') ? '#2a9d8f' : '#c9184a');
  jar(ctx, 454, 196, 32, 52, '#e8930c', '#c9184a');
  bottle(ctx, 502, 188, 28, 60, '#c77dff', '#fff5fa');
  // counter: three flower buckets + herb pots
  flowerBucket(ctx, 92, 306, 92, 68, m('violet-blooms') ? ['#7b2d8b', '#9d4edd', '#5e1f6e'] : ['#ef476f', '#ff8fab', '#e5638c'], 53);
  flowerBucket(ctx, 206, 306, 92, 68, ['#f6c945', '#ffb703', '#f4842c'], 59);
  flowerBucket(ctx, 320, 306, 92, 68, ['#ffffff', '#ffe5ec', '#ffc2d4'], 61, m('bucket-color') ? '#c1666b' : '#5d7a8c');
  herbPot(ctx, 458, 356, 1.05, m('pot-color') ? '#2a9d8f' : '#c1666b', '#5a9367', 7, 67);
  herbPot(ctx, 522, 356, 0.9, '#e07a2f', '#6aa84f', 6, 71);
  if (!m('lost-bee')) bee(ctx, 262, 216, 1);
  priceTag(ctx, 252, 262, m('bloom-price') ? '7' : '3', '#fff5fa');
  // front row: sunflowers, watering can, cat, chalkboard
  chalkboard(ctx, 16, 390, 96, 106, 'FRESH', [m('chalk-line') ? 'roses 6' : 'roses 5', 'herbs 2']);
  ctx.strokeStyle = '#4a7c59';
  ctx.lineWidth = 5;
  for (const [sx, sy] of [[150, 372], [186, 348], [222, 376]]) {
    ctx.beginPath();
    ctx.moveTo(186, 452);
    ctx.quadraticCurveTo(sx, 420, sx, sy + 14);
    ctx.stroke();
  }
  sunflower(ctx, 150, 372, 17);
  sunflower(ctx, 186, 346, 20, m('sunflower-petals') ? 8 : 12);
  sunflower(ctx, 222, 376, 16);
  crate(ctx, 140, 446, 96, 50, '#a8836b', '#7d5f4a');
  wateringCan(ctx, 316, 478, 1.05, m('can-color') ? '#e4572e' : '#2a9d8f');
  crate(ctx, 392, 444, 130, 52);
  cat(ctx, 448, 446, 0.95, { fur: '#f1e3c6', stripes: '#cbb593', bow: !m('lost-bow') });
  barrel(ctx, 532, 412, 56, 84, '#a8836b', m('barrel-bands') ? 2 : 3);
  bunting(ctx, 26, 22, 574, 22, ['#ef476f', '#f6c945', '#7be0a3', '#c77dff', '#8ecae6'], 11, m('odd-flag') ? 8 : -1, '#123f7b');
}

const FLOWER_DIFFS = [
  { id: 'mint-stripe', x: 298, y: 132, r: 42, label: 'a mint stripe slipped into the awning' },
  { id: 'odd-flag', x: 470, y: 54, r: 38, label: 'one bunting flag turned navy' },
  { id: 'sign-word', x: 300, y: 207, r: 48, label: 'the BLOOMS sign lost its S' },
  { id: 'lost-plant', x: 104, y: 216, r: 42, label: 'the hanging herb pot vanished' },
  { id: 'honey-lid', x: 428, y: 202, r: 36, label: 'a honey lid turned teal' },
  { id: 'violet-blooms', x: 138, y: 258, r: 46, label: 'the pink roses turned violet' },
  { id: 'lost-bee', x: 262, y: 216, r: 34, label: 'the bee buzzed off' },
  { id: 'bloom-price', x: 252, y: 274, r: 36, label: 'bouquets quietly cost 7 now' },
  { id: 'bucket-color', x: 366, y: 340, r: 42, label: 'a flower bucket turned rose-red' },
  { id: 'pot-color', x: 458, y: 356, r: 40, label: 'an herb pot changed colour' },
  { id: 'chalk-line', x: 64, y: 452, r: 40, label: 'the chalkboard repriced the roses' },
  { id: 'sunflower-petals', x: 186, y: 346, r: 42, label: 'the tall sunflower lost petals' },
  { id: 'can-color', x: 316, y: 446, r: 42, label: 'the watering can turned rusty red' },
  { id: 'lost-bow', x: 462, y: 374, r: 36, label: 'the cat lost her bow' },
  { id: 'barrel-bands', x: 560, y: 454, r: 40, label: 'the barrel lost an iron band' },
];

// ---- Scene 4: Festival Night ------------------------------------------------

function paintFestivalStall(ctx, mut) {
  const m = (id) => mut.has(id);
  sky(ctx, [[0, '#1d1b4b'], [0.5, '#2d2a6e'], [0.8, '#43357e'], [1, '#5b4390']]);
  stars(ctx, 80, 97);
  if (m('shooting-star')) {
    ctx.strokeStyle = 'rgba(255,251,232,0.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(150, 52);
    ctx.lineTo(206, 86);
    ctx.stroke();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(210, 88, 4, 0, 6.2832);
    ctx.fill();
  }
  moon(ctx, 516, 72, 27, m('crescent-moon'));
  cloud(ctx, 140, 84, 0.8, 'rgba(70,60,130,0.85)');
  rooftops(ctx, 336, {
    bodies: ['#3a3266', '#332c5c', '#423a72', '#2e2854'],
    roofs: ['#241f4a', '#1f1a40', '#2a2456'],
    windowLit: '#ffd166', windowDark: 'rgba(24,20,54,0.9)',
  }, 101, true);
  cobbles(ctx, 452, '#4a3f78', '#2e2854', 103);
  stallFrame(ctx, '#6b4a7a', '#4a3157');
  awning(ctx, 50, 96, 500, 66, '#7b2d8b', '#ffd166', m('teal-stripe') ? 2 : -1, '#2ec4b6');
  hangingSign(ctx, 214, 184, 172, 46, 'FESTIVAL', '#3a2450', m('sign-arrow') ? -1 : 1);
  braid(ctx, 104, 178, m('short-braid') ? 4 : 5, '#e8d8b0');
  shelf(ctx, 404, 248, 142);
  bottle(ctx, 412, 188, 30, 60, '#7a1f3d', m('bottle-label') ? '#8ecae6' : '#fff8e7');
  bottle(ctx, 452, 188, 30, 60, '#1f5c46');
  jar(ctx, 494, 196, 32, 52, '#c9184a', m('jar-lid') ? '#ffd166' : '#3a2450');
  // counter: bread, cheese, candles, pumpkins
  breadLoaf(ctx, 92, 322, 104, 50, '#d9a05b', m('bread-slashes') ? 2 : 3);
  breadLoaf(ctx, 104, 292, 80, 42, '#c98a4b', 3);
  cheeseWheel(ctx, 268, 344, 40, '#e9b44c', m('cheese-wedge'));
  cheeseWheel(ctx, 330, 356, 28, '#e0a83e');
  candleJar(ctx, 408, 372, true);
  candleJar(ctx, 452, 372, !m('dark-candle'));
  pumpkin(ctx, 520, 344, 30, '#e07a2f', m('pumpkin-face'));
  priceTag(ctx, 268, 288, m('cheese-price') ? '8' : '6', '#fff3c4');
  // front row
  chalkboard(ctx, 16, 390, 96, 106, 'TONIGHT', ['pies 5', m('chalk-cider') ? 'cider 7' : 'cider 3']);
  pumpkin(ctx, 152, 462, 34, '#d96f26');
  pumpkin(ctx, 212, 470, 26, '#e8913a', m('small-pumpkin-face'));
  crate(ctx, 262, 446, 132, 50, '#7a5a8c', '#573f66');
  fruitPile(ctx, 328, 448, 104, ['#d62828', '#f4842c', '#f6c945'], 107, 12, 2);
  crate(ctx, 398, 444, 130, 52, '#7a5a8c', '#573f66');
  cat(ctx, 452, 446, 0.95, { fur: '#3a3a4a', stripes: '#23232f', tailUp: !m('cat-tail'), eyesOpen: true });
  barrel(ctx, 534, 412, 56, 84, '#6b4a7a', m('barrel-bands') ? 2 : 3);
  stringLights(ctx, 18, 16, 300, 30, 9, m('dark-bulb') ? 4 : -1);
  stringLights(ctx, 300, 30, 582, 16, 9, m('dark-bulb-2') ? 6 : -1);
  bunting(ctx, 60, 58, 540, 58, ['#ef476f', '#ffd166', '#2ec4b6', '#c77dff'], 11, m('odd-flag') ? 5 : -1, '#f4fbfb');
}

const FESTIVAL_DIFFS = [
  { id: 'crescent-moon', x: 516, y: 72, r: 42, label: 'the moon slipped into a crescent' },
  { id: 'shooting-star', x: 180, y: 70, r: 42, label: 'a shooting star streaked by' },
  { id: 'dark-bulb', x: 160, y: 62, r: 36, label: 'a festoon bulb went dark' },
  { id: 'dark-bulb-2', x: 505, y: 56, r: 36, label: 'a festoon bulb went dark' },
  { id: 'odd-flag', x: 300, y: 102, r: 38, label: 'one bunting flag turned white' },
  { id: 'teal-stripe', x: 163, y: 132, r: 42, label: 'a teal stripe crept into the awning' },
  { id: 'sign-arrow', x: 340, y: 207, r: 44, label: 'the FESTIVAL sign points the wrong way' },
  { id: 'short-braid', x: 104, y: 248, r: 36, label: 'the garlic braid lost a bulb' },
  { id: 'bottle-label', x: 427, y: 224, r: 38, label: 'a bottle label turned blue' },
  { id: 'jar-lid', x: 510, y: 202, r: 36, label: 'a jar lid turned gold' },
  { id: 'bread-slashes', x: 144, y: 336, r: 42, label: 'the loaf lost a slash' },
  { id: 'cheese-wedge', x: 298, y: 344, r: 42, label: 'someone cut a wedge from the cheese' },
  { id: 'cheese-price', x: 268, y: 300, r: 36, label: 'cheese quietly costs 8 now' },
  { id: 'dark-candle', x: 452, y: 350, r: 38, label: 'a candle blew out' },
  { id: 'pumpkin-face', x: 520, y: 344, r: 42, label: 'the pumpkin grew a face' },
  { id: 'chalk-cider', x: 64, y: 472, r: 40, label: 'the chalkboard repriced the cider' },
  { id: 'small-pumpkin-face', x: 212, y: 470, r: 38, label: 'the small pumpkin grew a face' },
  { id: 'cat-tail', x: 488, y: 410, r: 38, label: 'the night cat dropped her tail' },
  { id: 'barrel-bands', x: 562, y: 454, r: 40, label: 'the barrel lost an iron band' },
];

// ---- The market -------------------------------------------------------------

export const SCENES = [
  {
    id: 'fruit', name: 'First Light Fruit Stall', keeper: 'Mabel the orchard keeper',
    blurb: 'Dawn over the square. Mabel swears her twin stall was not there at cockcrow.',
    find: 5, seconds: 150, paint: paintFruitStall, diffs: FRUIT_DIFFS, accent: '#e4572e',
  },
  {
    id: 'fish', name: 'The Harbour Fish Counter', keeper: 'Old Tam, fishmonger',
    blurb: 'Gulls, masts and crushed ice. One of these counters is enchanted — which?',
    find: 7, seconds: 180, paint: paintFishStall, diffs: FISH_DIFFS, accent: '#177e89',
  },
  {
    id: 'flowers', name: 'The Flower Arcade', keeper: 'Wren the florist',
    blurb: 'Roses, honey and one very busy bee under the old stone arches.',
    find: 9, seconds: 210, paint: paintFlowerStall, diffs: FLOWER_DIFFS, accent: '#c77dff',
  },
  {
    id: 'festival', name: 'Festival Night', keeper: 'The whole of Bramblewick',
    blurb: 'Festoon lights, candle jars and a moon that will not sit still. The final hunt.',
    find: 11, seconds: 240, paint: paintFestivalStall, diffs: FESTIVAL_DIFFS, accent: '#ffd166',
  },
];

export { PANEL_W, PANEL_H };
