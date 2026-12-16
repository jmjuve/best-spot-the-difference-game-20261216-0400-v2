// main.js — Bramblewick Market, a spot-the-difference stroll. Boots the
// game, runs the frame loop, and draws every screen: the market menu with
// its four stall cards, the twin-stall hunt with its counter, clock, streak
// and magnifier lens, and the win / bell-tolls / pause overlays.
// Scenes paint themselves (scenes.js); rules live in game.js.

import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import { Round, Progress, DIFFICULTIES } from './game.js';
import { Effects } from './effects.js';
import { MarketAudio } from './audio.js';
import { Input, VIEW_W, VIEW_H } from './input.js';
import { mulberry32 } from './rng.js';
import { shotPlan } from './shots.js';

const PANEL_Y = 104;
const PANEL_LX = 24;
const PANEL_RX = 656;
const INK = '#2e1d40';
const CREAM = '#fff8e7';
const GOLD = '#ffd166';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const audio = new MarketAudio();
const effects = new Effects();
const progress = new Progress();
const fxRng = mulberry32(20261216);

const app = {
  screen: 'menu', // 'menu' | 'play'
  difficultyIndex: 1,
  selectedScene: 0,
  sceneIndex: 0,
  round: null,
  paused: false,
  muted: false,
  message: '',
  messageUntil: 0,
  buttons: [],
  markerBorn: new Map(),
  popups: [], // {x,y,side,text,born}
  overlayAt: 0, // when win/timeup overlay may appear
  lastTickSecond: -1,
  time: 0,
  shot: shotPlan(),
};

// ---- offscreen stall paintings (2× for crispness + lens zoom) -------------

function paintPanel(scene, mutations) {
  const c = document.createElement('canvas');
  c.width = PANEL_W * 2;
  c.height = PANEL_H * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  scene.paint(g, mutations);
  return c;
}

const menuPreviews = SCENES.map((s) => paintPanel(s, new Set()));
let leftPanel = null;
let rightPanel = null;

// ---- round lifecycle --------------------------------------------------------

function startRound(sceneIndex, seed = (Date.now() % 2147483647) | 0) {
  app.sceneIndex = sceneIndex;
  app.selectedScene = sceneIndex;
  const scene = SCENES[sceneIndex];
  app.round = new Round(scene, DIFFICULTIES[app.difficultyIndex], seed);
  leftPanel = paintPanel(scene, new Set());
  rightPanel = paintPanel(scene, app.round.mutations);
  app.screen = 'play';
  app.paused = false;
  app.markerBorn.clear();
  app.popups = [];
  app.overlayAt = Infinity;
  app.lastTickSecond = -1;
  input.lens.active = false;
  say(`Find ${scene.find} differences — click either stall!`);
  setStatus(`${scene.name}. Find ${scene.find} differences. ${app.round.remaining} remain.`);
  audio.wake();
  audio.startPad();
}

function toMenu() {
  app.screen = 'menu';
  app.paused = false;
  audio.stopPad();
  setStatus('Bramblewick Market menu. Choose a stall.');
}

function say(text, seconds = 3.2) {
  app.message = text;
  app.messageUntil = app.time + seconds;
}

function setStatus(text) {
  statusEl.textContent = text;
}

// ---- guessing ---------------------------------------------------------------

function panelAt(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PANEL_H) return null;
  if (x >= PANEL_LX && x <= PANEL_LX + PANEL_W) return { side: 0, px: x - PANEL_LX, py: y - PANEL_Y };
  if (x >= PANEL_RX && x <= PANEL_RX + PANEL_W) return { side: 1, px: x - PANEL_RX, py: y - PANEL_Y };
  return null;
}

