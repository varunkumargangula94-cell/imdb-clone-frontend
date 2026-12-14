"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Heart, RotateCcw } from "lucide-react";
import { useWatchlist } from "./WatchlistProvider";

interface WatchlistToggleButtonProps {
  movie: {
    id: number;
    title: string;
    image: string;
    rating: number;
    year: number;
    genre?: string[];
  };
  compact?: boolean;
  simulateFailure?: boolean;
}

export function WatchlistToggleButton({
  movie,
  compact = false,
  simulateFailure = false,
}: WatchlistToggleButtonProps) {
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const [feedback, setFeedback] = useState<{
    message: string;
    canUndo: boolean;
    isError?: boolean;
  } | null>(null);

  const saved = isInWatchlist(movie.id);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const res = await toggleWatchlist(movie, { simulateFailure });
    if (res.rolledBack) {
      setFeedback({
        message: "Sync failed — rolled back",
        canUndo: false,
        isError: true,
      });
    } else {
      setFeedback({
        message: res.added ? "Added to Watchlist" : "Removed",
        canUndo: true,
      });
    }
    setTimeout(() => setFeedback(null), 3200);
  };

  const handleUndo = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFeedback(null);
    await toggleWatchlist(movie);
  };

  return (
    <div className="inline-flex flex-col items-start gap-2">
      <motion.button
        type="button"
        onClick={handleToggle}
        whileTap={{ scale: 0.93 }}
        whileHover={{ scale: 1.02 }}
        transition={{ type: "spring", stiffness: 500, damping: 24 }}
        aria-pressed={saved}
        aria-label={
          saved
            ? `Remove ${movie.title} from watchlist`
            : `Add ${movie.title} to watchlist`
        }
        data-testid={`watchlist-toggle-${movie.id}`}
        className={`inline-flex items-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${
          compact ? "px-3 py-1.5 text-sm" : "px-6 py-3"
        } ${
          saved
            ? "bg-yellow-500 text-black hover:bg-yellow-400"
            : "bg-zinc-800/90 text-white hover:bg-zinc-700 border border-zinc-700"
        }`}
      >
        <motion.span
          key={saved ? "saved" : "unsaved"}
          initial={{ scale: 0.6, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 18 }}
          className="inline-flex items-center"
        >
          {saved ? (
            <Check className="w-4 h-4 stroke-[2.5]" />
          ) : (
            <Heart className="w-4 h-4" />
          )}
        </motion.span>
        <span>{saved ? "In Watchlist" : "Add to Watchlist"}</span>
      </motion.button>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-xs font-medium ${
              feedback.isError
                ? "bg-red-950/90 text-red-200 border border-red-700"
                : "bg-zinc-900 text-zinc-100 border border-zinc-700"
            }`}
          >
            <span>{feedback.message}</span>
            {feedback.canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1 text-yellow-400 hover:text-yellow-300 underline"
              >
                <RotateCcw className="w-3 h-3" />
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
