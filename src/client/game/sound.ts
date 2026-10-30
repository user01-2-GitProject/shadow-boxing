/**
 * Tiny WebAudio synth for Shadow Boxing — no audio assets needed.
 * Everything is best-effort: if audio is unavailable, the game stays silent.
 */

let audioCtx: AudioContext | null = null;
let muted = false;

export const setSoundMuted = (value: boolean) => {
  muted = value;
};

const ensureCtx = (): AudioContext | null => {
  if (typeof window === 'undefined' || !('AudioContext' in window)) {
    return null;
  }
  if (!audioCtx) {
    audioCtx = new window.AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
};

/** Call from a user gesture so the browser lets the synth make noise later. */
export const unlockAudio = () => {
  ensureCtx();
};

const tone = (
  freq: number,
  ms: number,
  type: OscillatorType,
  gainValue: number,
  delayMs = 0,
  pitchEnd?: number
) => {
  if (muted) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (pitchEnd) {
    osc.frequency.exponentialRampToValueAtTime(pitchEnd, t0 + ms / 1000);
  }
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + ms / 1000 + 0.05);
};

export const sfx = {
  chant: (pitch = 1) => tone(500 * pitch, 70, 'square', 0.035),
  point: (pitch = 1) => {
    tone(760 * pitch, 80, 'square', 0.05);
    tone(1180 * pitch, 110, 'square', 0.05, 60);
  },
  dodge: () => {
    tone(660, 70, 'triangle', 0.06);
    tone(990, 110, 'triangle', 0.06, 60);
  },
  lightning: () => {
    tone(880, 50, 'square', 0.05);
    tone(1174, 50, 'square', 0.05, 45);
    tone(1568, 130, 'square', 0.05, 90);
  },
  caught: () => tone(220, 260, 'sawtooth', 0.06, 0, 110),
  freeze: () => tone(330, 220, 'sawtooth', 0.05, 0, 165),
  catchBonus: () => {
    tone(523, 80, 'triangle', 0.07);
    tone(659, 80, 'triangle', 0.07, 70);
    tone(784, 80, 'triangle', 0.07, 140);
    tone(1046, 170, 'triangle', 0.07, 210);
  },
  click: () => tone(440, 40, 'square', 0.03),
};