function guess(px, py, side) {
  const round = app.round;
  if (!round || app.paused || round.state !== 'playing') return;
  const result = round.guess(px, py);
  if (result.kind === 'found') {
    const d = result.diff;
    app.markerBorn.set(d.id, app.time);
    effects.burst(d.x, d.y, fxRng);
    app.popups.push({ x: d.x, y: d.y - 34, side, text: `+${result.points}`, born: app.time });
    audio.found(result.streak - 1);
    say(result.streak >= 3
      ? `Found: ${d.label}! Streak ×${result.streak} — keep going!`
      : `Found: ${d.label}!`);
    setStatus(`Found: ${d.label}. ${round.remaining} of ${round.planted.length} remain.`);
    if (round.state === 'won') onWin();
  } else if (result.kind === 'already') {
    say('Already marked — that one is found.');
    audio.click();
  } else if (result.kind === 'wrong') {
    effects.wrongRipple(px, py);
    audio.wrong();
    say(`Not there! The bell steals ${result.penalty} seconds.`);
    setStatus(`Wrong guess. ${round.remaining} differences remain.`);
    if (round.state === 'timeup') onTimeUp();
  }
}

function onWin() {
  const round = app.round;
  progress.recordWin(app.sceneIndex, round.scene.id, round.stars(), round.score);
  app.overlayAt = app.time + 1.0;
  effects.confetti(VIEW_W, fxRng, 150);
  audio.fanfare();
  audio.stopPad();
  say('Every difference found — the twin stall melts away!');
  setStatus(`Stall cleared. Score ${round.score}.`);
}

function onTimeUp() {
  app.overlayAt = app.time + 0.8;
  audio.timeUp();
  audio.stopPad();
  say('The market bell tolls…');
  setStatus(`Time up. ${app.round.remaining} differences were still hidden.`);
}

function useHint() {
  const round = app.round;
  if (!round || app.paused || round.state !== 'playing') return;
  const diff = round.useHint(fxRng);
  if (diff) {
    effects.hintRing(diff.x, diff.y);
    audio.hint();
    say('The market sprite circles something… (−50)');
  } else {
    audio.denied();
    say('No hints left — trust your eyes!');
  }
}

// ---- input wiring -----------------------------------------------------------

const input = new Input(canvas, {
  onPoint(x, y) {
    audio.wake();
    for (const b of app.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        audio.click();
        b.action();
        return;
      }
    }
    if (app.screen === 'play' && !app.paused && app.round?.state === 'playing') {
      const hit = panelAt(x, y);
      if (hit) guess(hit.px, hit.py, hit.side);
    }
  },
  onKey(key) {
    audio.wake();
    if (key === 'm') return toggleMute();
    if (app.screen === 'menu') return menuKey(key);
    if (app.paused) {
      if (key === 'p' || key === 'escape' || key === 'enter') app.paused = false;
      if (key === 'r') startRound(app.sceneIndex);
      return;
    }
    const round = app.round;
    if (round && round.state !== 'playing' && app.time >= app.overlayAt) {
      if (key === 'enter' || key === 'n') {
        if (round.state === 'won' && app.sceneIndex < SCENES.length - 1) startRound(app.sceneIndex + 1);
        else if (round.state === 'timeup') startRound(app.sceneIndex);
        else toMenu();
      }
      if (key === 'r') startRound(app.sceneIndex);
      if (key === 'escape') toMenu();
      return;
    }
    if (key === 'h') useHint();
    if (key === 'p' || key === 'escape') app.paused = true;
    if (key === 'r') startRound(app.sceneIndex);
    if ((key === 'enter' || key === ' ') && input.lens.active) {
      guess(input.lens.x, input.lens.y, 1);
    }
  },
});

function menuKey(key) {
  if (key === 'arrowleft' || key === 'a') app.selectedScene = Math.max(0, app.selectedScene - 1);
  if (key === 'arrowright' || key === 'd') app.selectedScene = Math.min(SCENES.length - 1, app.selectedScene + 1);
  if (key === 'arrowup' || key === 'w') app.difficultyIndex = Math.max(0, app.difficultyIndex - 1);
  if (key === 'arrowdown' || key === 's') app.difficultyIndex = Math.min(DIFFICULTIES.length - 1, app.difficultyIndex + 1);
  if (key >= '1' && key <= '4') {
    const i = Number(key) - 1;
    if (i < progress.unlocked) startRound(i);
  }
  if ((key === 'enter' || key === ' ') && app.selectedScene < progress.unlocked) {
    startRound(app.selectedScene);
  }
}

