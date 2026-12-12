type VolatileValue = string;

class VolatileStorage implements Storage {
  private readonly values = new Map<string, VolatileValue>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.has(key) ? this.values.get(key)! : null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, String(value));
  }
}

export const volatileStorage: Storage = new VolatileStorage();
export const volatileSessionStorage: Storage = new VolatileStorage();
export const supabaseAuthStorage: Storage =
  typeof window !== 'undefined' ? window.sessionStorage : new VolatileStorage();

/** Remove data left by older LinkOS builds. Nothing is written back to browser storage. */
export function clearPersistedBrowserStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.clear();
  } catch {
    // Storage can be blocked by privacy mode; volatile storage still works.
  }
}
