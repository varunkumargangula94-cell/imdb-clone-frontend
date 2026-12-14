"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bookmark,
  Contrast,
  Film,
  LogIn,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useWatchlist } from "@/components/watchlist/WatchlistProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import type { ThemeMode } from "@/lib/theme/theme-tokens";

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const { mode, resolvedTheme, setMode, routeOverride } = useTheme();
  const { activeItems, status } = useWatchlist();
  const { user, signIn, signOut, isSigningIn } = useAuth();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/movies?search=${encodeURIComponent(searchQuery.trim())}`);
      setIsMenuOpen(false);
    }
  };

  const navItems = [
    { label: "Movies", path: "/movies" },
    { label: "Top Rated", path: "/top-rated" },
    { label: "Actors", path: "/actor/1" },
    { label: "Docs", path: "/docs" },
  ];

  const themeOrder: ThemeMode[] = ["dark", "high-contrast", "auto", "light"];
  const cycleTheme = () => {
    const idx = themeOrder.indexOf(mode);
    const next = themeOrder[(idx + 1) % themeOrder.length];
    setMode(next);
  };

  const themeIcon =
    mode === "high-contrast" ? (
      <Contrast className="w-4 h-4" />
    ) : mode === "auto" ? (
      <Monitor className="w-4 h-4" />
    ) : resolvedTheme === "light" ? (
      <Sun className="w-4 h-4" />
    ) : (
      <Moon className="w-4 h-4" />
    );

  return (
    <nav
      aria-label="Primary Navigation"
      className="bg-[var(--bg-secondary)]/90 backdrop-blur-md border-b border-[var(--border-subtle)] sticky top-0 z-50"
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 gap-3">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <Film className="w-7 h-7 text-[var(--accent)]" />
            <span className="text-xl font-bold tracking-tight">MovieDB</span>
          </Link>

          <div className="hidden lg:flex items-center gap-5 flex-1 justify-end">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4" />
              <input
                type="search"
                aria-label="Search movies"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies..."
                className="bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] pl-9 pr-4 py-1.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--accent)] w-56 text-sm"
              />
            </form>

            <div className="flex items-center gap-4 text-sm font-medium">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <Link
              href="/watchlist"
              data-testid="nav-watchlist-link"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-sm font-medium transition-colors"
            >
              <Bookmark className="w-4 h-4 text-[var(--accent)]" />
              <span>Watchlist</span>
              <span
                data-testid="nav-watchlist-count"
                className="px-1.5 py-0.5 text-xs rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] font-bold"
              >
                {activeItems.length}
              </span>
              {status.pendingCount > 0 && (
                <span
                  title="Pending offline sync"
                  className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"
                />
              )}
            </Link>

            <Link
              href="/telemetry"
              className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
              title="System Telemetry & Web Vitals"
              aria-label="Telemetry"
            >
              <Activity className="w-4 h-4 text-emerald-400" />
            </Link>

            <button
              type="button"
              onClick={cycleTheme}
              data-testid="theme-toggle-btn"
              title={
                routeOverride
                  ? `Theme locked to ${routeOverride} on this route (Preference: ${mode})`
                  : `Theme: ${mode} (Click to switch)`
              }
              aria-label={`Switch theme, current mode ${mode}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-medium"
            >
              {themeIcon}
              <span className="capitalize">{mode}</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() =>
                  void signIn({
                    name: "Alex Mercer",
                    email: "alex@moviedb.demo",
                    role: "user",
                  })
                }
                data-testid="demo-signin-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold text-xs hover:opacity-90"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <Link
              href="/watchlist"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold"
            >
              <Bookmark className="w-4 h-4 text-[var(--accent)]" />
              <span>{activeItems.length}</span>
            </Link>
            <button
              type="button"
              onClick={cycleTheme}
              aria-label="Switch theme"
              className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
            >
              {themeIcon}
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              onClick={() => setIsMenuOpen((prev) => !prev)}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="lg:hidden py-4 border-t border-[var(--border-subtle)] space-y-3">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies..."
                className="bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] pl-9 pr-4 py-2 rounded-xl w-full text-sm"
              />
            </form>
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  className="py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/watchlist"
                className="py-1.5 text-[var(--text-secondary)]"
                onClick={() => setIsMenuOpen(false)}
              >
                Watchlist ({activeItems.length})
              </Link>
              <Link
                href="/telemetry"
                className="py-1.5 text-[var(--text-secondary)]"
                onClick={() => setIsMenuOpen(false)}
              >
                Telemetry
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