function toggleMute() {
  app.muted = !app.muted;
  audio.wake();
  audio.setMuted(app.muted);
  say(app.muted ? 'Sound off.' : 'Sound on.');
}

// ---- drawing helpers --------------------------------------------------------

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function rrPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, color = CREAM, weight = 700, align = 'center', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, action, { fill = '#4a3157', color = CREAM, size = 17, stroke = 'rgba(255,248,231,0.35)' } = {}) {
  const hover = input.pointer.inside
    && input.pointer.x >= x && input.pointer.x <= x + w
    && input.pointer.y >= y && input.pointer.y <= y + h;
  ctx.fillStyle = hover ? '#6b4a7a' : fill;
  rrPath(x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size, color);
  app.buttons.push({ x, y, w, h, action });
  return hover;
}

function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2b1b45');
  g.addColorStop(0.55, '#241631');
  g.addColorStop(1, '#1a1028');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // faint paper dots
  ctx.fillStyle = 'rgba(255,248,231,0.05)';
  for (let x = 18; x < VIEW_W; x += 36) {
    for (let y = 16; y < VIEW_H; y += 36) {
      ctx.beginPath();
      ctx.arc(x + ((y / 36) % 2) * 18, y, 2.2, 0, 6.2832);
      ctx.fill();
    }
  }
}

