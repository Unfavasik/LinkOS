export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function defaultShouldRetry(error: unknown): boolean {
  if (isAbortError(error)) return false;
  if (error && typeof error === 'object' && 'status' in error) {
    const status = Number((error as { status?: unknown }).status);
    if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
      return false;
    }
  }
  return true;
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Executes an async operation with exponential backoff and full jitter.
 */
export async function retryWithBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
  const baseDelayMs = Math.max(50, options.baseDelayMs ?? 300);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 8000);
  const shouldRetry = options.shouldRetry ?? defaultShouldRetry;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (options.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !shouldRetry(error, attempt)) {
        throw error;
      }
      const exp = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      const jittered = Math.round(exp * (0.5 + Math.random() * 0.5));
      await sleepWithAbort(jittered, options.signal);
    }
  }

  throw lastError;
}

/**
 * Cancels any previous in-flight request when a newer request starts
 * so stale responses never overwrite fresher UI state.
 */
export function createLatestRequestController() {
  let current: AbortController | null = null;

  return {
    next(): AbortSignal {
      if (current) {
        current.abort();
      }
      current = new AbortController();
      return current.signal;
    },
    abort(): void {
      if (current) {
        current.abort();
        current = null;
      }
    },
  };
}

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  resetTimeoutMs?: number;
  now?: () => number;
}

export class CircuitOpenError extends Error {
  constructor(message = 'Service temporarily paused by circuit breaker') {
    super(message);
    this.name = 'CircuitOpenError';
  }
}

/**
 * Lightweight circuit breaker to stop cascading retries against a failing dependency.
 */
export function createCircuitBreaker(options: CircuitBreakerOptions = {}) {
  const failureThreshold = Math.max(1, options.failureThreshold ?? 5);
  const resetTimeoutMs = Math.max(100, options.resetTimeoutMs ?? 30_000);
  const now = options.now ?? (() => Date.now());

  let state: CircuitState = 'closed';
  let failures = 0;
  let openedAt = 0;

  function getState(): CircuitState {
    if (state === 'open' && now() - openedAt >= resetTimeoutMs) {
      state = 'half-open';
    }
    return state;
  }

  return {
    getState,
    getFailures(): number {
      return failures;
    },
    reset(): void {
      state = 'closed';
      failures = 0;
      openedAt = 0;
    },
    async execute<T>(fn: () => Promise<T>): Promise<T> {
      const current = getState();
      if (current === 'open') {
        throw new CircuitOpenError();
      }
      try {
        const result = await fn();
        state = 'closed';
        failures = 0;
        openedAt = 0;
        return result;
      } catch (err) {
        failures += 1;
        if (current === 'half-open' || failures >= failureThreshold) {
          state = 'open';
          openedAt = now();
        }
        throw err;
      }
    },
  };
}

/**
 * Coalesces concurrent calls with the same key into one in-flight promise
 * to prevent cache stampedes on cold misses or double-taps.
 */
export function createSingleflight() {
  const inFlight = new Map<string, Promise<unknown>>();

  return {
    run<T>(key: string, fn: () => Promise<T>): Promise<T> {
      const existing = inFlight.get(key);
      if (existing) return existing as Promise<T>;
      const task = fn().finally(() => {
        inFlight.delete(key);
      });
      inFlight.set(key, task);
      return task;
    },
    size(): number {
      return inFlight.size;
    },
  };
}
