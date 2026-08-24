/**
 * Sound style profiles for timer beeps (Web Audio API only).
 * User picks one global style; each style has short + long ascending/descending.
 */

export const SOUND_IDS = [
  "classic",
  "soft",
  "sharp",
  "deep",
  "digital",
  "pulse",
] as const;

export type SoundId = (typeof SOUND_IDS)[number];

export const DEFAULT_SOUND_STYLE: SoundId = "classic";
/** @deprecated use DEFAULT_SOUND_STYLE */
export const DEFAULT_SHORT_SOUND = DEFAULT_SOUND_STYLE;
/** @deprecated use DEFAULT_SOUND_STYLE */
export const DEFAULT_LONG_SOUND = DEFAULT_SOUND_STYLE;

/** Contour of the long beep at phase start */
export const START_BEEP_TYPES = ["ascending", "descending"] as const;
export type StartBeepType = (typeof START_BEEP_TYPES)[number];
export const DEFAULT_START_BEEP: StartBeepType = "ascending";

export type SoundOption = {
  id: SoundId;
  title: string;
  description: string;
  icon: string;
};

export const SOUND_OPTIONS: SoundOption[] = [
  {
    id: "classic",
    title: "Clásico",
    description: "Pitido táctico cuadrado, claro y directo.",
    icon: "▶",
  },
  {
    id: "soft",
    title: "Suave",
    description: "Onda suave y redonda, menos agresiva.",
    icon: "～",
  },
  {
    id: "sharp",
    title: "Agudo",
    description: "Tono alto y cortante, ideal para alerta rápida.",
    icon: "⚡",
  },
  {
    id: "deep",
    title: "Grave",
    description: "Tono bajo y contundente, como un golpe de cabina.",
    icon: "▼",
  },
  {
    id: "digital",
    title: "Digital",
    description: "Estilo synth / HUD, con brillo electrónico.",
    icon: "◆",
  },
  {
    id: "pulse",
    title: "Pulso",
    description: "Doble golpe rítmico, sensación de countdown gamer.",
    icon: "◎",
  },
];

export const START_BEEP_OPTIONS: {
  id: StartBeepType;
  title: string;
  short: string;
}[] = [
  { id: "ascending", title: "Ascendente", short: "↑ Asc." },
  { id: "descending", title: "Descendente", short: "↓ Desc." },
];

export function isSoundId(value: unknown): value is SoundId {
  return (
    typeof value === "string" &&
    (SOUND_IDS as readonly string[]).includes(value)
  );
}

export function normalizeSoundId(
  value: unknown,
  fallback: SoundId = DEFAULT_SOUND_STYLE
): SoundId {
  return isSoundId(value) ? value : fallback;
}

export function isStartBeepType(value: unknown): value is StartBeepType {
  return (
    typeof value === "string" &&
    (START_BEEP_TYPES as readonly string[]).includes(value)
  );
}

export function normalizeStartBeep(
  value: unknown,
  fallback: StartBeepType = DEFAULT_START_BEEP
): StartBeepType {
  return isStartBeepType(value) ? value : fallback;
}