function starShape(x, y, r, filled, pop = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.46 : r;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? GOLD : 'rgba(255,248,231,0.18)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#c98a1b' : 'rgba(255,248,231,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ---- menu screen ------------------------------------------------------------

function drawMenu() {
  backdrop();
  text('BRAMBLEWICK MARKET', VIEW_W / 2, 58, 54, GOLD, 700);
  text('A spot-the-difference stroll through four enchanted stalls', VIEW_W / 2, 102, 21, '#e8dcc8', 400, 'center', 'Georgia, serif');
  text('Each stall has an enchanted twin with sneaky changes. Find them all before the market bell tolls!',
    VIEW_W / 2, 132, 17, 'rgba(255,248,231,0.75)', 400);

  const cardW = 292;
  const cardH = 318;
  const gap = 18;
  const startX = (VIEW_W - (cardW * 4 + gap * 3)) / 2;
  const cardY = 156;
  SCENES.forEach((scene, i) => {
    const x = startX + i * (cardW + gap);
    const locked = i >= progress.unlocked;
    const selected = i === app.selectedScene;
    ctx.fillStyle = selected ? '#3d2857' : '#31204a';
    rrPath(x, cardY, cardW, cardH, 18);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(255,248,231,0.22)';
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.stroke();
    // preview
    ctx.save();
    rrPath(x + 12, cardY + 12, cardW - 24, 196, 12);
    ctx.clip();
    // crop (never squash) the 2× panel painting to the card's aspect
    const srcH = (PANEL_W * 2) / ((cardW - 24) / 196);
    ctx.drawImage(menuPreviews[i], 0, (PANEL_H * 2 - srcH) / 2, PANEL_W * 2, srcH,
      x + 12, cardY + 12, cardW - 24, 196);
    if (locked) {
      ctx.fillStyle = 'rgba(26,16,40,0.72)';
      ctx.fillRect(x + 12, cardY + 12, cardW - 24, 196);
    }
    ctx.restore();
    if (locked) {
      // drawn padlock (no emoji font assumptions)
      const lx = x + cardW / 2;
      const ly = cardY + 92;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(lx, ly - 14, 17, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = GOLD;
      rrPath(lx - 26, ly - 14, 52, 42, 8);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(lx, ly + 4, 6, 0, 6.2832);
      ctx.fill();
      ctx.fillRect(lx - 2.6, ly + 4, 5.2, 13);
      text('Clear the stall before', x + cardW / 2, cardY + 140, 16, 'rgba(255,248,231,0.85)', 400);
      text('to unlock this one', x + cardW / 2, cardY + 162, 16, 'rgba(255,248,231,0.85)', 400);
    }
    text(`${i + 1}. ${scene.name}`, x + cardW / 2, cardY + 232, 19, CREAM);
    text(scene.keeper, x + cardW / 2, cardY + 256, 14.5, 'rgba(255,248,231,0.65)', 400);
    text(`Find ${scene.find}  •  ${Math.floor(scene.seconds / 60)}:${String(scene.seconds % 60).padStart(2, '0')}`,
      x + cardW / 2, cardY + 280, 15, scene.accent === '#ffd166' ? GOLD : '#bfe8c8');
    const earned = progress.stars[scene.id] || 0;
    for (let s = 0; s < 3; s++) starShape(x + cardW / 2 - 34 + s * 34, cardY + 302, 12, s < earned);
    if (!locked) {
      app.buttons.push({
        x, y: cardY, w: cardW, h: cardH,
        action: () => { app.selectedScene = i; startRound(i); },
      });
    }
  });

  // difficulty pills
  const diffY = 500;
  text('Difficulty', VIEW_W / 2, diffY, 16, 'rgba(255,248,231,0.7)', 700);
  DIFFICULTIES.forEach((d, i) => {
    const w = 190;
    const x = VIEW_W / 2 - (w * 3 + 24) / 2 + i * (w + 12);
    const active = i === app.difficultyIndex;
    button(x, diffY + 18, w, 44, d.name, () => { app.difficultyIndex = i; }, {
      fill: active ? '#7b2d8b' : '#31204a',
      stroke: active ? GOLD : 'rgba(255,248,231,0.25)',
      size: 19,
    });
  });
  text(DIFFICULTIES[app.difficultyIndex].blurb, VIEW_W / 2, diffY + 86, 16, 'rgba(255,248,231,0.75)', 400);

  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  text(`★ ${totalStars} / 12 stars earned`, 120, 46, 18, GOLD, 700, 'left');
  button(VIEW_W - 176, 26, 140, 42, app.muted ? 'Sound: off' : 'Sound: on', toggleMute, { size: 16 });

  text('Click a stall to begin  •  ← → choose stall  •  ↑ ↓ difficulty  •  Enter to play  •  M sound',
    VIEW_W / 2, 668, 16, 'rgba(255,248,231,0.65)', 400);
  text('In a stall: click either twin, or glide the lens with arrow keys / WASD and press Enter.  H = hint,  P = pause,  R = restart.',
    VIEW_W / 2, 694, 15, 'rgba(255,248,231,0.5)', 400);
}

// ---- play screen ------------------------------------------------------------

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawPanel(panelCanvas, x, label, accent) {
  // frame + shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rrPath(x - 5, PANEL_Y - 3, PANEL_W + 10, PANEL_H + 12, 16);
  ctx.fill();
  ctx.save();
  rrPath(x, PANEL_Y, PANEL_W, PANEL_H, 12);
  ctx.clip();
  ctx.drawImage(panelCanvas, x, PANEL_Y, PANEL_W, PANEL_H);
  ctx.restore();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  rrPath(x, PANEL_Y, PANEL_W, PANEL_H, 12);
  ctx.stroke();
  // ribbon label
  ctx.font = '700 14px Georgia, serif';
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = 'rgba(26,16,40,0.82)';
  rrPath(x + 12, PANEL_Y + 10, w, 28, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  text(label, x + 12 + w / 2, PANEL_Y + 25, 14, CREAM);
}

function drawMarkers(panelX) {
  const round = app.round;
  for (const d of round.planted) {
    if (!round.found.has(d.id)) continue;
    const born = app.markerBorn.get(d.id) ?? -10;
    const age = app.time - born;
    const pop = age < 0.35 ? 0.4 + 0.6 * (1 - Math.pow(1 - age / 0.35, 3)) + Math.sin(age / 0.35 * Math.PI) * 0.18 : 1;
    const x = panelX + d.x;
    const y = PANEL_Y + d.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pop, pop);
    ctx.strokeStyle = 'rgba(26,16,40,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = '#7be0a3';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 21.5, 0, 6.2832); ctx.stroke();
    ctx.restore();
    starShape(x + 20, y - 22, 10, true, pop);
  }
  // reveal unfound after the bell
  if (round.state === 'timeup') {
    for (const d of round.planted) {
      if (round.found.has(d.id)) continue;
      const pulse = 27 + Math.sin(app.time * 5) * 4;
      ctx.strokeStyle = '#ef476f';
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -app.time * 40;
      ctx.beginPath();
      ctx.arc(panelX + d.x, PANEL_Y + d.y, pulse, 0, 6.2832);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawLens(panelX, panelCanvas) {
  const { x: lx, y: ly } = input.lens;
  const cx = panelX + lx;
  const cy = PANEL_Y + ly;
  const R = 66;
  const zoom = 1.9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 6.2832);
  ctx.clip();
  // magnified slice of the 2× panel painting
  const srcR = (R / zoom) * 2;
  ctx.drawImage(panelCanvas, lx * 2 - srcR, ly * 2 - srcR, srcR * 2, srcR * 2, cx - R, cy - R, R * 2, R * 2);
  ctx.fillStyle = 'rgba(255,248,231,0.08)';
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R + 3, 0, 6.2832); ctx.stroke();
  // crosshair
  ctx.strokeStyle = 'rgba(239,71,111,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy); ctx.lineTo(cx - 5, cy);
  ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 15, cy);
  ctx.moveTo(cx, cy - 15); ctx.lineTo(cx, cy - 5);
  ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + 15);
  ctx.stroke();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, 6.2832); ctx.fill();
  // handle
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + R * 0.72, cy + R * 0.72);
  ctx.lineTo(cx + R * 1.18, cy + R * 1.18);
  ctx.stroke();
}

