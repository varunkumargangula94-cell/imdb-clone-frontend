import type { VectorClock, WatchlistItem } from "./schema";

export type ClockRelation = "before" | "after" | "equal" | "concurrent";

export function incrementClock(clock: VectorClock, deviceId: string): VectorClock {
  return {
    ...clock,
    [deviceId]: (clock[deviceId] ?? 0) + 1,
  };
}

export function mergeClocks(a: VectorClock, b: VectorClock): VectorClock {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const merged: VectorClock = {};
  for (const k of keys) {
    merged[k] = Math.max(a[k] ?? 0, b[k] ?? 0);
  }
  return merged;
}

export function compareClocks(a: VectorClock, b: VectorClock): ClockRelation {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let aGreater = false;
  let bGreater = false;

  for (const k of keys) {
    const va = a[k] ?? 0;
    const vb = b[k] ?? 0;
    if (va > vb) aGreater = true;
    if (vb > va) bGreater = true;
  }

  if (!aGreater && !bGreater) return "equal";
  if (aGreater && !bGreater) return "after";
  if (!aGreater && bGreater) return "before";
  return "concurrent";
}

export interface WatchlistMergeResolution {
  winner: WatchlistItem;
  conflictDetected: boolean;
  resolutionStrategy: "causal-after" | "causal-before" | "equal" | "lww-tiebreak";
}

/**
 * Resolves two watchlist entries for the same movieId using:
 * 1. Vector-clock causal dominance (after/before)
 * 2. Last-Write-Wins (updatedAt, then deterministic deviceId tie-break) on concurrent edits
 * Always advances the merged vectorClock so subsequent syncs retain causal history.
 */
export function resolveWatchlistConflict(
  local: WatchlistItem,
  remote: WatchlistItem
): WatchlistMergeResolution {
  const relation = compareClocks(local.vectorClock, remote.vectorClock);
  const mergedClock = mergeClocks(local.vectorClock, remote.vectorClock);

  if (relation === "equal") {
    return {
      winner: { ...remote, vectorClock: mergedClock },
      conflictDetected: false,
      resolutionStrategy: "equal",
    };
  }

  if (relation === "after") {
    return {
      winner: { ...local, vectorClock: mergedClock },
      conflictDetected: false,
      resolutionStrategy: "causal-after",
    };
  }

  if (relation === "before") {
    return {
      winner: { ...remote, vectorClock: mergedClock },
      conflictDetected: false,
      resolutionStrategy: "causal-before",
    };
  }

  // Concurrent conflict: apply Last-Write-Wins (updatedAt, deterministic deviceId tiebreak)
  const localWins =
    local.updatedAt > remote.updatedAt ||
    (local.updatedAt === remote.updatedAt && local.deviceId >= remote.deviceId);

  return {
    winner: {
      ...(localWins ? local : remote),
      vectorClock: mergedClock,
    },
    conflictDetected: true,
    resolutionStrategy: "lww-tiebreak",
  };
}
