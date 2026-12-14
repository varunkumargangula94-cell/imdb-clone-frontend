export type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold?: number;
  resetTimeoutMs?: number;
  halfOpenSuccessThreshold?: number;
}

export interface CircuitSnapshot {
  name: string;
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailureAt: number | null;
  openedAt: number | null;
}

export class CircuitOpenError extends Error {
  constructor(name: string) {
    super(`Circuit breaker "${name}" is OPEN; serving fallback.`);
    this.name = "CircuitOpenError";
  }
}

export class CircuitBreaker {
  private state: CircuitState = "CLOSED";
  private failures = 0;
  private halfOpenSuccesses = 0;
  private lastFailureAt: number | null = null;
  private openedAt: number | null = null;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  private readonly halfOpenSuccessThreshold: number;
  public readonly name: string;

  constructor(options: CircuitBreakerOptions) {
    this.name = options.name;
    this.failureThreshold = options.failureThreshold ?? 3;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 15_000;
    this.halfOpenSuccessThreshold = options.halfOpenSuccessThreshold ?? 1;
  }

  getState(): CircuitState {
    if (
      this.state === "OPEN" &&
      this.openedAt !== null &&
      Date.now() - this.openedAt >= this.resetTimeoutMs
    ) {
      this.state = "HALF_OPEN";
      this.halfOpenSuccesses = 0;
    }
    return this.state;
  }

  snapshot(): CircuitSnapshot {
    return {
      name: this.name,
      state: this.getState(),
      failures: this.failures,
      successes: this.halfOpenSuccesses,
      lastFailureAt: this.lastFailureAt,
      openedAt: this.openedAt,
    };
  }

  async execute<T>(fn: () => Promise<T>, fallback?: () => Promise<T> | T): Promise<T> {
    const current = this.getState();
    if (current === "OPEN") {
      if (fallback) return await fallback();
      throw new CircuitOpenError(this.name);
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      if (fallback) return await fallback();
      throw err;
    }
  }

  onSuccess(): void {
    if (this.state === "HALF_OPEN") {
      this.halfOpenSuccesses += 1;
      if (this.halfOpenSuccesses >= this.halfOpenSuccessThreshold) {
        this.reset();
      }
    } else {
      this.failures = 0;
    }
  }

  onFailure(): void {
    this.failures += 1;
    this.lastFailureAt = Date.now();
    if (this.state === "HALF_OPEN" || this.failures >= this.failureThreshold) {
      this.state = "OPEN";
      this.openedAt = Date.now();
    }
  }

  reset(): void {
    this.state = "CLOSED";
    this.failures = 0;
    this.halfOpenSuccesses = 0;
    this.openedAt = null;
  }
}

const registry = new Map<string, CircuitBreaker>();

export function getCircuitBreaker(options: CircuitBreakerOptions): CircuitBreaker {
  const existing = registry.get(options.name);
  if (existing) return existing;
  const created = new CircuitBreaker(options);
  registry.set(options.name, created);
  return created;
}

export function listCircuitSnapshots(): CircuitSnapshot[] {
  return Array.from(registry.values()).map((cb) => cb.snapshot());
}
