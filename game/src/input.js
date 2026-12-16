// input.js — mouse and keyboard for the hunt. Clicking either twin stall
// guesses there; the arrow keys (or WASD) glide a magnifier lens over both
// stalls at once and Enter/Space marks what it frames. Shift moves finely.
// Everything is reported to main.js in design coordinates (1280×720).

export const VIEW_W = 1280;
export const VIEW_H = 720;

export class Input {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers; // {onPoint(x,y), onMove(x,y), onKey(key,event)}
    this.pointer = { x: -100, y: -100, inside: false };
    this.lens = { x: 300, y: 252, active: false }; // panel coords
    this.keys = new Set();

    canvas.addEventListener('pointermove', (e) => {
      const p = this.toDesign(e);
      this.pointer = { ...p, inside: true };
      handlers.onMove?.(p.x, p.y);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = this.toDesign(e);
      this.pointer = { ...p, inside: true };
      this.lens.active = false;
      handlers.onPoint?.(p.x, p.y);
    });
    canvas.addEventListener('pointerleave', () => { this.pointer.inside = false; });

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) handlers.onKey?.(k, e);
      this.keys.add(k);
      if (k.startsWith('arrow') || 'wasd'.includes(k)) this.lens.active = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
  }

  /** Client pixels -> design coordinates, undoing the letterbox fit. */
  toDesign(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
    const ox = (rect.width - VIEW_W * scale) / 2;
    const oy = (rect.height - VIEW_H * scale) / 2;
    return {
      x: (e.clientX - rect.left - ox) / scale,
      y: (e.clientY - rect.top - oy) / scale,
    };
  }

  /** Glide the lens while movement keys are held. Panel is 600×504. */
  updateLens(dt) {
    if (!this.lens.active) return;
    const speed = (this.keys.has('shift') ? 90 : 340) * dt;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) dx -= speed;
    if (this.keys.has('arrowright') || this.keys.has('d')) dx += speed;
    if (this.keys.has('arrowup') || this.keys.has('w')) dy -= speed;
    if (this.keys.has('arrowdown') || this.keys.has('s')) dy += speed;
    if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    this.lens.x = Math.max(6, Math.min(594, this.lens.x + dx));
    this.lens.y = Math.max(6, Math.min(498, this.lens.y + dy));
  }
}
