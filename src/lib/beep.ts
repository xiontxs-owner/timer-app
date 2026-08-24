/**
 * Synthetic tactical beeps via Web Audio API (no audio files).
 * Global style (classic, soft…) + short / long-ascending / long-descending.
 * Must be triggered after a user gesture so browsers allow audio.
 */

import {
  DEFAULT_SOUND_STYLE,
  normalizeSoundId,
  type SoundId,
  type StartBeepType,
} from "@/lib/sounds";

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
      // ignore until next gesture
    }
  }
}

type ToneOpts = {
  type?: OscillatorType;
  volume?: number;
  attackMs?: number;
  releaseMs?: number;
  delayMs?: number;
  /** end frequency for a glide (linear) */
  endFrequency?: number;
};

function tone(
  frequency: number,
  durationMs: number,
  {
    type = "square",
    volume = 0.08,
    attackMs = 4,
    releaseMs = 40,
    delayMs = 0,
    endFrequency,
  }: ToneOpts = {}
) {
  const ctx = getContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  const now = ctx.currentTime + delayMs / 1000;
  const duration = durationMs / 1000;
  const attack = attackMs / 1000;
  const release = Math.min(releaseMs / 1000, duration * 0.45);

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (endFrequency != null && endFrequency !== frequency) {
    oscillator.frequency.linearRampToValueAtTime(
      endFrequency,
      now + duration
    );
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + attack);
  gain.gain.setValueAtTime(volume, now + Math.max(duration - release, attack));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(now);
  oscillator.stop(now + duration + 0.03);
}

function dualTone(
  f1: number,
  f2: number,
  durationMs: number,
  opts: ToneOpts = {}
) {
  tone(f1, durationMs, opts);
  tone(f2, durationMs, {
    ...opts,
    volume: (opts.volume ?? 0.08) * 0.45,
    endFrequency:
      opts.endFrequency != null
        ? opts.endFrequency * (f2 / f1)
        : undefined,
  });
}

type StyleVoice = {
  type: OscillatorType;
  shortHz: number;
  baseHz: number;
  volume: number;
};

const VOICES: Record<SoundId, StyleVoice> = {
  classic: { type: "square", shortHz: 880, baseHz: 520, volume: 0.075 },
  soft: { type: "sine", shortHz: 720, baseHz: 420, volume: 0.1 },
  sharp: { type: "triangle", shortHz: 1480, baseHz: 880, volume: 0.065 },
  deep: { type: "sawtooth", shortHz: 220, baseHz: 140, volume: 0.05 },
  digital: { type: "square", shortHz: 1040, baseHz: 660, volume: 0.055 },
  pulse: { type: "square", shortHz: 760, baseHz: 480, volume: 0.07 },
};

function playShortFor(id: SoundId) {
  const v = VOICES[id];
  if (id === "pulse") {
    tone(v.shortHz, 45, {
      type: v.type,
      volume: v.volume,
      attackMs: 1,
      releaseMs: 15,
    });
    tone(v.shortHz, 55, {
      type: v.type,
      volume: v.volume * 0.9,
      attackMs: 1,
      releaseMs: 20,
      delayMs: 70,
    });
    return;
  }
  if (id === "digital") {
    dualTone(v.shortHz, v.shortHz * 1.5, 85, {
      type: v.type,
      volume: v.volume,
      attackMs: 2,
      releaseMs: 25,
    });
    return;
  }
  tone(v.shortHz, id === "soft" ? 120 : id === "deep" ? 130 : 90, {
    type: v.type,
    volume: v.volume,
    attackMs: id === "soft" ? 12 : 2,
    releaseMs: id === "soft" ? 50 : 30,
  });
}

/** Three-step rising long beep (phase start ascending) */
function playAscendingFor(id: SoundId) {
  const v = VOICES[id];
  const steps = [1, 1.28, 1.62];
  const noteMs = id === "soft" ? 150 : 120;
  const gap = id === "soft" ? 70 : 55;

  steps.forEach((mult, i) => {
    const f = v.baseHz * mult;
    const delay = i * (noteMs + gap);
    if (id === "digital") {
      dualTone(f, f * 1.5, noteMs + 30, {
        type: v.type,
        volume: v.volume * (0.9 + i * 0.05),
        attackMs: 3,
        releaseMs: 40,
        delayMs: delay,
      });
    } else {
      tone(f, noteMs + (i === 2 ? 40 : 0), {
        type: v.type,
        volume: v.volume * (0.9 + i * 0.06),
        attackMs: id === "soft" ? 14 : 3,
        releaseMs: id === "soft" ? 70 : 45,
        delayMs: delay,
      });
    }
  });
}

/** Three-step falling long beep (phase start descending) */
function playDescendingFor(id: SoundId) {
  const v = VOICES[id];
  const steps = [1.62, 1.28, 1];
  const noteMs = id === "soft" ? 150 : 120;
  const gap = id === "soft" ? 70 : 55;

  steps.forEach((mult, i) => {
    const f = v.baseHz * mult;
    const delay = i * (noteMs + gap);
    if (id === "digital") {
      dualTone(f, f * 1.5, noteMs + 30, {
        type: v.type,
        volume: v.volume * (1.05 - i * 0.05),
        attackMs: 3,
        releaseMs: 40,
        delayMs: delay,
      });
    } else {
      tone(f, noteMs + (i === 2 ? 50 : 0), {
        type: v.type,
        volume: v.volume * (1.05 - i * 0.05),
        attackMs: id === "soft" ? 14 : 3,
        releaseMs: id === "soft" ? 80 : 50,
        delayMs: delay,
      });
    }
  });
}

export function playShortBeep(soundId: SoundId | string = DEFAULT_SOUND_STYLE) {
  const id = normalizeSoundId(soundId, DEFAULT_SOUND_STYLE);
  playShortFor(id);
}

export function playLongBeep(
  soundId: SoundId | string = DEFAULT_SOUND_STYLE,
  contour: StartBeepType = "ascending"
) {
  const id = normalizeSoundId(soundId, DEFAULT_SOUND_STYLE);
  if (contour === "descending") playDescendingFor(id);
  else playAscendingFor(id);
}

export function playAscendingBeep(
  soundId: SoundId | string = DEFAULT_SOUND_STYLE
) {
  playLongBeep(soundId, "ascending");
}

export function playDescendingBeep(
  soundId: SoundId | string = DEFAULT_SOUND_STYLE
) {
  playLongBeep(soundId, "descending");
}

/** Preview helper for settings / form UI */
export async function previewSound(
  soundId: SoundId | string,
  kind: "short" | "ascending" | "descending" | "long" = "short"
) {
  await unlockAudio();
  if (kind === "short") playShortBeep(soundId);
  else if (kind === "descending") playLongBeep(soundId, "descending");
  else playLongBeep(soundId, "ascending");
}
