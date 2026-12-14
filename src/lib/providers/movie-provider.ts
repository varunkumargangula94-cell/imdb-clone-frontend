import { db } from "@/lib/data/store";
import type { ActorRecord, MovieRecord } from "@/lib/data/seed";
import { getCircuitBreaker } from "@/lib/resilience/circuit-breaker";
import { globalCoalescer } from "@/lib/resilience/coalesce";
import {
  HttpStatusError,
  withExponentialBackoff,
} from "@/lib/resilience/retry";
import { TokenBucket } from "@/lib/resilience/token-bucket";
import { getOrSetServerCache } from "@/lib/cache/server-cache";
import { recordTelemetry } from "@/lib/telemetry/tracker";

export interface CatalogPageParams {
  cursor?: string | null;
  limit?: number;
  sort?: "trending" | "top-rated" | "coming-soon" | "year";
  genre?: string | null;
  search?: string | null;
  since?: number | null;
  simulateFault?: "429" | "500" | null;
}

export interface CatalogPageResult {
  items: MovieRecord[];
  nextCursor: string | null;
  total: number;
  provider: "tmdb" | "omdb" | "mock-catalog";
  cacheSource: string;
  degraded: boolean;
  serverTimestamp: number;
}

export interface MovieDataProvider {
  name: "tmdb" | "omdb" | "mock-catalog";
  fetchCatalog(params: CatalogPageParams): Promise<CatalogPageResult>;
  fetchMovieById(
    id: number,
    options?: { simulateFault?: boolean }
  ): Promise<{
    movie: MovieRecord | null;
    adjacent: MovieRecord[];
    degraded: boolean;
    etag: string;
  }>;
  fetchActorById(id: number): Promise<ActorRecord | null>;
}

// Shared token bucket for external provider quota protection
export const providerTokenBucket = new TokenBucket({
  capacity: 40,
  refillPerSecond: 15,
});

const tmdbBreaker = getCircuitBreaker({
  name: "tmdb-upstream",
  failureThreshold: 3,
  resetTimeoutMs: 12_000,
});

const movieDetailBreaker = getCircuitBreaker({
  name: "movie-details-upstream",
  failureThreshold: 2,
  resetTimeoutMs: 10_000,
});

