interface CacheEntry<T> {
  value: T;
  etag: string;
  expiresAt: number;
  staleUntil: number;
}

/**
 * Request coalescing cache:
 * - Deduplicates concurrent in-flight requests for the same key.
 * - Tracks ETags and stale-while-revalidate windows.
 */
export class RequestCoalescer {
  private inFlight = new Map<string, Promise<unknown>>();
  private cache = new Map<string, CacheEntry<unknown>>();
  private stats = { hits: 0, misses: 0, coalesced: 0 };

  getStats() {
    return { ...this.stats, entries: this.cache.size, inFlight: this.inFlight.size };
  }

  clear() {
    this.inFlight.clear();
    this.cache.clear();
  }

  getCached<T>(key: string): CacheEntry<T> | undefined {
    return this.cache.get(key) as CacheEntry<T> | undefined;
  }

  async run<T>(
    key: string,
    fetcher: (previousEtag?: string) => Promise<{ data: T; etag?: string; notModified?: boolean }>,
    options: { ttlMs?: number; staleMs?: number } = {}
  ): Promise<{ data: T; etag: string; cacheStatus: "HIT" | "STALE" | "MISS" | "COALESCED" }> {
    const ttlMs = options.ttlMs ?? 30_000;
    const staleMs = options.staleMs ?? 120_000;
    const now = Date.now();
    const existing = this.cache.get(key) as CacheEntry<T> | undefined;

    if (existing && now < existing.expiresAt) {
      this.stats.hits += 1;
      return { data: existing.value, etag: existing.etag, cacheStatus: "HIT" };
    }

    const active = this.inFlight.get(key) as Promise<{ data: T; etag: string }> | undefined;
    if (active) {
      this.stats.coalesced += 1;
      const res = await active;
      return { data: res.data, etag: res.etag, cacheStatus: "COALESCED" };
    }

    // If within SWR window, serve stale immediately while revalidating in background
    if (existing && now < existing.staleUntil) {
      this.stats.hits += 1;
      void this.revalidate(key, fetcher, existing, ttlMs, staleMs).catch(() => undefined);
      return { data: existing.value, etag: existing.etag, cacheStatus: "STALE" };
    }

    this.stats.misses += 1;
    const res = await this.revalidate(key, fetcher, existing, ttlMs, staleMs);
    return { data: res.data, etag: res.etag, cacheStatus: "MISS" };
  }

  private async revalidate<T>(
    key: string,
    fetcher: (previousEtag?: string) => Promise<{ data: T; etag?: string; notModified?: boolean }>,
    existing: CacheEntry<T> | undefined,
    ttlMs: number,
    staleMs: number
  ): Promise<{ data: T; etag: string }> {
    const promise = (async () => {
      const result = await fetcher(existing?.etag);
      const now = Date.now();
      if (result.notModified && existing) {
        const refreshed: CacheEntry<T> = {
          value: existing.value,
          etag: existing.etag,
          expiresAt: now + ttlMs,
          staleUntil: now + ttlMs + staleMs,
        };
        this.cache.set(key, refreshed);
        return { data: existing.value, etag: existing.etag };
      }
      const etag =
        result.etag ??
        `"${computeSimpleHash(JSON.stringify(result.data))}"`;
      const entry: CacheEntry<T> = {
        value: result.data,
        etag,
        expiresAt: now + ttlMs,
        staleUntil: now + ttlMs + staleMs,
      };
      this.cache.set(key, entry);
      return { data: result.data, etag };
    })();

    this.inFlight.set(key, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(key);
    }
  }
}

export function computeSimpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export const globalCoalescer = new RequestCoalescer();
