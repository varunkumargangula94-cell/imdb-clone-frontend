import { describe, expect, it, vi } from "vitest";
import { CircuitBreaker, CircuitOpenError } from "@/lib/resilience/circuit-breaker";
import {
  HttpStatusError,
  withExponentialBackoff,
} from "@/lib/resilience/retry";
import { TokenBucket, RateLimitExceededError } from "@/lib/resilience/token-bucket";
import { RequestCoalescer } from "@/lib/resilience/coalesce";

describe("Resilience: Token Bucket, 429/5xx Burst Backoff & Circuit Breaker", () => {
  it("retries 429/5xx bursts with exponential backoff and succeeds once upstream recovers", async () => {
    let calls = 0;
    const result = await withExponentialBackoff(
      async () => {
        calls += 1;
        if (calls === 1) throw new HttpStatusError(429, "Burst limit", 10);
        if (calls === 2) throw new HttpStatusError(503, "Transient 503");
        return { ok: true };
      },
      { maxAttempts: 4, baseDelayMs: 5, maxDelayMs: 20, sleep: async () => {} }
    );

    expect(calls).toBe(3);
    expect(result).toEqual({ ok: true });
  });

  it("opens circuit breaker after consecutive 5xx failures and serves static fallback", async () => {
    const breaker = new CircuitBreaker({
      name: "test-5xx-burst",
      failureThreshold: 2,
      resetTimeoutMs: 5000,
    });

    const failingFetch = async () => {
      throw new HttpStatusError(500, "Upstream down");
    };

    const r1 = await breaker.execute(failingFetch, () => ({ fallback: true }));
    expect(r1).toEqual({ fallback: true });
    expect(breaker.getState()).toBe("CLOSED");

    const r2 = await breaker.execute(failingFetch, () => ({ fallback: true }));
    expect(r2).toEqual({ fallback: true });
    expect(breaker.getState()).toBe("OPEN");

    // Next call short-circuits without invoking upstream
    const spy = vi.fn(async () => ({ fallback: false }));
    await expect(breaker.execute(spy)).rejects.toThrow(CircuitOpenError);
    expect(spy).not.toHaveBeenCalled();
  });

  it("enforces token bucket burst capacity and rejects when exhausted beyond wait budget", async () => {
    let now = 1000;
    const bucket = new TokenBucket({
      capacity: 3,
      refillPerSecond: 1,
      now: () => now,
    });

    expect(bucket.tryConsume(1).allowed).toBe(true);
    expect(bucket.tryConsume(1).allowed).toBe(true);
    expect(bucket.tryConsume(1).allowed).toBe(true);
    const fourth = bucket.tryConsume(1);
    expect(fourth.allowed).toBe(false);
    expect(fourth.waitMs).toBeGreaterThan(0);

    await expect(bucket.acquire(1, 100)).rejects.toThrow(RateLimitExceededError);

    now += 2000;
    expect(bucket.tryConsume(1).allowed).toBe(true);
  });

  it("coalesces concurrent identical API requests into one upstream call", async () => {
    const coalescer = new RequestCoalescer();
    let executions = 0;

    const fetcher = async () => {
      executions += 1;
      await new Promise((r) => setTimeout(r, 15));
      return { data: { id: 1, title: "Dune" } };
    };

    const [a, b, c] = await Promise.all([
      coalescer.run("movie:1", fetcher),
      coalescer.run("movie:1", fetcher),
      coalescer.run("movie:1", fetcher),
    ]);

    expect(executions).toBe(1);
    expect(a.data.title).toBe("Dune");
    expect(b.data.title).toBe("Dune");
    expect(c.data.title).toBe("Dune");
    expect(coalescer.getStats().coalesced).toBe(2);
  });
});