async function fetchTmdbSearch(query: string): Promise<MovieRecord[] | null> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return null;

  await providerTokenBucket.acquire(1, 1500);
  return withExponentialBackoff(async () => {
    const url = query
      ? `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&query=${encodeURIComponent(
          query
        )}`
      : `https://api.themoviedb.org/3/trending/movie/week?api_key=${apiKey}`;

    const res = await fetch(url, { next: { revalidate: 120, tags: ["catalog"] } });
    if (res.status === 429 || res.status >= 500) {
      const retryAfter = Number(res.headers.get("retry-after") || "1") * 1000;
      throw new HttpStatusError(res.status, `TMDb HTTP ${res.status}`, retryAfter);
    }
    if (!res.ok) return null;
    const json = (await res.json()) as {
      results?: Array<{
        id: number;
        title: string;
        vote_average: number;
        release_date?: string;
        overview?: string;
        poster_path?: string;
        backdrop_path?: string;
      }>;
    };

    return (json.results ?? []).slice(0, 12).map((m) => ({
      id: m.id,
      title: m.title,
      alternateTitles: { en: m.title },
      rating: Number((m.vote_average || 7.5).toFixed(1)),
      year: m.release_date ? Number(m.release_date.slice(0, 4)) || 2024 : 2024,
      duration: "130 min",
      genre: ["Featured"],
      director: "TMDb Verified",
      description: m.overview || "Synopsis available on TMDb.",
      image: m.poster_path
        ? `https://image.tmdb.org/t/p/w780${m.poster_path}`
        : db.movies[0].image,
      backdrop: m.backdrop_path
        ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}`
        : db.movies[0].backdrop,
      cast: [],
      trailer: db.movies[0].trailer,
      mediaGallery: [],
      awards: [],
      boxOffice: "N/A",
      language: "English",
      productionCompany: "TMDb Catalog",
      releaseDate: m.release_date || "2024-01-01",
      metacriticScore: 78,
      rottenTomatoesScore: 86,
      votes: "120K",
      trending: true,
      updatedAt: Date.now(),
      published: true,
    }));
  });
}

async function fetchOmdbEnrichment(title: string): Promise<{ imdbRating?: string } | null> {
  const omdbKey = process.env.OMDB_API_KEY;
  if (!omdbKey) return null;
  try {
    await providerTokenBucket.acquire(1, 1000);
    const res = await fetch(
      `https://www.omdbapi.com/?apikey=${omdbKey}&t=${encodeURIComponent(title)}`
    );
    if (!res.ok) return null;
    return (await res.json()) as { imdbRating?: string };
  } catch {
    return null;
  }
}

export function buildStaticFallbackMovie(id: number): MovieRecord {
  const base = db.movies.find((m) => m.id === id) ?? db.movies[0];
  return {
    ...base,
    description: `${base.description} (Static degraded-mode snapshot active while upstream recovers.)`,
  };
}

export const unifiedMovieProvider: MovieDataProvider = {
  name: process.env.TMDB_API_KEY ? "tmdb" : "mock-catalog",

  async fetchCatalog(params: CatalogPageParams): Promise<CatalogPageResult> {
    const started = performance.now();
    const limit = Math.min(20, Math.max(1, params.limit ?? 6));
    const offset = params.cursor ? Math.max(0, Number(params.cursor) || 0) : 0;
    const cacheKey = `catalog:${JSON.stringify({ ...params, simulateFault: undefined })}`;

    const filterMockCatalog = (): CatalogPageResult => {
      let list = [...db.movies];
      if (params.since) {
        list = list.filter((m) => m.updatedAt >= params.since!);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.director.toLowerCase().includes(q) ||
            m.genre.some((g) => g.toLowerCase().includes(q))
        );
      }
      if (params.genre && params.genre !== "All") {
        list = list.filter((m) => m.genre.includes(params.genre!));
      }
      if (params.sort === "top-rated") {
        list.sort((a, b) => b.rating - a.rating);
      } else if (params.sort === "coming-soon") {
        list = list.filter((m) => m.comingSoon || m.year >= 2024);
      } else if (params.sort === "year") {
        list.sort((a, b) => b.year - a.year);
      } else {
        list.sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0) || b.rating - a.rating);
      }

      const slice = list.slice(offset, offset + limit);
      const nextCursor = offset + limit < list.length ? String(offset + limit) : null;
      return {
        items: slice,
        nextCursor,
        total: list.length,
        provider: "mock-catalog",
        cacheSource: "origin",
        degraded: false,
        serverTimestamp: Date.now(),
      };
    };

    try {
      const result = await tmdbBreaker.execute(
        async () => {
          if (params.simulateFault === "429") {
            throw new HttpStatusError(429, "Simulated 429 burst", 150);
          }
          if (params.simulateFault === "500") {
            throw new HttpStatusError(500, "Simulated 500 upstream outage");
          }

          await providerTokenBucket.acquire(1, 1500);

          const cached = await getOrSetServerCache(
            cacheKey,
            ["catalog", params.sort ?? "all"],
            60,
            async () => {
              if (process.env.TMDB_API_KEY) {
                const tmdbItems = await fetchTmdbSearch(params.search ?? "");
                if (tmdbItems && tmdbItems.length > 0) {
                  return {
                    items: tmdbItems.slice(offset, offset + limit),
                    nextCursor:
                      offset + limit < tmdbItems.length
                        ? String(offset + limit)
                        : null,
                    total: tmdbItems.length,
                    provider: "tmdb" as const,
                    cacheSource: "origin",
                    degraded: false,
                    serverTimestamp: Date.now(),
                  };
                }
              }
              return filterMockCatalog();
            }
          );

          return {
            ...cached.data,
            cacheSource: cached.source,
          };
        },
        () => {
          const fallback = filterMockCatalog();
          return {
            ...fallback,
            degraded: true,
            cacheSource: "circuit-fallback",
          };
        }
      );

      recordTelemetry({
        kind: "request",
        name: "provider.fetchCatalog",
        durationMs: Math.round(performance.now() - started),
        status: result.degraded ? 503 : 200,
        meta: { provider: result.provider, cacheSource: result.cacheSource },
      });

      return result;
    } catch (err) {
      recordTelemetry({
        kind: "error",
        name: "provider.fetchCatalog.error",
        durationMs: Math.round(performance.now() - started),
        meta: { message: err instanceof Error ? err.message : "unknown" },
      });
      return {
        ...filterMockCatalog(),
        degraded: true,
        cacheSource: "error-fallback",
      };
    }
  },

  async fetchMovieById(id: number, options?: { simulateFault?: boolean }) {
    const coalesced = await globalCoalescer.run(
      `movie:${id}:${options?.simulateFault ? "fault" : "ok"}`,
      async () => {
        const data = await movieDetailBreaker.execute(
          async () => {
            return withExponentialBackoff(
              async () => {
                if (options?.simulateFault) {
                  throw new HttpStatusError(503, "Simulated upstream failure");
                }
                const movie = db.movies.find((m) => m.id === id) ?? null;
                if (movie && process.env.OMDB_API_KEY) {
                  await fetchOmdbEnrichment(movie.title);
                }
                const idx = db.movies.findIndex((m) => m.id === id);
                const adjacent: MovieRecord[] = [];
                if (idx >= 0) {
                  if (idx > 0) adjacent.push(db.movies[idx - 1]);
                  if (idx < db.movies.length - 1) adjacent.push(db.movies[idx + 1]);
                }
                return { movie, adjacent, degraded: false };
              },
              { maxAttempts: 3, baseDelayMs: 60, maxDelayMs: 300 }
            );
          },
          () => ({
            movie: buildStaticFallbackMovie(id),
            adjacent: db.movies.filter((m) => m.id !== id).slice(0, 2),
            degraded: true,
          })
        );
        return { data };
      },
      { ttlMs: 30_000, staleMs: 180_000 }
    );

    return {
      ...coalesced.data,
      etag: coalesced.etag,
    };
  },

  async fetchActorById(id: number): Promise<ActorRecord | null> {
    const cached = await getOrSetServerCache(
      `actor:${id}`,
      ["actors", `actor-${id}`],
      120,
      async () => db.actors.find((a) => a.id === id) ?? db.actors[0] ?? null
    );
    return cached.data;
  },
};
