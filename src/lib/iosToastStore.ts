import { getAppPreferences } from './appPreferences';
import { triggerHaptic } from './haptics';

export type IosToastTone = 'success' | 'info' | 'warning' | 'error' | 'neutral';

export type IosToastIconKey =
  | 'check'
  | 'save'
  | 'globe'
  | 'eye'
  | 'eye-off'
  | 'trash'
  | 'copy'
  | 'send'
  | 'wifi'
  | 'wifi-low'
  | 'wifi-off'
  | 'bell'
  | 'alert'
  | 'lock';

export interface IosToastAction {
  label: string;
  onClick: () => void;
}

export interface IosToastItem {
  id: string;
  title: string;
  description?: string;
  tone: IosToastTone;
  icon: IosToastIconKey;
  durationMs: number;
  persistent: boolean;
  action?: IosToastAction;
  createdAt: number;
}

export interface ShowIosToastInput {
  id?: string;
  title: string;
  description?: string;
  tone?: IosToastTone;
  icon?: IosToastIconKey;
  durationMs?: number;
  persistent?: boolean;
  action?: IosToastAction;
}

const MAX_VISIBLE_TOASTS = 3;
const DEDUPE_WINDOW_MS = 700;
const DEFAULT_DURATION_MS = 3400;

type Listener = () => void;

export interface IosToastController {
  getSnapshot: () => IosToastItem[];
  subscribe: (listener: Listener) => () => void;
  show: (input: ShowIosToastInput) => string;
  dismiss: (id: string) => void;
  clear: (includePersistent?: boolean) => void;
  success: (title: string, description?: string, opts?: Partial<ShowIosToastInput>) => string;
  info: (title: string, description?: string, opts?: Partial<ShowIosToastInput>) => string;
  warning: (title: string, description?: string, opts?: Partial<ShowIosToastInput>) => string;
  error: (title: string, description?: string, opts?: Partial<ShowIosToastInput>) => string;
  saved: (title?: string, description?: string) => string;
  published: (title?: string, description?: string) => string;
  unpublished: (title?: string, description?: string) => string;
  madePublic: (title?: string, description?: string) => string;
  hidden: (title?: string, description?: string) => string;
  deleted: (title?: string, description?: string) => string;
  copied: (title?: string, description?: string) => string;
}

function defaultIconForTone(tone: IosToastTone): IosToastIconKey {
  switch (tone) {
    case 'success':
      return 'check';
    case 'warning':
      return 'alert';
    case 'error':
      return 'alert';
    case 'info':
      return 'bell';
    default:
      return 'bell';
  }
}

