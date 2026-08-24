import { z } from "zod";
import {
  DEFAULT_START_BEEP,
  START_BEEP_TYPES,
  type StartBeepType,
} from "@/lib/sounds";
import {
  PROTOCOL_THEME_DEFAULT,
  THEME_IDS,
  normalizeProtocolTheme,
  type ProtocolTheme,
} from "@/lib/theme";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El indicativo debe tener al menos 2 caracteres")
    .max(80, "Indicativo demasiado largo"),
  email: z.string().trim().email("Canal de correo no válido"),
  password: z
    .string()
    .min(6, "La clave debe tener al menos 6 caracteres")
    .max(100, "Clave demasiado larga"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Canal de correo no válido"),
  password: z.string().min(1, "La clave de acceso es obligatoria"),
});

export const timerStepSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Cada fase necesita una designación")
    .max(100, "Designación de fase demasiado larga"),
  minutes: z.coerce.number().int().min(0).max(999),
  seconds: z.coerce.number().int().min(0).max(59),
  startBeep: z.preprocess(
    (value) => {
      if (value === "descending" || value === "ascending") return value;
      return DEFAULT_START_BEEP;
    },
    z.enum(START_BEEP_TYPES)
  ),
});

const PROTOCOL_THEME_VALUES = [
  PROTOCOL_THEME_DEFAULT,
  ...THEME_IDS,
] as [ProtocolTheme, ...ProtocolTheme[]];

export const timerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "El nombre de misión es obligatorio")
      .max(100, "Nombre de misión demasiado largo"),
    repetitions: z.coerce
      .number()
      .int()
      .min(1, "Debe haber al menos 1 ciclo de asalto")
      .max(999, "Máximo 999 ciclos"),
    theme: z.preprocess(
      (value) => normalizeProtocolTheme(value),
      z.enum(PROTOCOL_THEME_VALUES)
    ),
    steps: z
      .array(timerStepSchema)
      .min(1, "Añade al menos una fase")
      .max(50, "Máximo 50 fases"),
  })
  .superRefine((data, ctx) => {
    data.steps.forEach((step, index) => {
      const total = step.minutes * 60 + step.seconds;
      if (total <= 0) {
        ctx.addIssue({
          code: "custom",
          message: "La duración de fase debe ser mayor a 0",
          path: ["steps", index, "seconds"],
        });
      }
    });
  });

export type TimerFormInput = z.infer<typeof timerSchema>;

export function stepsToDurations(
  steps: {
    name: string;
    minutes: number;
    seconds: number;
    startBeep?: StartBeepType;
  }[]
) {
  return steps.map((step, index) => ({
    name: step.name.trim(),
    duration: step.minutes * 60 + step.seconds,
    position: index,
    startBeep: step.startBeep ?? DEFAULT_START_BEEP,
  }));
}

export function durationToParts(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return { minutes, seconds };
}

export function formatTime(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatDurationLabel(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} s`;
  if (seconds === 0) return `${minutes} min`;
  return `${minutes} min ${seconds} s`;
}
