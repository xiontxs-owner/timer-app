import Script from "next/script";
import {
  DEFAULT_THEME,
  THEME_COOKIE_NAME,
  THEME_IDS,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

/**
 * Applies the saved theme before React hydrates (prevents flash).
 * Uses next/script with beforeInteractive — required in the root layout.
 */
export function ThemeScript() {
  const themeList = JSON.stringify([...THEME_IDS]);
  const code = `
(function () {
  try {
    var key = ${JSON.stringify(THEME_STORAGE_KEY)};
    var cookieName = ${JSON.stringify(THEME_COOKIE_NAME)};
    var fallback = ${JSON.stringify(DEFAULT_THEME)};
    var allowed = ${themeList};
    var legacy = { dark: "servicio", light: "servicio" };
    function normalize(v) {
      if (allowed.indexOf(v) !== -1) return v;
      if (legacy[v]) return legacy[v];
      return fallback;
    }
    var theme = fallback;
    var stored = localStorage.getItem(key);
    if (stored) {
      theme = normalize(stored);
    } else {
      var match = document.cookie.match(new RegExp("(?:^|; )" + cookieName + "=([^;]*)"));
      if (match && match[1]) theme = normalize(match[1]);
    }
    var root = document.documentElement;
    for (var i = 0; i < allowed.length; i++) {
      root.classList.remove("theme-" + allowed[i]);
    }
    root.classList.remove("dark", "light");
    root.classList.add("theme-" + theme);
    root.dataset.theme = theme;
    root.style.colorScheme = "dark";
  } catch (e) {
    document.documentElement.classList.add("theme-" + ${JSON.stringify(DEFAULT_THEME)});
    document.documentElement.style.colorScheme = "dark";
  }
})();
`.trim();

  return (
    <Script
      id="pulse-theme-script"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
