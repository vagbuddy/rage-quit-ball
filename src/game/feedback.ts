import { getPlayerPrefs } from "./playerProgress";

type Tone = {
  frequency: number;
  durationMs: number;
  type?: OscillatorType;
  gain?: number;
  delayMs?: number;
};

let audioCtx: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
};

// Resume audio after a user gesture so later game events can play sounds.
export const unlockAudio = () => {
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume();
  }
};

const playTones = (tones: Tone[]) => {
  if (!getPlayerPrefs().sound) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  for (const tone of tones) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + (tone.delayMs || 0) / 1000;
    const duration = tone.durationMs / 1000;
    osc.type = tone.type || "sine";
    osc.frequency.setValueAtTime(tone.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(tone.gain ?? 0.05, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }
};

const vibrate = (pattern: number | number[]) => {
  if (!getPlayerPrefs().vibration) return;
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* ignore unsupported vibration */
  }
};

export const playPlaceFeedback = () => {
  playTones([{ frequency: 420, durationMs: 45, type: "triangle", gain: 0.03 }]);
  vibrate(12);
};

export const playMixFeedback = () => {
  playTones([
    { frequency: 480, durationMs: 70, type: "sine", gain: 0.04 },
    { frequency: 600, durationMs: 80, type: "sine", gain: 0.035, delayMs: 50 },
  ]);
  vibrate(16);
};

export const playClearFeedback = (combo: number) => {
  const base = 520 + Math.max(0, combo - 1) * 90;
  playTones([
    { frequency: base, durationMs: 90, type: "sine", gain: 0.05 },
    {
      frequency: base * 1.25,
      durationMs: 110,
      type: "sine",
      gain: 0.04,
      delayMs: 70,
    },
  ]);
  vibrate(combo >= 2 ? [18, 30, 24] : 22);
};

export const playGameOverFeedback = () => {
  playTones([
    { frequency: 320, durationMs: 140, type: "sawtooth", gain: 0.03 },
    {
      frequency: 220,
      durationMs: 180,
      type: "sawtooth",
      gain: 0.03,
      delayMs: 120,
    },
  ]);
  vibrate([30, 40, 50]);
};

export const playRecordFeedback = () => {
  playTones([
    { frequency: 660, durationMs: 90, gain: 0.05 },
    { frequency: 880, durationMs: 140, gain: 0.05, delayMs: 90 },
  ]);
  vibrate([16, 24, 16, 24, 28]);
};

export const playAchievementFeedback = () => {
  playTones([
    { frequency: 740, durationMs: 80, gain: 0.045 },
    { frequency: 990, durationMs: 120, gain: 0.045, delayMs: 80 },
  ]);
  vibrate([12, 20, 18]);
};
