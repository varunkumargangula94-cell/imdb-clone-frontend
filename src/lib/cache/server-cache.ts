import { revalidateTag } from "next/cache";

interface TaggedEntry<T> {
  value: T;
  tags: string[];
  expiresAt: number;
}

const memoryStore = new Map<string, TaggedEntry<unknown>>();
const tagIndex = new Map<string, Set<string>>();

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

async function upstashGet<T>(key: string): Promise<T | null> {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) return null;
  try {
    const res = await fetch(`${UPSTASH_URL}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result: string | null };
    return json.result ? (JSON.parse(json.result) as T) : null;
  } catch {
    return null;
  }
}

async function upstashSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) return;
  try {
    await fetch(
      `${UPSTASH_URL}/set/${encodeURIComponent(key)}/${encodeURIComponent(
        JSON.stringify(value)
      )}/EX/${ttlSeconds}`,
      {
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
        cache: "no-store",
      }
    );
  } catch {
    // Graceful fallback to local memory cache
  }
}

export async function getOrSetServerCache<T>(
  key: string,
  tags: string[],
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<{ data: T; source: "upstash" | "memory" | "origin" }> {
  const remote = await upstashGet<T>(key);
  if (remote !== null) {
    return { data: remote, source: "upstash" };
  }

  const now = Date.now();
  const local = memoryStore.get(key) as TaggedEntry<T> | undefined;
  if (local && now < local.expiresAt) {
    return { data: local.value, source: "memory" };
  }

  const fresh = await loader();
  memoryStore.set(key, {
    value: fresh,
    tags,
    expiresAt: now + ttlSeconds * 1000,
  });
  for (const tag of tags) {
    let keys = tagIndex.get(tag);
    if (!keys) {
      keys = new Set();
      tagIndex.set(tag, keys);
    }
    keys.add(key);
  }
  await upstashSet(key, fresh, ttlSeconds);
  return { data: fresh, source: "origin" };
}

export function invalidateServerCacheTag(tag: string): number {
  const keys = tagIndex.get(tag);
  let cleared = 0;
  if (keys) {
    for (const k of keys) {
      if (memoryStore.delete(k)) cleared += 1;
    }
    tagIndex.delete(tag);
  }
  try {
    revalidateTag(tag);
  } catch {
    // Outside Next.js request lifecycle (e.g. unit test)
  }
  return cleared;
}

export function getServerCacheStats() {
  return {
    backend: UPSTASH_URL && UPSTASH_TOKEN ? "upstash+memory" : "memory+next-tags",
    entries: memoryStore.size,
    tags: Array.from(tagIndex.keys()),
  };
}
