"use client";

import { useEffect } from "react";
import { useTheme } from "./ThemeProvider";
import type { ResolvedTheme } from "@/lib/theme/theme-tokens";

/**
 * Per-route Theme API override (e.g., trailers in dark, docs in light).
 * Restores user preference seamlessly when leaving the route.
 */
export function RouteThemeOverride({ theme }: { theme: ResolvedTheme }) {
  const { setRouteOverride } = useTheme();

  useEffect(() => {
    setRouteOverride(theme);
    return () => setRouteOverride(null);
  }, [theme, setRouteOverride]);

  return null;
}
