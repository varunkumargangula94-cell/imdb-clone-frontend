"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { WatchlistItem } from "@/lib/watchlist/schema";
import {
  getWatchlistRepository,
  type SyncStatus,
} from "@/lib/watchlist/repository";

interface WatchlistMovieInput {
  id: number;
  title: string;
  image: string;
  rating: number;
  year: number;
  genre?: string[];
}

interface WatchlistContextValue {
  items: WatchlistItem[];
  activeItems: WatchlistItem[];
  status: SyncStatus;
  announcement: string;
  isInWatchlist: (movieId: number) => boolean;
  toggleWatchlist: (
    movie: WatchlistMovieInput,
    options?: { simulateFailure?: boolean }
  ) => Promise<{ added: boolean; rolledBack: boolean; error?: string }>;
  updateMetadata: (
    movieId: number,
    patch: { note?: string; priority?: "low" | "normal" | "high" }
  ) => Promise<void>;
  syncNow: () => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextValue | null>(null);

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [status, setStatus] = useState<SyncStatus>({
    pendingCount: 0,
    lastSyncedAt: null,
    conflictsResolved: 0,
    lastError: null,
    isOffline: false,
  });

  useEffect(() => {
    const repo = getWatchlistRepository();
    const unsub = repo.subscribe((nextItems, nextStatus) => {
      setItems(nextItems);
      setStatus(nextStatus);
    });
    void repo.hydrate().then(({ items: initial, status: initialStatus }) => {
      setItems(initial);
      setStatus(initialStatus);
    });

    const swListener = (event: MessageEvent) => {
      if (event.data?.type === "sw-watchlist-synced" && Array.isArray(event.data.items)) {
        void repo.mergeIncomingItems(event.data.items as WatchlistItem[], true);
        setAnnouncement("Watchlist synced in background.");
      }
    };
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", swListener);
    }

    return () => {
      unsub();
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", swListener);
      }
    };
  }, []);

  const activeItems = useMemo(
    () => items.filter((item) => !item.deleted),
    [items]
  );

  const isInWatchlist = useCallback(
    (movieId: number) => activeItems.some((item) => item.movieId === movieId),
    [activeItems]
  );

  const toggleWatchlist = useCallback(
    async (
      movie: WatchlistMovieInput,
      options?: { simulateFailure?: boolean }
    ) => {
      const repo = getWatchlistRepository();
      const result = await repo.toggleItem(movie, options);
      if (result.rolledBack) {
        setAnnouncement(
          `Failed to update watchlist for ${movie.title}; changes rolled back.`
        );
      } else if (result.added) {
        setAnnouncement(`Added ${movie.title} to your watchlist.`);
      } else {
        setAnnouncement(`Removed ${movie.title} from your watchlist.`);
      }
      return {
        added: result.added,
        rolledBack: result.rolledBack,
        error: result.error,
      };
    },
    []
  );

  const updateMetadata = useCallback(
    async (
      movieId: number,
      patch: { note?: string; priority?: "low" | "normal" | "high" }
    ) => {
      await getWatchlistRepository().updateMetadata(movieId, patch);
      setAnnouncement("Watchlist item updated.");
    },
    []
  );

  const syncNow = useCallback(async () => {
    await getWatchlistRepository().syncWithServer();
    setAnnouncement("Watchlist synchronized.");
  }, []);

  return (
    <WatchlistContext.Provider
      value={{
        items,
        activeItems,
        status,
        announcement,
        isInWatchlist,
        toggleWatchlist,
        updateMetadata,
        syncNow,
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="watchlist-aria-live"
      >
        {announcement}
      </div>
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error("useWatchlist must be used inside WatchlistProvider");
  return ctx;
}
