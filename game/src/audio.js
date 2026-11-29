// Lullock — the sound. A soft synthesized hum and one gentle chime per
// settled star, all made in code with WebAudio: no audio files, no network.
// The hum starts only after the player's first gesture (browsers require it)
// and quiets gradually as the sky dims — the volume follows the dimness, so
// the session gets quieter the same slow way it gets darker.
import { CHIME_FREQUENCIES } from './config.js';

const HUM_BASE_GAIN = 0.16;
const HUM_QUIET_GAIN = 0.045;

export class LullockSound {
  constructor() {
    this.context = null;
    this.master = null;
    this.humNodes = null;
    this.muted = false;
    // The gain the hum is easing toward; the audible gain chases it slowly.
    this.targetGain = HUM_BASE_GAIN;
  }

  /** Create the audio graph on the player's first gesture. Safe to call twice. */
  begin() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      this.context = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(ctx.destination);
      this.startHum(ctx);
      // Fade the hum in over four slow seconds — never a sudden sound.
      this.master.gain.linearRampToValueAtTime(this.targetGain, ctx.currentTime + 4);
    } catch {
      this.context = null;
    }
  }

  /** Two low sines and a faint fifth, through a dark low-pass filter. */
  startHum(ctx) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.connect(this.master);
    const voices = [
      { type: 'sine', freq: 98, gain: 0.5 },
      { type: 'sine', freq: 147, gain: 0.3 },
      { type: 'triangle', freq: 196, gain: 0.12 },
    ];
    for (const voice of voices) {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = voice.freq;
      const g = ctx.createGain();
      g.gain.value = voice.gain;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }
    // A slow swell, one rise and fall every ~20 seconds, like slow breathing.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    this.humNodes = { filter };
  }

  /** Dimness 0..1: the hum eases from its evening level to a whisper. */
  setDimness(dimness) {
    this.targetGain = HUM_BASE_GAIN + (HUM_QUIET_GAIN - HUM_BASE_GAIN) * dimness;
    if (this.context && this.master) {
      const level = this.muted ? 0 : this.targetGain;
      this.master.gain.setTargetAtTime(level, this.context.currentTime, 1.2);
    }
  }

  /** One soft chime when a star settles: a sine and its octave, fading slowly. */
  chime(settledCount) {
    if (!this.context || !this.master || this.muted) return;
    const ctx = this.context;
    const freq = CHIME_FREQUENCIES[Math.min(settledCount - 1, CHIME_FREQUENCIES.length - 1)];
    const now = ctx.currentTime;
    for (const [mult, level] of [[1, 0.22], [2, 0.07]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(level, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 3.4);
    }
  }

  /** A barely-there swell that follows the breathing circle, in and out. */
  breatheSwell(phase01) {
    if (!this.context || !this.master || this.muted) return;
    const level = this.targetGain * (0.55 + 0.45 * Math.sin(phase01 * Math.PI));
    this.master.gain.setTargetAtTime(level, this.context.currentTime, 0.8);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.context && this.master) {
      const level = this.muted ? 0 : this.targetGain;
      this.master.gain.setTargetAtTime(level, this.context.currentTime, 0.4);
    }
    return this.muted;
  }
}
