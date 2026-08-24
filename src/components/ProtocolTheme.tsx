"use client";

import { useEffect } from "react";
import { useTheme } from "@/components/ThemeProvider";
import {
  applyTheme,
  normalizeProtocolTheme,
  resolveProtocolTheme,
  type ProtocolTheme,
} from "@/lib/theme";

/**
 * Temporarily applies a protocol-specific theme for the run screen.
 * Restores the user's interface theme on unmount without persisting the override.
 */
export function ProtocolTheme({ theme }: { theme?: string | null }) {
  const { theme: interfaceTheme } = useTheme();
  const protocolTheme = normalizeProtocolTheme(theme) as ProtocolTheme;

  useEffect(() => {
    const resolved = resolveProtocolTheme(protocolTheme, interfaceTheme);
    applyTheme(resolved);

    return () => {
      // Restore global interface theme (from context / storage path)
      applyTheme(interfaceTheme);
    };
  }, [protocolTheme, interfaceTheme]);

  return null;
}
