import { useCallback, useEffect, useRef, useState } from 'react';
import { StorageService } from '../lib/storage';
import { normalizeAccountUsername, validateAccountUsername } from '../lib/accountUsername';

export type AccountUsernameAvailabilityStatus =
  | 'idle'
  | 'invalid'
  | 'checking'
  | 'available'
  | 'taken'
  | 'error';

type CachedAvailability = 'available' | 'taken';

type AvailabilityResult = {
  key: string;
  status: AccountUsernameAvailabilityStatus;
  message?: string;
};

export interface UseAccountUsernameAvailabilityOptions {
  enabled?: boolean;
  currentUsername?: string | null;
}

export const ACCOUNT_USERNAME_DEBOUNCE_MS = 350;

/**
 * Local-first account username availability check. Valid names are normalized
 * before any request; known results are cached for this mounted form instance.
 */
export function useAccountUsernameAvailability(
  rawUsername: string,
  options: UseAccountUsernameAvailabilityOptions = {},
) {
  const enabled = options.enabled ?? true;
  const validation = validateAccountUsername(rawUsername);
  const normalizedUsername = validation.clean;
  const currentUsername = normalizeAccountUsername(options.currentUsername || '');
  const requestKey = validation.ok ? normalizedUsername : `invalid:${rawUsername}`;

  const cacheRef = useRef<Map<string, CachedAvailability>>(new Map());
  const requestVersionRef = useRef(0);
  const latestRequestKeyRef = useRef(requestKey);
  const [result, setResult] = useState<AvailabilityResult>({ key: '', status: 'idle' });
  latestRequestKeyRef.current = requestKey;

  const recheck = useCallback(async (): Promise<boolean> => {
    if (!enabled || !rawUsername.trim() || !validation.ok) return false;
    if (currentUsername && normalizedUsername === currentUsername) return true;

    const requestVersion = ++requestVersionRef.current;
    const isCurrentRequest = () =>
      requestVersionRef.current === requestVersion && latestRequestKeyRef.current === requestKey;
    cacheRef.current.delete(normalizedUsername);
    setResult({ key: requestKey, status: 'checking' });

    try {
      const available = await StorageService.checkAccountUsernameAvailabilityFast(normalizedUsername, {
        currentUsername,
      });
      if (!isCurrentRequest()) return false;
      const status: CachedAvailability = available ? 'available' : 'taken';
      cacheRef.current.set(normalizedUsername, status);
      setResult({ key: requestKey, status });
      return available;
    } catch {
      if (isCurrentRequest()) {
        setResult({
          key: requestKey,
          status: 'error',
          message: 'Could not check this username. Check your connection and try again.',
        });
      }
      return false;
    }
  }, [currentUsername, enabled, normalizedUsername, rawUsername, requestKey, validation.ok]);

  useEffect(() => {
    const requestVersion = ++requestVersionRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const isCurrentRequest = () =>
      requestVersionRef.current === requestVersion && latestRequestKeyRef.current === requestKey;

    if (!enabled || !rawUsername.trim()) {
      setResult({ key: requestKey, status: 'idle' });
      return () => {
        if (requestVersionRef.current === requestVersion) requestVersionRef.current += 1;
      };
    }

    if (!validation.ok) {
      setResult({ key: requestKey, status: 'invalid', message: validation.error });
      return () => {
        if (requestVersionRef.current === requestVersion) requestVersionRef.current += 1;
      };
    }

    if (currentUsername && normalizedUsername === currentUsername) {
      cacheRef.current.set(normalizedUsername, 'available');
      setResult({ key: requestKey, status: 'available' });
      return () => {
        if (requestVersionRef.current === requestVersion) requestVersionRef.current += 1;
      };
    }

    const cached = cacheRef.current.get(normalizedUsername);
    if (cached) {
      setResult({ key: requestKey, status: cached });
      return () => {
        if (requestVersionRef.current === requestVersion) requestVersionRef.current += 1;
      };
    }

    setResult({ key: requestKey, status: 'checking' });
    timer = setTimeout(async () => {
      try {
        const available = await StorageService.checkAccountUsernameAvailabilityFast(normalizedUsername, {
          currentUsername,
        });
        if (!isCurrentRequest()) return;

        const status: CachedAvailability = available ? 'available' : 'taken';
        cacheRef.current.set(normalizedUsername, status);
        setResult({ key: requestKey, status });
      } catch {
        if (!isCurrentRequest()) return;
        setResult({
          key: requestKey,
          status: 'error',
          message: 'Could not check this username. Check your connection and try again.',
        });
      }
    }, ACCOUNT_USERNAME_DEBOUNCE_MS);

    return () => {
      if (timer !== undefined) clearTimeout(timer);
      if (requestVersionRef.current === requestVersion) requestVersionRef.current += 1;
    };
  }, [
    currentUsername,
    enabled,
    normalizedUsername,
    rawUsername,
    requestKey,
    validation.ok,
    validation.ok ? '' : validation.error,
  ]);

  let status: AccountUsernameAvailabilityStatus;
  if (!enabled || !rawUsername.trim()) {
    status = 'idle';
  } else if (!validation.ok) {
    status = 'invalid';
  } else if (currentUsername && normalizedUsername === currentUsername) {
    status = 'available';
  } else {
    status = cacheRef.current.get(normalizedUsername)
      ?? (result.key === requestKey ? result.status : 'checking');
  }

  const message = !validation.ok && rawUsername.trim()
    ? validation.error
    : result.key === requestKey && result.status === 'error'
      ? result.message
      : '';

  return { status, normalizedUsername, message, recheck };
}
