import {
  buildSeedReviews,
  SEED_ACTORS,
  SEED_MOVIES,
  type ActorRecord,
  type MovieRecord,
  type ReviewRecord,
} from "./seed";
import type { WatchlistItem } from "@/lib/watchlist/schema";
import { resolveWatchlistConflict } from "@/lib/watchlist/vector-clock";
import { computeWordDiff } from "@/lib/reviews/wilson";

export type ThemePreference = "dark" | "high-contrast" | "light" | "auto";

interface UserPreferences {
  theme: ThemePreference;
  locale: string;
  updatedAt: number;
}

interface IdempotencyEntry {
  review: ReviewRecord;
  expiresAt: number;
}

export type ReviewStreamInput =
  | { type: "created"; movieId: number; review: ReviewRecord }
  | { type: "updated"; movieId: number; review: ReviewRecord }
  | { type: "deleted"; movieId: number; reviewId: string }
  | { type: "voted"; movieId: number; review: ReviewRecord };

export type ReviewStreamEvent = ReviewStreamInput & { id: string; ts: number };

type StreamListener = (event: ReviewStreamEvent) => void;

interface GlobalStoreState {
  movies: MovieRecord[];
  actors: ActorRecord[];
  reviews: ReviewRecord[];
  watchlists: Map<string, Map<number, WatchlistItem>>;
  preferences: Map<string, UserPreferences>;
  idempotency: Map<string, IdempotencyEntry>;
  streamListeners: Map<number, Set<StreamListener>>;
  recentEvents: ReviewStreamEvent[];
}

const globalForStore = globalThis as unknown as {
  __moviedb_store__?: GlobalStoreState;
};

function initStore(): GlobalStoreState {
  if (!globalForStore.__moviedb_store__) {
    globalForStore.__moviedb_store__ = {
      movies: [...SEED_MOVIES],
      actors: [...SEED_ACTORS],
      reviews: buildSeedReviews(),
      watchlists: new Map(),
      preferences: new Map(),
      idempotency: new Map(),
      streamListeners: new Map(),
      recentEvents: [],
    };
  }
  return globalForStore.__moviedb_store__;
}

export const db = initStore();

export function emitReviewEvent(
  event: ReviewStreamInput
): ReviewStreamEvent {
  const fullEvent = {
    ...event,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
  } as ReviewStreamEvent;

  db.recentEvents.push(fullEvent);
  if (db.recentEvents.length > 200) {
    db.recentEvents.shift();
  }

  const listeners = db.streamListeners.get(event.movieId);
  if (listeners) {
    for (const listener of listeners) {
      try {
        listener(fullEvent);
      } catch {
        // Isolate slow/disconnected listeners
      }
    }
  }
  return fullEvent;
}

export function subscribeReviewStream(
  movieId: number,
  listener: StreamListener
): () => void {
  let set = db.streamListeners.get(movieId);
  if (!set) {
    set = new Set();
    db.streamListeners.set(movieId, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}

export function getEventsSince(
  movieId: number,
  lastEventId?: string | null
): ReviewStreamEvent[] {
  if (!lastEventId) return [];
  const idx = db.recentEvents.findIndex((e) => e.id === lastEventId);
  const slice = idx >= 0 ? db.recentEvents.slice(idx + 1) : [];
  return slice.filter((e) => e.movieId === movieId);
}

export function getUserWatchlistMap(userId: string): Map<number, WatchlistItem> {
  let userMap = db.watchlists.get(userId);
  if (!userMap) {
    userMap = new Map();
    db.watchlists.set(userId, userMap);
  }
  return userMap;
}

export function syncUserWatchlist(
  userId: string,
  incomingItems: WatchlistItem[]
): {
  items: WatchlistItem[];
  conflictsResolved: number;
} {
  const userMap = getUserWatchlistMap(userId);
  let conflictsResolved = 0;

  for (const incoming of incomingItems) {
    const existing = userMap.get(incoming.movieId);
    if (!existing) {
      userMap.set(incoming.movieId, incoming);
      continue;
    }
    const resolution = resolveWatchlistConflict(incoming, existing);
    if (resolution.conflictDetected) {
      conflictsResolved += 1;
    }
    userMap.set(incoming.movieId, resolution.winner);
  }

  return {
    items: Array.from(userMap.values()).sort((a, b) => b.updatedAt - a.updatedAt),
    conflictsResolved,
  };
}

export function getUserPreferences(userId: string): UserPreferences {
  return (
    db.preferences.get(userId) ?? {
      theme: "dark",
      locale: "en",
      updatedAt: 0,
    }
  );
}

export function setUserPreferences(
  userId: string,
  patch: Partial<UserPreferences>
): UserPreferences {
  const current = getUserPreferences(userId);
  const next: UserPreferences = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  db.preferences.set(userId, next);
  return next;
}

export function getIdempotentReview(key: string): ReviewRecord | null {
  const entry = db.idempotency.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    db.idempotency.delete(key);
    return null;
  }
  return entry.review;
}

export function setIdempotentReview(key: string, review: ReviewRecord): void {
  db.idempotency.set(key, {
    review,
    expiresAt: Date.now() + 1000 * 60 * 10,
  });
}

export function applyReviewEdit(
  review: ReviewRecord,
  patch: { title?: string; body?: string; rating?: number; spoiler?: boolean; summary?: string }
): ReviewRecord {
  const nextTitle = patch.title ?? review.title;
  const nextBody = patch.body ?? review.body;
  const diff = computeWordDiff(
    `${review.title}\n${review.body}`,
    `${nextTitle}\n${nextBody}`
  );
  const nextVersion = review.revisions.length + 1;
  review.revisions.unshift({
    version: nextVersion,
    editedAt: Date.now(),
    summary: patch.summary || `Edit #${nextVersion}`,
    diff,
  });
  review.title = nextTitle;
  review.body = nextBody;
  if (patch.rating !== undefined) review.rating = patch.rating;
  if (patch.spoiler !== undefined) review.spoiler = patch.spoiler;
  review.updatedAt = Date.now();
  return review;
}
