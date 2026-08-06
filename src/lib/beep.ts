/**
 * Synthetic tactical beeps via Web Audio API (no audio files needed).
 * Must be triggered after a user gesture so browsers allow audio.
 */

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) return null;

  if (!audioCtx || audioCtx.state === "closed") {
    audioCtx = new AudioCtx();
  }

  return audioCtx;
}

export async function unlockAudio() {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      // ignore autoplay restrictions until next gesture
    }
  }
}

function tone(
  frequency: number,
  durationMs: number,
  {
    type = "square",
    volume = 0.08,
    attackMs = 4,
    releaseMs = 40,
  }: {
    type?: OscillatorType;
    volume?: number;
    attackMs?: number;
    releaseMs?: number;
  } = {}
) {
  const ctx = getContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const duration = durationMs / 1000;
  const attack = attackMs / 1000;
  const release = Math.min(releaseMs / 1000, duration * 0.4);

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + attack);
  gain.gain.setValueAtTime(volume, now + Math.max(duration - release, attack));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

/** Short countdown tick for the last 3 seconds of a step. */
export function playShortBeep() {
  tone(880, 90, { type: "square", volume: 0.07, attackMs: 2, releaseMs: 30 });
}

/** Longer cue when a step ends / next step begins (or timer completes). */
export function playLongBeep() {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  // Two-tone longer cue so it reads clearly as a "step change"
  tone(660, 220, { type: "square", volume: 0.08, attackMs: 4, releaseMs: 50 });
  window.setTimeout(() => {
    tone(520, 280, { type: "square", volume: 0.075, attackMs: 4, releaseMs: 80 });
  }, 160);
}
