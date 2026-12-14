export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number, delayMs: number) => void;
  sleep?: (ms: number) => Promise<void>;
}

export class HttpStatusError extends Error {
  public readonly status: number;
  public readonly retryAfterMs?: number;

  constructor(status: number, message?: string, retryAfterMs?: number) {
    super(message ?? `HTTP error ${status}`);
    this.name = "HttpStatusError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof HttpStatusError) {
    return error.status === 429 || (error.status >= 500 && error.status < 600);
  }
  if (error instanceof Error) {
    return /network|timeout|fetch|econnreset|abort/i.test(error.message);
  }
  return false;
}

export function computeBackoffWithJitter(
  attempt: number,
  baseDelayMs = 150,
  maxDelayMs = 5000,
  randomFn: () => number = Math.random
): number {
  const exp = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt));
  // Full jitter: uniform random in [exp * 0.25, exp]
  return Math.round(exp * (0.25 + 0.75 * randomFn()));
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function withExponentialBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 4;
  const baseDelayMs = options.baseDelayMs ?? 120;
  const maxDelayMs = options.maxDelayMs ?? 4000;
  const shouldRetry = options.shouldRetry ?? isRetryableError;
  const sleep = options.sleep ?? defaultSleep;

  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts - 1 || !shouldRetry(error, attempt)) {
        throw error;
      }
      const headerDelay =
        error instanceof HttpStatusError && error.retryAfterMs
          ? Math.min(maxDelayMs, error.retryAfterMs)
          : undefined;
      const delayMs =
        headerDelay ?? computeBackoffWithJitter(attempt, baseDelayMs, maxDelayMs);
      options.onRetry?.(error, attempt + 1, delayMs);
      await sleep(delayMs);
    }
  }
  throw lastError;
}