function drawHoverMirror() {
  if (!input.pointer.inside || input.lens.active) return;
  const hit = panelAt(input.pointer.x, input.pointer.y);
  if (!hit) return;
  for (const panelX of [PANEL_LX, PANEL_RX]) {
    ctx.strokeStyle = panelX === (hit.side ? PANEL_RX : PANEL_LX)
      ? 'rgba(255,209,102,0.95)' : 'rgba(255,248,231,0.55)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(panelX + hit.px, PANEL_Y + hit.py, 17, 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    ctx.beginPath();
    ctx.arc(panelX + hit.px, PANEL_Y + hit.py, 2.4, 0, 6.2832);
    ctx.fill();
  }
}

function drawPlay() {
  const round = app.round;
  const scene = round.scene;
  backdrop();

  // timer bar across the very top
  const frac = Math.max(0, round.secondsLeft / round.totalSeconds);
  const urgent = round.secondsLeft <= 15 && round.state === 'playing';
  ctx.fillStyle = 'rgba(255,248,231,0.14)';
  ctx.fillRect(0, 0, VIEW_W, 10);
  ctx.fillStyle = urgent ? (Math.sin(app.time * 8) > 0 ? '#ef476f' : '#c9184a') : '#7be0a3';
  ctx.fillRect(0, 0, VIEW_W * frac, 10);

  // header: scene name | counter pill | clock + score
  text(`Stall ${app.sceneIndex + 1} of 4`, 28, 34, 15, 'rgba(255,248,231,0.65)', 700, 'left');
  text(scene.name, 28, 64, 27, CREAM, 700, 'left');
  const pillW = 340;
  const pillX = VIEW_W / 2 - pillW / 2;
  ctx.fillStyle = '#3d2857';
  rrPath(pillX, 22, pillW, 64, 32);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  text(`FOUND ${round.foundCount} / ${round.planted.length}`, VIEW_W / 2, 45, 30, GOLD);
  text(round.remaining === 0 ? 'ALL FOUND!' : `${round.remaining} TO GO`, VIEW_W / 2, 72, 16, '#bfe8c8');
  // found pips
  round.planted.forEach((d, i) => {
    const px = VIEW_W / 2 + (i - (round.planted.length - 1) / 2) * 22;
    ctx.fillStyle = round.found.has(d.id) ? '#7be0a3' : 'rgba(255,248,231,0.25)';
    ctx.beginPath();
    ctx.arc(px, 96, 5.5, 0, 6.2832);
    ctx.fill();
  });

  text(formatClock(round.secondsLeft), VIEW_W - 28, 44, 36, urgent ? '#ef476f' : CREAM, 700, 'right');
  text(`SCORE ${round.score.toLocaleString('en-US')}`, VIEW_W - 28, 76, 18, GOLD, 700, 'right');
  if (round.streak >= 2 && round.state === 'playing') {
    const bounce = 1 + Math.sin(app.time * 6) * 0.06;
    ctx.save();
    ctx.translate(VIEW_W - 150, 76);
    ctx.scale(bounce, bounce);
    text(`STREAK ×${round.streak}`, 0, 0, 18, '#ff9fb2', 700, 'right');
    ctx.restore();
  }

  drawPanel(leftPanel, PANEL_LX, 'THE TRUE STALL', '#7be0a3');
  drawPanel(rightPanel, PANEL_RX, 'THE ENCHANTED TWIN', '#c77dff');
  drawMarkers(PANEL_LX);
  drawMarkers(PANEL_RX);

  // panel-space effects (bursts, ripples, hint rings) on both twins
  for (const panelX of [PANEL_LX, PANEL_RX]) {
    ctx.save();
    ctx.translate(panelX, PANEL_Y);
    ctx.beginPath();
    ctx.rect(0, 0, PANEL_W, PANEL_H);
    ctx.clip();
    effects.draw(ctx, (item) => item.shape !== 'petal');
    ctx.restore();
  }
  // score popups on the clicked side
  app.popups = app.popups.filter((p) => app.time - p.born < 1.15);
  for (const p of app.popups) {
    const age = app.time - p.born;
    const panelX = p.side ? PANEL_RX : PANEL_LX;
    ctx.globalAlpha = 1 - age / 1.15;
    text(p.text, panelX + p.x, PANEL_Y + p.y - age * 44, 27, GOLD);
    ctx.globalAlpha = 1;
  }

  if (round.state === 'playing' && !app.paused) {
    if (input.lens.active) {
      drawLens(PANEL_LX, leftPanel);
      drawLens(PANEL_RX, rightPanel);
    } else {
      drawHoverMirror();
    }
  }

  // centre medallion between the twins
  ctx.fillStyle = '#3d2857';
  ctx.beginPath();
  ctx.arc(640, PANEL_Y + PANEL_H / 2, 25, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(635, PANEL_Y + PANEL_H / 2 - 5, 10, 0, 6.2832); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(642, PANEL_Y + PANEL_H / 2 + 3);
  ctx.lineTo(651, PANEL_Y + PANEL_H / 2 + 13);
  ctx.stroke();

  // bottom strip: hint | message | controls
  const by = 626;
  button(28, by, 216, 48, `Hint (H)  •  ${round.hintsLeft} left`, useHint, {
    fill: round.hintsLeft > 0 ? '#2c4a5e' : '#3a3049', size: 18,
  });
  if (app.time < app.messageUntil && app.message) {
    // shrink to fit between the hint and pause buttons
    let size = 20;
    ctx.font = `700 ${size}px Georgia, serif`;
    while (ctx.measureText(app.message).width > 584 && size > 13) {
      size -= 1;
      ctx.font = `700 ${size}px Georgia, serif`;
    }
    text(app.message, 552, by + 24, size, CREAM, 700);
  } else {
    text('Click either stall where it differs from its twin.', 552, by + 24, 18, 'rgba(255,248,231,0.7)', 400);
  }
  button(856, by, 104, 48, 'Pause', () => { app.paused = true; }, { size: 17 });
  button(970, by, 118, 48, 'Restart', () => startRound(app.sceneIndex), { size: 17 });
  button(1098, by, 104, 48, 'Menu', toMenu, { size: 17 });
  button(1212, by, 48, 48, app.muted ? '✕♪' : '♪', toggleMute, { size: 19 });
  text('Arrows / WASD glide the lens  •  Enter marks  •  Shift = fine move  •  Wrong guesses cost time',
    VIEW_W / 2, 698, 15, 'rgba(255,248,231,0.5)', 400);

  // screen-space confetti
  effects.draw(ctx, (item) => item.shape === 'petal');

  if (app.paused) drawPauseOverlay();
  if (round.state !== 'playing' && app.time >= app.overlayAt) {
    if (round.state === 'won') drawWinOverlay();
    else drawTimeUpOverlay();
  }
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(16,9,28,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  ctx.fillStyle = '#31204a';
  rrPath(x, y, w, h, 24);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  return { x, y, w, h };
}

function drawPauseOverlay() {
  const { x, y, w } = overlayCard(480, 330);
  text('Paused', VIEW_W / 2, y + 62, 42, GOLD);
  text('The market holds its breath…', VIEW_W / 2, y + 108, 18, 'rgba(255,248,231,0.8)', 400);
  button(VIEW_W / 2 - 130, y + 140, 260, 52, 'Resume (P)', () => { app.paused = false; }, { fill: '#7b2d8b', size: 20 });
  button(VIEW_W / 2 - 130, y + 204, 260, 52, 'Restart stall (R)', () => startRound(app.sceneIndex), { size: 19 });
  button(VIEW_W / 2 - 130, y + 268, 260, 44, 'Back to menu', toMenu, { size: 18 });
  void x; void w;
}

function drawWinOverlay() {
  const round = app.round;
  const last = app.sceneIndex === SCENES.length - 1;
  const { y } = overlayCard(560, 452);
  text(last ? 'The Market Is Saved!' : 'Stall Cleared!', VIEW_W / 2, y + 56, 42, GOLD);
  text(last ? 'Every enchanted twin has melted away. Bramblewick thanks you!'
    : `${round.scene.name} is true again — ${round.scene.keeper} is delighted.`,
  VIEW_W / 2, y + 98, 17, 'rgba(255,248,231,0.85)', 400);
  const stars = round.stars();
  for (let s = 0; s < 3; s++) {
    const appearAt = app.overlayAt + 0.25 + s * 0.3;
    const t = Math.max(0, Math.min(1, (app.time - appearAt) / 0.35));
    const pop = t === 0 ? 0.001 : 0.4 + 0.6 * t + Math.sin(t * Math.PI) * 0.35;
    starShape(VIEW_W / 2 - 84 + s * 84, y + 158, s === 1 ? 42 : 34, s < stars, pop);
  }
  const lines = [
    [`Differences found`, `${round.foundCount} / ${round.planted.length}`],
    [`Best streak`, `×${round.bestStreak}`],
    [`Wrong guesses`, `${round.mistakes}`],
    [`Hints used`, `${round.hintsUsed}`],
    [`Time bonus`, `+${round.timeBonus || 0}`],
  ];
  lines.forEach(([label, value], i) => {
    text(label, VIEW_W / 2 - 170, y + 216 + i * 30, 17, 'rgba(255,248,231,0.8)', 400, 'left');
    text(value, VIEW_W / 2 + 170, y + 216 + i * 30, 17, CREAM, 700, 'right');
  });
  text(`SCORE  ${round.score.toLocaleString('en-US')}`, VIEW_W / 2, y + 378, 28, GOLD);
  if (!last) {
    button(VIEW_W / 2 - 264, y + 398, 196, 46, 'Next stall →', () => startRound(app.sceneIndex + 1), { fill: '#7b2d8b', size: 19 });
    button(VIEW_W / 2 - 56, y + 398, 150, 46, 'Replay (R)', () => startRound(app.sceneIndex), { size: 18 });
    button(VIEW_W / 2 + 106, y + 398, 158, 46, 'Menu (Esc)', toMenu, { size: 18 });
  } else {
    button(VIEW_W / 2 - 140, y + 398, 280, 46, 'Back to the market', toMenu, { fill: '#7b2d8b', size: 19 });
  }
}

function drawTimeUpOverlay() {
  const round = app.round;
  const { y } = overlayCard(540, 380);
  text('The Bell Tolls…', VIEW_W / 2, y + 58, 42, '#ff9fb2');
  text(`You found ${round.foundCount} of ${round.planted.length} — the ringed ones stayed hidden.`,
    VIEW_W / 2, y + 104, 18, 'rgba(255,248,231,0.88)', 400);
  const hidden = round.planted.filter((d) => !round.found.has(d.id));
  hidden.slice(0, 4).forEach((d, i) => {
    text(`•  ${d.label}`, VIEW_W / 2, y + 146 + i * 30, 17, 'rgba(255,248,231,0.75)', 400);
  });
  if (hidden.length > 4) {
    text(`…and ${hidden.length - 4} more tricks`, VIEW_W / 2, y + 146 + 4 * 30, 16, 'rgba(255,248,231,0.55)', 400);
  }
  text(`SCORE  ${round.score.toLocaleString('en-US')}`, VIEW_W / 2, y + 292, 25, GOLD);
  button(VIEW_W / 2 - 254, y + 316, 244, 48, 'Try again (R)', () => startRound(app.sceneIndex), { fill: '#7b2d8b', size: 19 });
  button(VIEW_W / 2 + 10, y + 316, 244, 48, 'Back to menu', toMenu, { size: 18 });
}

// ---- frame loop -------------------------------------------------------------

let lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  app.time += dt;
  app.buttons = [];

  if (app.screen === 'play' && app.round && !app.paused && !app.shot) {
    input.updateLens(dt);
    const tolled = app.round.tick(dt);
    if (tolled) onTimeUp();
    const whole = Math.ceil(app.round.secondsLeft);
    if (app.round.state === 'playing' && whole <= 10 && whole !== app.lastTickSecond) {
      app.lastTickSecond = whole;
      audio.tick();
    }
  } else if (app.screen === 'play') {
    input.updateLens(dt);
  }
  if (!app.shot) effects.update(dt); // screenshot staging freezes effects

  // letterbox fit
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const ox = (canvas.width - VIEW_W * scale) / 2;
  const oy = (canvas.height - VIEW_H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#160d24';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const [shakeX, shakeY] = effects.shakeOffset();
  ctx.setTransform(scale, 0, 0, scale, ox + shakeX * scale, oy + shakeY * scale);

  if (app.screen === 'menu') drawMenu();
  else drawPlay();

  canvas.style.cursor = app.buttons.some((b) => input.pointer.inside
    && input.pointer.x >= b.x && input.pointer.x <= b.x + b.w
    && input.pointer.y >= b.y && input.pointer.y <= b.y + b.h) ? 'pointer' : 'crosshair';
}

// ---- screenshot staging (see shots.js) --------------------------------------

function applyShot(plan) {
  if (!plan) return;
  progress.unlocked = 4;
  progress.stars = { fruit: 3, fish: 2, flowers: 3, festival: 0 };
  if (plan.screen === 'menu') {
    app.selectedScene = 3;
    return;
  }
  app.difficultyIndex = 1;
  startRound(plan.scene, plan.seed);
  const round = app.round;
  // pre-find the first N planted differences, as if mid-hunt
  round.planted.slice(0, plan.found).forEach((d, i) => {
    round.found.add(d.id);
    app.markerBorn.set(d.id, -10);
    void i;
  });
  round.score = plan.score;
  round.streak = plan.streak;
  round.bestStreak = Math.max(plan.streak, 3);
  round.secondsLeft = plan.secondsLeft;
  round.hintsLeft = plan.hintsLeft;
  round.mistakes = plan.mistakes;
  if (plan.hint) {
    const target = round.planted[plan.found];
    if (target) effects.hintRing(target.x, target.y);
    effects.time += 1.3; // ring nearly closed on the secret
    effects.rings.forEach((r) => { r.born = effects.time - 1.3; });
  }
  if (plan.lens) {
    input.lens.active = true;
    input.lens.x = plan.lens[0];
    input.lens.y = plan.lens[1];
  }
  if (plan.message) say(plan.message, 999);
  if (plan.won) {
    round.planted.forEach((d) => round.found.add(d.id));
    round.state = 'won';
    round.timeBonus = Math.round(round.secondsLeft) * 5;
    round.hintsUsed = 0;
    app.overlayAt = -10;
    effects.confetti(VIEW_W, mulberry32(7), 130);
    for (let i = 0; i < 40; i++) effects.update(1 / 30);
  }
}

applyShot(app.shot);
requestAnimationFrame(frame);
