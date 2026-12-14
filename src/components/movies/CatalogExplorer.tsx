"use client";

import React, { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { AlertTriangle, RefreshCw, SlidersHorizontal } from "lucide-react";
import type { CatalogPageResult } from "@/lib/providers/movie-provider";
import { MovieCard } from "@/components/movies/MovieCard";

interface CatalogExplorerProps {
  initialPage: CatalogPageResult;
  initialSort?: "trending" | "top-rated" | "coming-soon" | "year";
  initialSearch?: string;
}

class CatalogErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 rounded-2xl bg-red-950/50 border border-red-700 text-red-200 space-y-3">
          <div className="font-semibold">Catalog stream encountered an error</div>
          <p className="text-xs">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: "" });
              this.props.onReset();
            }}
            className="px-3 py-1.5 rounded-lg bg-red-800 text-white text-xs font-semibold"
          >
            Retry Catalog
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function CatalogExplorer({
  initialPage,
  initialSort = "trending",
  initialSearch = "",
}: CatalogExplorerProps) {
  const [sort, setSort] = useState(initialSort);
  const [genre, setGenre] = useState("All");
  const [search, setSearch] = useState(initialSearch);
  const [faultMode, setFaultMode] = useState<"" | "429" | "500">("");

  const query = useInfiniteQuery({
    queryKey: ["catalog", sort, genre, search, faultMode],
    initialPageParam: null as string | null,
    initialData:
      sort === initialSort && genre === "All" && search === initialSearch && !faultMode
        ? { pages: [initialPage], pageParams: [null] }
        : undefined,
    queryFn: async ({ pageParam }) => {
      const qs = new URLSearchParams({
        limit: "6",
        sort,
      });
      if (pageParam) qs.set("cursor", pageParam);
      if (genre !== "All") qs.set("genre", genre);
      if (search.trim()) qs.set("search", search.trim());
      if (faultMode) qs.set("fault", faultMode);

      const res = await fetch(`/api/catalog?${qs.toString()}`);
      if (!res.ok) {
        throw new Error(`Catalog HTTP ${res.status}`);
      }
      return (await res.json()) as CatalogPageResult;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const pages = query.data?.pages ?? [];
  const allMovies = pages.flatMap((p) => p.items);
  const latestMeta = pages[pages.length - 1];

  return (
    <CatalogErrorBoundary onReset={() => void query.refetch()}>
      <div className="space-y-6">
        {/* Filter & Resilience Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-3">
            <SlidersHorizontal className="w-4 h-4 text-[var(--accent)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter catalog..."
              aria-label="Filter catalog"
              className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-sm"
            />
            <select
              aria-label="Sort catalog"
              value={sort}
              onChange={(e) =>
                setSort(
                  e.target.value as "trending" | "top-rated" | "coming-soon" | "year"
                )
              }
              className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-sm"
            >
              <option value="trending">Trending</option>
              <option value="top-rated">Top Rated</option>
              <option value="coming-soon">Coming Soon</option>
              <option value="year">Newest Year</option>
            </select>
            <select
              aria-label="Filter genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-sm"
            >
              <option value="All">All Genres</option>
              <option value="Sci-Fi">Sci-Fi</option>
              <option value="Drama">Drama</option>
              <option value="Action">Action</option>
              <option value="Crime">Crime</option>
              <option value="Comedy">Comedy</option>
              <option value="History">History</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Simulate provider fault"
              value={faultMode}
              onChange={(e) => setFaultMode(e.target.value as "" | "429" | "500")}
              className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5"
            >
              <option value="">Provider: Healthy</option>
              <option value="429">Simulate 429 Burst</option>
              <option value="500">Simulate 500 Outage</option>
            </select>

            <button
              type="button"
              onClick={() => void query.refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${query.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {latestMeta && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
            <span>
              Provider: <strong>{latestMeta.provider}</strong>
            </span>
            <span>•</span>
            <span>
              Cache: <strong>{latestMeta.cacheSource}</strong>
            </span>
            {latestMeta.degraded && (
              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Circuit Breaker Fallback Active
              </span>
            )}
          </div>
        )}

        {query.isPending ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-96 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {allMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                id={movie.id}
                title={movie.title}
                rating={movie.rating}
                image={movie.image}
                year={movie.year}
                genre={movie.genre}
              />
            ))}
          </div>
        )}

        {query.hasNextPage && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
              className="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold text-sm hover:opacity-90 disabled:opacity-50"
            >
              {query.isFetchingNextPage
                ? "Loading next cursor..."
                : "Load More (Cursor Pagination)"}
            </button>
          </div>
        )}
      </div>
    </CatalogErrorBoundary>
  );
}
