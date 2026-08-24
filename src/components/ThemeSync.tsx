"use client";

import { useEffect } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { normalizeTheme } from "@/lib/theme";

/**
 * Loads the account UI theme from the server once the user is authenticated,
 * so the cabina matches their saved preference across devices.
 */
export function ThemeSync() {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/preferences");
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled || !data.uiTheme) return;
        const next = normalizeTheme(data.uiTheme);
        if (next !== theme) setTheme(next);
      } catch {
        // offline / unauthenticated
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
    // Only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
