const CHUNK_RELOAD_KEY = 'linkos_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('Loading chunk') ||
    message.includes('ChunkLoadError') ||
    message.includes('Unable to preload CSS')
  );
}

export function tryChunkReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
    const now = Date.now();
    if (!last || now - Number(last) > RELOAD_COOLDOWN_MS) {
      window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore sessionStorage access errors in restricted webviews
  }
  return false;
}

export function withChunkReload<T>(loader: () => Promise<T>): Promise<T> {
  return loader().catch((error) => {
    if (isChunkLoadError(error)) {
      tryChunkReloadOnce();
    }
    throw error;
  });
}
