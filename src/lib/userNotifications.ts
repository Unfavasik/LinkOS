/**
 * User-facing notifications — Supabase-backed (`user_notifications` table).
 *
 * Admins can send a notification to every user (broadcast) or to one
 * specific user (recipient_id). Published announcements also fan out here
 * as kind='announcement' items.
 *
 * Read-state is scoped per user and persisted both in localStorage (instant,
 * reload-safe) and in Supabase `public.user_notification_state` (cross-device),
 * with a lightweight subscriber set so every mounted bell badge updates in 0ms.
 */

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { volatileStorage } from './volatileStorage';
import { supabase, isSupabaseConfigured } from './supabase';
import { StorageService, useActiveUser } from './storage';

export interface UserNotification {
  id: string;
  /** Target user's id; null/absent means the row is a broadcast. */
  recipient_id: string | null;
  broadcast: boolean;
  kind: 'general' | 'announcement';
  title: string;
  body: string;
  link: string | null;
  created_at: string;
}

const READ_KEY_PREFIX = 'linkos_user_notifs_read_at';
const readListeners = new Set<() => void>();

function getReadStorage(): Storage {
  if (typeof window !== 'undefined') {
    try {
      return window.localStorage;
    } catch {
      // Fallback below when storage is blocked in private mode.
    }
  }
  return volatileStorage;
}

function readKeyForUser(userId?: string | null): string {
  const uid = userId ?? StorageService.getActiveUser()?.id ?? '';
  return uid ? `${READ_KEY_PREFIX}:${uid}` : READ_KEY_PREFIX;
}

function emitReadChange(): void {
  readListeners.forEach((fn) => fn());
}

function subscribeReadChange(listener: () => void): () => void {
  readListeners.add(listener);
  return () => {
    readListeners.delete(listener);
  };
}

export function getLastReadAt(userId?: string | null): number {
  try {
    const raw = getReadStorage().getItem(readKeyForUser(userId));
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

function persistLocalLastReadAt(timestampMs: number, userId?: string | null): void {
  const current = getLastReadAt(userId);
  const next = Math.max(current, timestampMs);
  if (next === current && current > 0) return;
  try {
    getReadStorage().setItem(readKeyForUser(userId), String(next));
  } catch {
    volatileStorage.setItem(readKeyForUser(userId), String(next));
  }
  emitReadChange();
}

function computeReadWatermark(items?: UserNotification[]): number {
  let latest = Date.now();
  if (items && items.length > 0) {
    for (const item of items) {
      const ts = new Date(item.created_at).getTime();
      if (Number.isFinite(ts) && ts > latest) latest = ts;
    }
  }
  return latest;
}

export function markAllNotificationsRead(
  items?: UserNotification[],
  userId?: string | null,
): void {
  const uid = userId ?? StorageService.getActiveUser()?.id ?? null;
  const watermark = computeReadWatermark(items);
  persistLocalLastReadAt(watermark, uid);

  if (isSupabaseConfigured && supabase && uid) {
    void supabase
      .from('user_notification_state')
      .upsert(
        {
          user_id: uid,
          last_read_at: new Date(watermark).toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      )
      .then(() => undefined, () => undefined);
  }
}

export function unreadCount(
  items: UserNotification[],
  lastReadAt?: number,
): number {
  const last = lastReadAt ?? getLastReadAt();
  return items.filter((n) => new Date(n.created_at).getTime() > last).length;
}

function normalize(row: Record<string, unknown>): UserNotification {
  return {
    id: row.id as string,
    recipient_id: (row.recipient_id as string) || null,
    broadcast: row.broadcast !== false,
    kind: row.kind === 'announcement' ? 'announcement' : 'general',
    title: (row.title as string) || '',
    body: (row.body as string) || '',
    link: (row.link as string) || null,
    created_at: (row.created_at as string) || new Date().toISOString(),
  };
}

interface NotificationsPayload {
  items: UserNotification[];
  serverReadAt: number;
}

async function fetchMyNotifications(): Promise<NotificationsPayload> {
  const uid = StorageService.getActiveUser()?.id;
  if (!isSupabaseConfigured || !supabase || !uid) {
    return { items: [], serverReadAt: getLastReadAt(uid) };
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid);
  if (!isUuid) {
    return { items: [], serverReadAt: getLastReadAt(uid) };
  }

  const [notifsRes, stateRes] = await Promise.all([
    supabase
      .from('user_notifications')
      .select('*')
      .or(`broadcast.eq.true,recipient_id.eq.${uid}`)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('user_notification_state')
      .select('last_read_at')
      .eq('user_id', uid)
      .maybeSingle(),
  ]);

  let serverReadAt = getLastReadAt(uid);
  if (!stateRes.error && stateRes.data?.last_read_at) {
    const parsed = new Date(stateRes.data.last_read_at as string).getTime();
    if (Number.isFinite(parsed) && parsed > serverReadAt) {
      serverReadAt = parsed;
      persistLocalLastReadAt(parsed, uid);
    }
  }

  if (notifsRes.error) {
    return { items: [], serverReadAt };
  }

  return {
    items: (notifsRes.data ?? []).map(normalize),
    serverReadAt,
  };
}

/** Hook for the dashboard bell and the notifications page. */
export function useUserNotifications() {
  const activeUser = useActiveUser();
  const uid = activeUser?.id ?? null;
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeReadChange(() => setTick((n) => n + 1));
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith(READ_KEY_PREFIX)) {
        setTick((n) => n + 1);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsub();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const { data, isLoading, mutate } = useSWR<NotificationsPayload>(
    uid ? ['user-notifications', uid] : null,
    fetchMyNotifications,
    {
      refreshInterval: 15_000,
      revalidateOnFocus: true,
    },
  );

  const items = data?.items ?? [];
  const lastReadAt = Math.max(getLastReadAt(uid), data?.serverReadAt ?? 0);

  return {
    items,
    lastReadAt,
    unread: unreadCount(items, lastReadAt),
    isLoading,
    refresh: mutate,
    markAllRead: () => markAllNotificationsRead(items, uid),
  };
}

export async function sendNotification(input: {
  /** Omit to notify every user. */
  recipientId?: string | null;
  kind?: 'general' | 'announcement';
  title: string;
  body?: string;
  link?: string | null;
}): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const broadcast = !input.recipientId;
  const { error } = await supabase.from('user_notifications').insert({
    recipient_id: input.recipientId ?? null,
    broadcast,
    kind: input.kind ?? 'general',
    title: input.title.trim(),
    body: (input.body ?? '').trim(),
    link: input.link ?? null,
  });
  return !error;
}
