/** Small WebAudio feedback helper. Audio is optional and only starts after a user gesture. */
let audioCtx: AudioContext | null = null;

type SoundKind = "click" | "success" | "error" | "reward" | "levelup" | "place";

const PATTERNS: Record<SoundKind, { freq: number; start: number; dur: number }[]> = {
  click: [{ freq: 620, start: 0, dur: 0.05 }],
  place: [{ freq: 320, start: 0, dur: 0.06 }, { freq: 420, start: 0.05, dur: 0.07 }],
  success: [{ freq: 660, start: 0, dur: 0.09 }, { freq: 880, start: 0.09, dur: 0.12 }],
  error: [{ freq: 220, start: 0, dur: 0.14 }, { freq: 180, start: 0.12, dur: 0.16 }],
  reward: [{ freq: 660, start: 0, dur: 0.08 }, { freq: 880, start: 0.08, dur: 0.08 }, { freq: 1180, start: 0.16, dur: 0.16 }],
  levelup: [{ freq: 523, start: 0, dur: 0.1 }, { freq: 659, start: 0.1, dur: 0.1 }, { freq: 784, start: 0.2, dur: 0.1 }, { freq: 1046, start: 0.3, dur: 0.25 }],
};

export function playUiSound(kind: SoundKind, enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audioCtx = audioCtx ?? new Ctor();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    const now = audioCtx.currentTime;
    for (const note of PATTERNS[kind]) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = kind === "error" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.055, now + note.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  } catch {
    // Audio is a nice-to-have; never break gameplay when the browser blocks it.
  }
}
