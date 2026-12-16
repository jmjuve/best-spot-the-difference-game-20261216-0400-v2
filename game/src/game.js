// game.js — one round of the hunt: which differences were planted, the
// clock, score, streak, hints and mistakes. Pure state, no drawing; main.js
// renders it and input.js feeds it guesses. A guess is panel coordinates,
// so clicking either twin stall counts the same.

import { mulberry32, shuffled } from './rng.js';

export const DIFFICULTIES = [
  { id: 'relaxed', name: 'Relaxed', timeScale: 1.6, hints: 5, penalty: 3, scoreScale: 1, blurb: 'A gentle stroll. More time, more hints.' },
  { id: 'standard', name: 'Standard', timeScale: 1, hints: 3, penalty: 5, scoreScale: 1.25, blurb: 'The market bell waits for no one.' },
  { id: 'expert', name: 'Expert', timeScale: 0.72, hints: 2, penalty: 8, scoreScale: 1.6, blurb: 'Sharp eyes only. The bell is impatient.' },
];

/**
 * Pick `count` differences from a scene pool with a seed, preferring picks
 * that are spread across the picture so finds do not cluster in one corner.
 */
export function pickDifferences(scene, count, seed) {
  const rng = mulberry32(seed);
  const pool = shuffled(scene.diffs, rng);
  const picked = [];
  for (const minDist of [150, 115, 85, 0]) {
    for (const d of pool) {
      if (picked.length >= count) break;
      if (picked.includes(d)) continue;
      if (picked.every((p) => Math.hypot(p.x - d.x, p.y - d.y) >= minDist)) picked.push(d);
    }
    if (picked.length >= count) break;
  }
  return picked;
}

export class Round {
  constructor(scene, difficulty, seed) {
    this.scene = scene;
    this.difficulty = difficulty;
    this.seed = seed;
    this.planted = pickDifferences(scene, scene.find, seed);
    this.mutations = new Set(this.planted.map((d) => d.id));
    this.found = new Set();
    this.totalSeconds = Math.round(scene.seconds * difficulty.timeScale);
    this.secondsLeft = this.totalSeconds;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.mistakes = 0;
    this.hintsLeft = difficulty.hints;
    this.hintsUsed = 0;
    this.elapsed = 0;
    this.state = 'playing'; // 'playing' | 'won' | 'timeup'
    this.lastFindAt = -10;
  }

  get foundCount() { return this.found.size; }
  get remaining() { return this.planted.length - this.found.size; }

  /** Advance the clock; returns true on the tick the bell tolls. */
  tick(dt) {
    if (this.state !== 'playing') return false;
    this.elapsed += dt;
    this.secondsLeft -= dt;
    if (this.secondsLeft <= 0) {
      this.secondsLeft = 0;
      this.state = 'timeup';
      return true;
    }
    return false;
  }

  /**
   * A guess at panel coords (x, y). Returns one of:
   * {kind:'found', diff, points} | {kind:'already'} | {kind:'wrong', penalty}
   */
  guess(x, y) {
    if (this.state !== 'playing') return { kind: 'over' };
    let nearest = null;
    let nearestDist = Infinity;
    for (const d of this.planted) {
      const dist = Math.hypot(d.x - x, d.y - y);
      if (dist < nearestDist) { nearestDist = dist; nearest = d; }
    }
    if (nearest && nearestDist <= Math.max(34, nearest.r)) {
      if (this.found.has(nearest.id)) return { kind: 'already', diff: nearest };
      this.found.add(nearest.id);
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      // Base 100, +25 per streak step, + a speed bonus for quick successive finds.
      const sinceLast = this.elapsed - this.lastFindAt;
      const speedBonus = sinceLast < 6 ? Math.round((6 - sinceLast) * 8) : 0;
      const points = Math.round((100 + (this.streak - 1) * 25 + speedBonus) * this.difficulty.scoreScale);
      this.score += points;
      this.lastFindAt = this.elapsed;
      if (this.remaining === 0) {
        this.state = 'won';
        this.timeBonus = Math.round(this.secondsLeft) * 5;
        this.score += this.timeBonus;
      }
      return { kind: 'found', diff: nearest, points, streak: this.streak };
    }
    this.mistakes++;
    this.streak = 0;
    this.secondsLeft = Math.max(0, this.secondsLeft - this.difficulty.penalty);
    if (this.secondsLeft <= 0) this.state = 'timeup';
    return { kind: 'wrong', penalty: this.difficulty.penalty };
  }

  /** Spend a hint: returns an unfound difference to glow, or null. */
  useHint(rng) {
    if (this.state !== 'playing' || this.hintsLeft <= 0) return null;
    const unfound = this.planted.filter((d) => !this.found.has(d.id));
    if (unfound.length === 0) return null;
    this.hintsLeft--;
    this.hintsUsed++;
    this.score = Math.max(0, this.score - 50);
    return unfound[(rng() * unfound.length) | 0];
  }

  /** 1–3 stars for a cleared stall, from time left, mistakes and hints. */
  stars() {
    if (this.state !== 'won') return 0;
    let stars = 1;
    if (this.mistakes <= 3 && this.hintsUsed <= 1) stars = 2;
    if (this.mistakes <= 1 && this.hintsUsed === 0 && this.secondsLeft > this.totalSeconds * 0.25) stars = 3;
    return stars;
  }
}

/** Persistent progress: unlocked scenes, stars and best scores per scene. */
export class Progress {
  constructor() {
    this.unlocked = 1;
    this.stars = {};
    this.best = {};
    try {
      const raw = localStorage.getItem('bramblewick-progress-v1');
      if (raw) Object.assign(this, JSON.parse(raw));
    } catch { /* private mode: play without saving */ }
  }

  save() {
    try {
      localStorage.setItem('bramblewick-progress-v1', JSON.stringify({
        unlocked: this.unlocked, stars: this.stars, best: this.best,
      }));
    } catch { /* ignore */ }
  }

  recordWin(sceneIndex, sceneId, stars, score) {
    this.stars[sceneId] = Math.max(this.stars[sceneId] || 0, stars);
    this.best[sceneId] = Math.max(this.best[sceneId] || 0, score);
    this.unlocked = Math.max(this.unlocked, Math.min(4, sceneIndex + 2));
    this.save();
  }
}
