export interface TokenBucketOptions {
  capacity: number;
  refillPerSecond: number;
  now?: () => number;
}

export class RateLimitExceededError extends Error {
  public readonly retryAfterMs: number;
  constructor(retryAfterMs: number) {
    super(`Client token bucket exhausted; retry after ${retryAfterMs}ms`);
    this.name = "RateLimitExceededError";
    this.retryAfterMs = retryAfterMs;
  }
}

export class TokenBucket {
  private tokens: number;
  private lastRefill: number;
  private readonly capacity: number;
  private readonly refillPerSecond: number;
  private readonly now: () => number;

  constructor(options: TokenBucketOptions) {
    this.capacity = options.capacity;
    this.refillPerSecond = options.refillPerSecond;
    this.now = options.now ?? (() => Date.now());
    this.tokens = options.capacity;
    this.lastRefill = this.now();
  }

  private refill(): void {
    const current = this.now();
    const elapsedSec = Math.max(0, (current - this.lastRefill) / 1000);
    if (elapsedSec > 0) {
      this.tokens = Math.min(
        this.capacity,
        this.tokens + elapsedSec * this.refillPerSecond
      );
      this.lastRefill = current;
    }
  }

  availableTokens(): number {
    this.refill();
    return this.tokens;
  }

  tryConsume(cost = 1): { allowed: boolean; waitMs: number } {
    this.refill();
    if (this.tokens >= cost) {
      this.tokens -= cost;
      return { allowed: true, waitMs: 0 };
    }
    const deficit = cost - this.tokens;
    const waitMs = Math.ceil((deficit / this.refillPerSecond) * 1000);
    return { allowed: false, waitMs };
  }

  async acquire(cost = 1, maxWaitMs = 2500): Promise<void> {
    const check = this.tryConsume(cost);
    if (check.allowed) return;
    if (check.waitMs > maxWaitMs) {
      throw new RateLimitExceededError(check.waitMs);
    }
    await new Promise<void>((resolve) => setTimeout(resolve, check.waitMs));
    const afterWait = this.tryConsume(cost);
    if (!afterWait.allowed) {
      throw new RateLimitExceededError(afterWait.waitMs);
    }
  }
}
