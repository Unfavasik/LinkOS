/**
 * Centralized client-side error reporter.
 * Ensures caught exceptions are never silently swallowed without diagnostics.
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

  if (extra && Object.keys(extra).length > 0) {
    console.error(`[LinkOS:${context}]`, message, error, extra);
  } else {
    console.error(`[LinkOS:${context}]`, message, error);
  }

  return message;
}
