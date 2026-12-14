"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import {
  loadThemeChunk,
  type ResolvedTheme,
  type ThemeMode,
} from "@/lib/theme/theme-tokens";

export const THEME_COOKIE_NAME = "moviedb_theme";
export const THEME_LS_KEY = "moviedb_theme_v1";

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  routeOverride: ResolvedTheme | null;
  setMode: (next: ThemeMode) => void;
  setRouteOverride: (override: ResolvedTheme | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function applyHtmlClass(theme: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("dark", "light", "high-contrast");
  root.classList.add(theme);
  root.dataset.theme = theme;
}

export function ThemeProvider({
  children,
  initialMode,
  initialResolved,
  initialUserId,
}: {
  children: React.ReactNode;
  initialMode: ThemeMode;
  initialResolved: ResolvedTheme;
  initialUserId?: string | null;
}) {
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("dark");
  const [routeOverride, setRouteOverride] = useState<ResolvedTheme | null>(null);
  const [crossFadeKey, setCrossFadeKey] = useState(0);

  // Read system media query and localStorage on mount without causing layout shift
  useEffect(() => {
    setSystemTheme(resolveSystemTheme());
    const stored = window.localStorage.getItem(THEME_LS_KEY) as ThemeMode | null;
    if (stored && ["dark", "light", "high-contrast", "auto"].includes(stored)) {
      setModeState(stored);
    }

    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => setSystemTheme(mq.matches ? "light" : "dark");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sync per-user DB preference when authenticated
  useEffect(() => {
    if (!initialUserId) return;
    let active = true;
    fetch("/api/user/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { theme?: ThemeMode } | null) => {
        if (active && data?.theme) {
          setModeState(data.theme);
          window.localStorage.setItem(THEME_LS_KEY, data.theme);
          document.cookie = `${THEME_COOKIE_NAME}=${data.theme}; path=/; max-age=31536000; SameSite=Lax`;
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialUserId]);

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (routeOverride) return routeOverride;
    if (mode === "auto") return systemTheme;
    return mode;
  }, [mode, routeOverride, systemTheme]);

  useEffect(() => {
    applyHtmlClass(resolvedTheme);
    void loadThemeChunk(resolvedTheme);
  }, [resolvedTheme]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    setCrossFadeKey((k) => k + 1);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_LS_KEY, next);
      document.cookie = `${THEME_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
      void fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      }).catch(() => undefined);
    }
  }, []);

  const value = useMemo(
    () => ({
      mode,
      resolvedTheme: resolvedTheme ?? initialResolved,
      routeOverride,
      setMode,
      setRouteOverride,
    }),
    [mode, resolvedTheme, initialResolved, routeOverride, setMode]
  );

  return (
    <ThemeContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait">
          <motion.div
            key={crossFadeKey}
            initial={crossFadeKey === 0 ? false : { opacity: 0.92 }}
            animate={{ opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
