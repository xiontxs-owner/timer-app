export const THEME_IDS = [
  "servicio",
  "ejercito",
  "marina",
  "marines",
  "fuerza_aerea",
  "cia",
  "policia",
  "bomberos",
  "proteccion_civil",
  "guardia_nacional",
  "paramedicos",
] as const;

export type Theme = (typeof THEME_IDS)[number];

export const THEME_STORAGE_KEY = "pulse-theme";
export const THEME_COOKIE_NAME = "pulse-theme";
export const DEFAULT_THEME: Theme = "servicio";

/** Legacy values from previous dark/light system */
const LEGACY_THEME_MAP: Record<string, Theme> = {
  dark: "servicio",
  light: "servicio",
};

export type ThemeOption = {
  id: Theme;
  title: string;
  description: string;
  swatches: [string, string, string];
};

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "servicio",
    title: "Servicio",
    description: "Esquema táctico actual: negro mate y metal plateado.",
    swatches: ["#050607", "#c8ced8", "#aeb6c3"],
  },
  {
    id: "ejercito",
    title: "Ejército / Militar",
    description: "Verde olivo, negro y acentos de camuflaje.",
    swatches: ["#0f140c", "#6b7c3a", "#3d4a24"],
  },
  {
    id: "marina",
    title: "Marina / Armada",
    description: "Azul marino, blanco y detalles dorados.",
    swatches: ["#06101c", "#c9a227", "#1a3a5c"],
  },
  {
    id: "marines",
    title: "Marines",
    description: "Rojo escarlata, negro y dorado de honor.",
    swatches: ["#120808", "#c41e3a", "#d4a017"],
  },
  {
    id: "fuerza_aerea",
    title: "Fuerza Aérea",
    description: "Azul aéreo, gris técnico y plata.",
    swatches: ["#0a1018", "#5b8db8", "#a8b4c0"],
  },
  {
    id: "cia",
    title: "CIA / Inteligencia",
    description: "Azul oscuro, negro, blanco y rojo discreto.",
    swatches: ["#070a12", "#1e3a5f", "#b91c1c"],
  },
  {
    id: "policia",
    title: "Policía",
    description: "Azul oscuro, negro y blanco de patrulla.",
    swatches: ["#080c14", "#1e40af", "#e5e7eb"],
  },
  {
    id: "bomberos",
    title: "Bomberos",
    description: "Rojo de alerta, amarillo y negro.",
    swatches: ["#140808", "#dc2626", "#eab308"],
  },
  {
    id: "proteccion_civil",
    title: "Protección Civil",
    description: "Naranja de emergencia, azul y blanco.",
    swatches: ["#120c08", "#ea580c", "#2563eb"],
  },
  {
    id: "guardia_nacional",
    title: "Guardia Nacional",
    description: "Verde militar, azul institucional y negro.",
    swatches: ["#0c100c", "#3f6212", "#1e3a8a"],
  },
  {
    id: "paramedicos",
    title: "Paramédicos / Ambulancia",
    description: "Verde limón, blanco y rojo médico.",
    swatches: ["#0a120c", "#84cc16", "#dc2626"],
  },
];

export function isTheme(value: unknown): value is Theme {
  return (
    typeof value === "string" &&
    (THEME_IDS as readonly string[]).includes(value)
  );
}

export function normalizeTheme(value: unknown): Theme {
  if (isTheme(value)) return value;
  if (typeof value === "string" && LEGACY_THEME_MAP[value]) {
    return LEGACY_THEME_MAP[value];
  }
  return DEFAULT_THEME;
}

export function themeClassName(theme: Theme) {
  return `theme-${theme}`;
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const next = normalizeTheme(theme);

  for (const id of THEME_IDS) {
    root.classList.remove(themeClassName(id));
  }
  root.classList.remove("dark", "light");
  root.classList.add(themeClassName(next));
  root.dataset.theme = next;
  // All service themes are dark tactical UIs
  root.style.colorScheme = "dark";
}

export function persistTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  const next = normalizeTheme(theme);
  window.localStorage.setItem(THEME_STORAGE_KEY, next);
  document.cookie = `${THEME_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
}

export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return DEFAULT_THEME;

  const fromStorage = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (fromStorage) return normalizeTheme(fromStorage);

  const match = document.cookie.match(
    new RegExp(`(?:^|; )${THEME_COOKIE_NAME}=([^;]*)`)
  );
  if (match?.[1]) return normalizeTheme(match[1]);

  return DEFAULT_THEME;
}

/** Per-protocol theme: concrete theme id or "default" (use interface theme). */
export const PROTOCOL_THEME_DEFAULT = "default" as const;
export type ProtocolTheme = Theme | typeof PROTOCOL_THEME_DEFAULT;

export function isProtocolTheme(value: unknown): value is ProtocolTheme {
  return value === PROTOCOL_THEME_DEFAULT || isTheme(value);
}

export function normalizeProtocolTheme(value: unknown): ProtocolTheme {
  if (value === PROTOCOL_THEME_DEFAULT || value === "" || value == null) {
    return PROTOCOL_THEME_DEFAULT;
  }
  if (isTheme(value)) return value;
  return PROTOCOL_THEME_DEFAULT;
}

/** Resolve the actual Theme used when running a protocol. */
export function resolveProtocolTheme(
  protocolTheme: unknown,
  interfaceTheme: Theme = DEFAULT_THEME
): Theme {
  const normalized = normalizeProtocolTheme(protocolTheme);
  if (normalized === PROTOCOL_THEME_DEFAULT) return normalizeTheme(interfaceTheme);
  return normalized;
}

export function protocolThemeLabel(value: unknown): string {
  const normalized = normalizeProtocolTheme(value);
  if (normalized === PROTOCOL_THEME_DEFAULT) return "Tema de la interfaz";
  return THEME_OPTIONS.find((o) => o.id === normalized)?.title ?? normalized;
}
