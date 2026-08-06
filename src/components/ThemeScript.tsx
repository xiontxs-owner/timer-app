import { DEFAULT_THEME, THEME_COOKIE_NAME, THEME_STORAGE_KEY } from "@/lib/theme";

/**
 * Inline script to apply the saved theme before React hydrates.
 * Default is dark to avoid a white flash on first visit.
 */
export function ThemeScript() {
  const code = `
(function () {
  try {
    var key = ${JSON.stringify(THEME_STORAGE_KEY)};
    var cookieName = ${JSON.stringify(THEME_COOKIE_NAME)};
    var fallback = ${JSON.stringify(DEFAULT_THEME)};
    var theme = fallback;
    var stored = localStorage.getItem(key);
    if (stored === "dark" || stored === "light") {
      theme = stored;
    } else {
      var match = document.cookie.match(new RegExp("(?:^|; )" + cookieName + "=([^;]*)"));
      if (match && (match[1] === "dark" || match[1] === "light")) {
        theme = match[1];
      }
    }
    var root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(theme);
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
  } catch (e) {
    document.documentElement.classList.add(${JSON.stringify(DEFAULT_THEME)});
    document.documentElement.style.colorScheme = ${JSON.stringify(DEFAULT_THEME)};
  }
})();
`.trim();

  return (
    <script
      id="pulse-theme-script"
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
