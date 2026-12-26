export interface ClientErrorRecord {
  id: string;
  context: string;
  message: string;
  stack?: string;
  url?: string;
  timestamp: string;
  extra?: Record<string, unknown>;
}

const MAX_RECENT_ERRORS = 25;
const recentErrors: ClientErrorRecord[] = [];

export function getRecentClientErrors(): readonly ClientErrorRecord[] {
  return recentErrors;
}

/**
 * Centralized client-side error reporter.
 * Buffers recent errors in memory, logs diagnostics to console, and optionally
 * forwards telemetry to VITE_ERROR_TRACKING_URL when configured.
 */
export function reportError(
  context: string,
  error: unknown,
  extra?: Record<string, unknown>,
): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unexpected error';
  const stack = error instanceof Error ? error.stack : undefined;

  const record: ClientErrorRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    context,
    message,
    stack,
    url: typeof window !== 'undefined' ? window.location.href : undefined,
    timestamp: new Date().toISOString(),
    extra,
  };

  recentErrors.unshift(record);
  if (recentErrors.length > MAX_RECENT_ERRORS) {
    recentErrors.length = MAX_RECENT_ERRORS;
  }

  if (extra && Object.keys(extra).length > 0) {
    console.error(`[LinkOS:${context}]`, message, error, extra);
  } else {
    console.error(`[LinkOS:${context}]`, message, error);
  }

  const endpoint = (import.meta.env.VITE_ERROR_TRACKING_URL as string | undefined)?.trim();
  if (endpoint && typeof window !== 'undefined') {
    try {
      const payload = JSON.stringify(record);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
      } else {
        void fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Never let telemetry throw inside error handling
    }
  }

  return message;
}
