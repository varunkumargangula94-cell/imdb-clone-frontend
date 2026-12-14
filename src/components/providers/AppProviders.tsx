"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useReportWebVitals } from "next/web-vitals";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import type { ResolvedTheme, ThemeMode } from "@/lib/theme/theme-tokens";
import { AuthProvider } from "@/components/auth/AuthProvider";
import type { SessionUser } from "@/lib/auth/session";
import { WatchlistProvider } from "@/components/watchlist/WatchlistProvider";

function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (typeof window === "undefined") return;
    const payload = JSON.stringify({
      kind: "web-vital",
      name: metric.name,
      value: Math.round(metric.value * 100) / 100,
      rating: metric.rating,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/telemetry", payload);
    } else {
      void fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  });
  return null;
}

export function AppProviders({
  children,
  initialThemeMode,
  initialResolvedTheme,
  initialUser,
}: {
  children: React.ReactNode;
  initialThemeMode: ThemeMode;
  initialResolvedTheme: ResolvedTheme;
  initialUser: SessionUser | null;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
            retry: 2,
          },
        },
      })
  );

  // Register Service Worker for offline Watchlist Background Sync
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialUser={initialUser}>
        <ThemeProvider
          initialMode={initialThemeMode}
          initialResolved={initialResolvedTheme}
          initialUserId={initialUser?.userId}
        >
          <WatchlistProvider>
            <WebVitalsReporter />
            {children}
          </WatchlistProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
