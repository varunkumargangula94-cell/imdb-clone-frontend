import { describe, expect, it } from "vitest";
import {
  compareClocks,
  incrementClock,
  resolveWatchlistConflict,
} from "@/lib/watchlist/vector-clock";
import type { WatchlistItem } from "@/lib/watchlist/schema";

function makeItem(overrides: Partial<WatchlistItem>): WatchlistItem {
  return {
    movieId: 1,
    title: "Dune: Part Two",
    image: "https://images.unsplash.com/photo-1534809027769-b00d750a6bac",
    rating: 8.8,
    year: 2024,
    genre: ["Sci-Fi"],
    priority: "normal",
    deleted: false,
    updatedAt: 1000,
    deviceId: "dev-a",
    vectorClock: { "dev-a": 1 },
    ...overrides,
  };
}

describe("Watchlist Vector-Clock & LWW Conflict Resolution", () => {
  it("detects causal dominance when one clock strictly succeeds another", () => {
    const base = { "dev-a": 1 };
    const next = incrementClock(base, "dev-a");
    expect(compareClocks(next, base)).toBe("after");
    expect(compareClocks(base, next)).toBe("before");

    const local = makeItem({ vectorClock: next, priority: "high", updatedAt: 2000 });
    const remote = makeItem({ vectorClock: base, priority: "low", updatedAt: 1000 });
    const res = resolveWatchlistConflict(local, remote);

    expect(res.conflictDetected).toBe(false);
    expect(res.resolutionStrategy).toBe("causal-after");
    expect(res.winner.priority).toBe("high");
    expect(res.winner.vectorClock).toEqual({ "dev-a": 2 });
  });

  it("resolves concurrent multi-tab edits deterministically via LWW while merging clocks", () => {
    const tabA = makeItem({
      deviceId: "tab-a",
      vectorClock: { "tab-a": 1 },
      updatedAt: 1000,
      note: "Watch Friday",
    });
    const tabB = makeItem({
      deviceId: "tab-b",
      vectorClock: { "tab-b": 1 },
      updatedAt: 1500,
      note: "Watch Tonight",
    });

    expect(compareClocks(tabA.vectorClock, tabB.vectorClock)).toBe("concurrent");
    const res = resolveWatchlistConflict(tabA, tabB);
    expect(res.conflictDetected).toBe(true);
    expect(res.resolutionStrategy).toBe("lww-tiebreak");
    expect(res.winner.note).toBe("Watch Tonight");
    expect(res.winner.vectorClock).toEqual({ "tab-a": 1, "tab-b": 1 });
  });
});
