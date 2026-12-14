"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Bookmark,
  Cloud,
  CloudOff,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useWatchlist } from "@/components/watchlist/WatchlistProvider";
import { SEED_MOVIES } from "@/lib/data/seed";

export default function WatchlistPage() {
  const {
    activeItems,
    status,
    toggleWatchlist,
    updateMetadata,
    syncNow,
  } = useWatchlist();
  const [simulateFail, setSimulateFail] = useState(false);

  return (
    <main className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2.5">
            <Bookmark className="w-7 h-7 text-[var(--accent)]" />
            Conflict-Resilient Watchlist
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Offline-first LocalStorage + IndexedDB + BroadcastChannel cross-tab sync + Vector-Clock / LWW resolution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            data-testid="watchlist-sync-badge"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              status.isOffline
                ? "bg-amber-950/70 border-amber-600 text-amber-300"
                : "bg-emerald-950/60 border-emerald-700 text-emerald-300"
            }`}
          >
            {status.isOffline ? (
              <CloudOff className="w-3.5 h-3.5" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>
              {status.isOffline ? "Offline Queue Active" : "Online Synced"} (
              {status.pendingCount} pending)
            </span>
          </div>

          <button
            type="button"
            onClick={() => void syncNow()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Now
          </button>
        </div>
      </div>

      {/* Sync Diagnostics & Rollback Test Control */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          <div className="text-xs text-[var(--text-muted)]">Saved Movies</div>
          <div className="text-2xl font-bold mt-1" data-testid="watchlist-count">
            {activeItems.length}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          <div className="text-xs text-[var(--text-muted)]">
            Conflicts Resolved (Vector-Clock / LWW)
          </div>
          <div className="text-2xl font-bold mt-1" data-testid="conflicts-count">
            {status.conflictsResolved}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Rollback Fault Injection
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Force 500 on next toggle to test rollback
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Simulate server failure"
            checked={simulateFail}
            onChange={(e) => setSimulateFail(e.target.checked)}
            className="w-4 h-4 accent-yellow-500"
          />
        </div>
      </div>

      {status.lastError && (
        <div
          role="alert"
          data-testid="watchlist-error-banner"
          className="p-3 rounded-xl bg-amber-950/60 border border-amber-700 text-amber-200 text-sm"
        >
          {status.lastError}
        </div>
      )}

      {/* Quick Add Bar */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Quick Toggle Catalog Movies
        </h2>
        <div className="flex flex-wrap gap-2">
          {SEED_MOVIES.slice(0, 6).map((m) => {
            const saved = activeItems.some((i) => i.movieId === m.id);
            return (
              <button
                key={m.id}
                type="button"
                data-testid={`quick-watchlist-${m.id}`}
                onClick={() =>
                  void toggleWatchlist(m, { simulateFailure: simulateFail })
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  saved
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]"
                    : "bg-[var(--bg-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent)]"
                }`}
              >
                {saved ? "✓ " : "+ "}
                {m.title}
              </button>
            );
          })}
        </div>
      </section>

      {/* Watchlist Items */}
      {activeItems.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          <p className="text-[var(--text-muted)] mb-4">
            Your watchlist is empty. Add movies from the catalog or use Quick Toggle above.
          </p>
          <Link
            href="/movies"
            className="inline-block px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold text-sm"
          >
            Browse Movies
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence>
            {activeItems.map((item) => (
              <motion.div
                key={item.movieId}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                data-testid={`watchlist-card-${item.movieId}`}
                className="flex gap-4 p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-20 h-28 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/movie/${item.movieId}`}
                      className="font-semibold hover:text-[var(--accent)] truncate"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Remove ${item.title} from watchlist`}
                      onClick={() =>
                        void toggleWatchlist(
                          {
                            id: item.movieId,
                            title: item.title,
                            image: item.image,
                            rating: item.rating,
                            year: item.year,
                            genre: item.genre,
                          },
                          { simulateFailure: simulateFail }
                        )
                      }
                      className="text-[var(--text-muted)] hover:text-red-400 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[var(--text-muted)]">
                      {item.year} • ★ {item.rating}
                    </span>
                    <select
                      aria-label={`Priority for ${item.title}`}
                      value={item.priority}
                      onChange={(e) =>
                        void updateMetadata(item.movieId, {
                          priority: e.target.value as "low" | "normal" | "high",
                        })
                      }
                      className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-2 py-0.5 text-xs"
                    >
                      <option value="low">Low Priority</option>
                      <option value="normal">Normal Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    aria-label={`Note for ${item.title}`}
                    defaultValue={item.note ?? ""}
                    placeholder="Add personal note..."
                    onBlur={(e) =>
                      void updateMetadata(item.movieId, {
                        note: e.target.value,
                      })
                    }
                    className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1 text-xs"
                  />

                  <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                    VC: {JSON.stringify(item.vectorClock)}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </main>
  );
}