export function createIosToastStore(nowFn: () => number = () => Date.now()): IosToastController {
  let items: IosToastItem[] = [];
  let seq = 0;
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const getSnapshot = () => items;

  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const show = (input: ShowIosToastInput): string => {
    const now = nowFn();
    const tone: IosToastTone = input.tone ?? 'success';
    const persistent = Boolean(input.persistent);
    if (!persistent && tone !== 'error' && !getAppPreferences().toastAlerts) {
      return '';
    }
    const durationMs = persistent ? 0 : (input.durationMs ?? DEFAULT_DURATION_MS);
    const icon: IosToastIconKey = input.icon ?? defaultIconForTone(tone);
    const title = input.title.trim();
    const description = input.description?.trim() || undefined;

    // Update in-place if an explicit ID already exists
    if (input.id) {
      const existingIdx = items.findIndex((t) => t.id === input.id);
      if (existingIdx !== -1) {
        const updated: IosToastItem = {
          ...items[existingIdx],
          title,
          description,
          tone,
          icon,
          durationMs,
          persistent,
          action: input.action,
          createdAt: now,
        };
        const next = items.slice();
        next[existingIdx] = updated;
        items = next;
        emit();
        return updated.id;
      }
    }

    // Deduplicate rapid identical non-ID toasts within 700ms
    const dupIdx = items.findIndex(
      (t) =>
        t.title === title &&
        t.description === description &&
        t.tone === tone &&
        now - t.createdAt < DEDUPE_WINDOW_MS,
    );
    if (dupIdx !== -1) {
      const updated: IosToastItem = { ...items[dupIdx], createdAt: now, durationMs };
      const next = items.slice();
      next[dupIdx] = updated;
      items = next;
      emit();
      return updated.id;
    }

    const id = input.id ?? `ios-toast-${now}-${++seq}`;
    const entry: IosToastItem = {
      id,
      title,
      description,
      tone,
      icon,
      durationMs,
      persistent,
      action: input.action,
      createdAt: now,
    };

    // Place persistent alerts (like Offline) pinned at top; new action toasts right below them
    const persistentList = items.filter((t) => t.persistent);
    const ephemeralList = items.filter((t) => !t.persistent);

    let next: IosToastItem[];
    if (persistent) {
      next = [entry, ...persistentList, ...ephemeralList];
    } else {
      next = [...persistentList, entry, ...ephemeralList];
    }

    // Enforce max simultaneous cap by evicting oldest ephemeral toast first
    while (next.length > MAX_VISIBLE_TOASTS) {
      let evictIndex = -1;
      for (let i = next.length - 1; i >= 0; i--) {
        if (!next[i].persistent) {
          evictIndex = i;
          break;
        }
      }
      if (evictIndex === -1) {
        evictIndex = next.length - 1;
      }
      next.splice(evictIndex, 1);
    }

    items = next;
    emit();
    const hapticStyle =
      tone === 'error'
        ? 'error'
        : tone === 'warning'
          ? 'warning'
          : tone === 'success'
            ? 'success'
            : 'light';
    triggerHaptic(hapticStyle);
    return id;
  };

  const dismiss = (id: string) => {
    const filtered = items.filter((t) => t.id !== id);
    if (filtered.length !== items.length) {
      items = filtered;
      emit();
    }
  };

  const clear = (includePersistent = false) => {
    const next = includePersistent ? [] : items.filter((t) => t.persistent);
    if (next.length !== items.length) {
      items = next;
      emit();
    }
  };

  return {
    getSnapshot,
    subscribe,
    show,
    dismiss,
    clear,
    success: (title, description, opts) =>
      show({ title, description, tone: 'success', icon: 'check', ...opts }),
    info: (title, description, opts) =>
      show({ title, description, tone: 'info', icon: 'bell', ...opts }),
    warning: (title, description, opts) =>
      show({ title, description, tone: 'warning', icon: 'alert', durationMs: 4800, ...opts }),
    error: (title, description, opts) =>
      show({ title, description, tone: 'error', icon: 'alert', durationMs: 5000, ...opts }),
    saved: (title = 'Saved', description = 'Your changes have been saved.') =>
      show({ title, description, tone: 'success', icon: 'save', durationMs: 3200 }),
    published: (title = 'Published', description = 'Now live and visible to visitors.') =>
      show({ title, description, tone: 'success', icon: 'globe', durationMs: 3600 }),
    unpublished: (title = 'Unpublished', description = 'Moved back to draft.') =>
      show({ title, description, tone: 'warning', icon: 'eye-off', durationMs: 3400 }),
    madePublic: (title = 'Made Public', description = 'Now visible on the public page.') =>
      show({ title, description, tone: 'success', icon: 'eye', durationMs: 3400 }),
    hidden: (title = 'Hidden', description = 'Removed from public view.') =>
      show({ title, description, tone: 'neutral', icon: 'eye-off', durationMs: 3400 }),
    deleted: (title = 'Deleted', description = 'Item has been removed.') =>
      show({ title, description, tone: 'error', icon: 'trash', durationMs: 3400 }),
    copied: (title = 'Copied', description = 'Link copied to clipboard.') =>
      show({ title, description, tone: 'info', icon: 'copy', durationMs: 2600 }),
  };
}

export const iosToast = createIosToastStore();
