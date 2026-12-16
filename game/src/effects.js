// effects.js — the satisfying bits: marker rings that pop onto both stalls,
// sparkle bursts on a find, a red ripple on a wrong guess, the shrinking
// hint ring, and paper-petal confetti when a stall is cleared.

export class Effects {
  constructor() {
    this.particles = []; // {x,y,vx,vy,life,maxLife,size,color,shape,rot,vr}
    this.rings = [];     // {x,y,r,born,kind} kind: 'found' | 'wrong' | 'hint'
    this.shake = 0;      // seconds of screen shake left
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt);
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 1 - 1.6 * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    this.rings = this.rings.filter((r) => this.time - r.born < (r.kind === 'hint' ? 1.7 : 0.9));
  }

  /** Golden burst + expanding ring at a found difference (panel coords). */
  burst(x, y, rng) {
    const colors = ['#ffd166', '#fff3c4', '#7be0a3', '#ff9fb2', '#8ecae6'];
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const sp = 40 + rng() * 170;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0, maxLife: 0.55 + rng() * 0.5, size: 2 + rng() * 3.5,
        color: colors[(rng() * colors.length) | 0], shape: 'spark',
        rot: rng() * 6.28, vr: (rng() - 0.5) * 10, gravity: 260,
      });
    }
    this.rings.push({ x, y, r: 30, born: this.time, kind: 'found' });
  }

  wrongRipple(x, y) {
    this.rings.push({ x, y, r: 26, born: this.time, kind: 'wrong' });
    this.shake = Math.max(this.shake, 0.28);
  }

  hintRing(x, y) {
    this.rings.push({ x, y, r: 150, born: this.time, kind: 'hint' });
  }

  /** Paper petals drifting down the whole frame (screen coords). */
  confetti(width, rng, count = 130) {
    const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b', '#c77dff', '#fff3c4'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: rng() * width, y: -20 - rng() * 320,
        vx: (rng() - 0.5) * 70, vy: 55 + rng() * 95,
        life: 0, maxLife: 3.2 + rng() * 2.2, size: 5 + rng() * 7,
        color: colors[(rng() * colors.length) | 0], shape: 'petal',
        rot: rng() * 6.28, vr: (rng() - 0.5) * 7, gravity: 26,
      });
    }
  }

  /** Draw particles/rings whose coords live in the current transform. */
  draw(ctx, filter) {
    for (const r of this.rings) {
      if (filter && !filter(r)) continue;
      const age = this.time - r.born;
      ctx.save();
      if (r.kind === 'found') {
        const t = age / 0.9;
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 4 - 2.5 * t;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 12 + 44 * (1 - Math.pow(1 - t, 3)), 0, 6.2832);
        ctx.stroke();
      } else if (r.kind === 'wrong') {
        const t = age / 0.9;
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = '#ef476f';
        ctx.lineWidth = 4;
        const s = 10 + 6 * Math.sin(t * 9);
        ctx.beginPath();
        ctx.moveTo(r.x - s, r.y - s); ctx.lineTo(r.x + s, r.y + s);
        ctx.moveTo(r.x + s, r.y - s); ctx.lineTo(r.x - s, r.y + s);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r.x, r.y, 8 + 30 * t, 0, 6.2832);
        ctx.stroke();
      } else if (r.kind === 'hint') {
        const t = Math.min(1, age / 1.7);
        const ease = 1 - Math.pow(1 - t, 2);
        const radius = 150 - 112 * ease + (t > 0.85 ? Math.sin(age * 14) * 3 : 0);
        ctx.globalAlpha = age < 0.15 ? age / 0.15 : t > 0.92 ? (1 - t) / 0.08 : 1;
        ctx.strokeStyle = '#8ecae6';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        ctx.lineDashOffset = -age * 60;
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, 6.2832);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    for (const p of this.particles) {
      if (filter && !filter(p)) continue;
      const fade = 1 - Math.max(0, (p.life / p.maxLife - 0.6) / 0.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, 6.2832);
        ctx.fill();
      } else {
        // four-point sparkle
        const s = p.size * 2.1;
        ctx.beginPath();
        ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /** Current shake offset for the whole frame. */
  shakeOffset() {
    if (this.shake <= 0) return [0, 0];
    const m = this.shake * 22;
    return [(Math.random() - 0.5) * m, (Math.random() - 0.5) * m * 0.6];
  }
}
