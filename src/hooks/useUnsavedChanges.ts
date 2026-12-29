import { useEffect, useRef, useState } from 'react';

/**
 * Warns the user via the browser's `beforeunload` dialog when leaving
 * with unsaved changes.
 */
export function useUnsavedChanges(isDirty: boolean, message = 'You have unsaved changes. Leave anyway?') {
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return undefined;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, message]);
}

/**
 * Debounced auto-save hook that tracks saving status and last saved timestamp.
 */
export function useAutoSave<T>(
  value: T,
  onSave: (val: T) => Promise<void>,
  options: { enabled?: boolean; delayMs?: number } = {},
) {
  const enabled = options.enabled ?? true;
  const delayMs = options.delayMs ?? 1500;
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const firstRenderRef = useRef(true);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (!enabled) return undefined;
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return undefined;
    }

    setStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        await onSaveRef.current(value);
        setStatus('saved');
        setLastSavedAt(new Date().toISOString());
      } catch {
        setStatus('error');
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [value, enabled, delayMs]);

  return { status, lastSavedAt };
}
