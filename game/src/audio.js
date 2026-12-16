// audio.js — every sound in Bramblewick Market is synthesised with WebAudio:
// plucked strings for finds (rising with your streak), a market bell for the
// clock, soft thuds for wrong guesses, and a gentle plucked pad underneath.
// No audio files, nothing fetched. Sound starts on the first user gesture.

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

export class MarketAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padTimer = null;
    this.padStep = 0;
  }

  /** Create/resume the context; call from any click or key press. */
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.55;
  }

  tone(freq, { type = 'sine', at = 0, dur = 0.4, gain = 0.2, slideTo = null } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** A plucked string: bright attack, quick decay, a whisper of octave. */
  pluck(freq, at = 0, gain = 0.16) {
    this.tone(freq, { type: 'triangle', at, dur: 0.55, gain });
    this.tone(freq * 2, { type: 'sine', at, dur: 0.25, gain: gain * 0.35 });
  }

  /** Find chime: climbs the pentatonic scale as the streak grows. */
  found(streak) {
    const i = Math.min(streak, PENTATONIC.length - 1);
    this.pluck(PENTATONIC[i], 0, 0.2);
    this.pluck(PENTATONIC[i] * 1.5, 0.07, 0.12);
    this.tone(2093, { at: 0.02, dur: 0.5, gain: 0.05 }); // sparkle
  }

  wrong() {
    this.tone(146.83, { type: 'sine', dur: 0.28, gain: 0.22, slideTo: 98 });
    this.tone(73.42, { type: 'triangle', dur: 0.3, gain: 0.14 });
  }

  hint() {
    this.pluck(880, 0, 0.1);
    this.pluck(1318.51, 0.12, 0.1);
    this.pluck(1760, 0.24, 0.08);
  }

  denied() {
    this.tone(220, { type: 'square', dur: 0.09, gain: 0.05 });
    this.tone(196, { type: 'square', at: 0.11, dur: 0.12, gain: 0.05 });
  }

  tick() {
    this.tone(1567.98, { type: 'sine', dur: 0.06, gain: 0.06 });
  }

  /** The market bell: inharmonic partials, long decay. */
  bell(at = 0, gain = 0.22) {
    for (const [mult, g] of [[1, 1], [2.02, 0.6], [2.74, 0.4], [3.76, 0.25], [5.4, 0.12]]) {
      this.tone(659.25 * mult, { at, dur: 1.8, gain: gain * g });
    }
  }

  fanfare() {
    [0, 2, 4, 5, 7].forEach((n, i) => this.pluck(PENTATONIC[n], i * 0.13, 0.18));
    this.bell(0.65, 0.16);
    this.pluck(PENTATONIC[9], 0.78, 0.16);
  }

  timeUp() {
    this.bell(0, 0.26);
    this.bell(0.55, 0.2);
    this.tone(392, { at: 0.2, dur: 0.9, gain: 0.1, slideTo: 329.63 });
  }

  click() {
    this.pluck(1046.5, 0, 0.07);
  }

  /** A slow plucked-pad loop under play; start/stop with the round. */
  startPad() {
    if (this.padTimer || !this.ctx) return;
    const chords = [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]];
    const step = () => {
      if (!this.muted) {
        const chord = chords[this.padStep % chords.length];
        chord.forEach((f, i) => this.tone(f, { type: 'sine', at: i * 0.4, dur: 3.6, gain: 0.028 }));
        this.pluck(chord[2] * 2, 1.6, 0.03);
      }
      this.padStep++;
    };
    step();
    this.padTimer = setInterval(step, 4200);
  }

  stopPad() {
    if (this.padTimer) clearInterval(this.padTimer);
    this.padTimer = null;
  }
}
