export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "pulse-theme";
export const THEME_COOKIE_NAME = "pulse-theme";
export const DEFAULT_THEME: Theme = "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  root.classList.add(theme);
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

export function persistTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  document.cookie = `${THEME_COOKIE_NAME}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return DEFAULT_THEME;

  const fromStorage = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (isTheme(fromStorage)) return fromStorage;

  const match = document.cookie.match(
    new RegExp(`(?:^|; )${THEME_COOKIE_NAME}=([^;]*)`)
  );
  const fromCookie = match?.[1];
  if (isTheme(fromCookie)) return fromCookie;

  return DEFAULT_THEME;
}
