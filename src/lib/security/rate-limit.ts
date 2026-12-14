interface RateLimitBucket {
  tokens: number;
  lastRefill: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, RateLimitBucket>();

export function checkServerRateLimit(
  key: string,
  options: { capacity?: number; refillPerSecond?: number } = {}
): RateLimitResult {
  const capacity = options.capacity ?? 20;
  const refillPerSecond = options.refillPerSecond ?? 2;
  const now = Date.now();

  const existing = buckets.get(key) ?? { tokens: capacity, lastRefill: now };
  const elapsedSec = Math.max(0, (now - existing.lastRefill) / 1000);
  const refilled = Math.min(capacity, existing.tokens + elapsedSec * refillPerSecond);

  if (refilled < 1) {
    const needed = 1 - refilled;
    const retryAfterSeconds = Math.max(1, Math.ceil(needed / refillPerSecond));
    buckets.set(key, { tokens: refilled, lastRefill: now });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  const nextTokens = refilled - 1;
  buckets.set(key, { tokens: nextTokens, lastRefill: now });
  return {
    allowed: true,
    remaining: Math.floor(nextTokens),
    retryAfterSeconds: 0,
  };
}

export function resetServerRateLimits(): void {
  buckets.clear();
}
