import { useSyncExternalStore } from 'react';

export interface AuthDrawerState {
  isOpen: boolean;
  redirectTo?: string;
}

let state: AuthDrawerState = {
  isOpen: false,
  redirectTo: undefined,
};

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

export const authDrawer = {
  open(options?: { redirectTo?: string }) {
    state = {
      isOpen: true,
      redirectTo: options?.redirectTo,
    };
    notify();
  },
  close() {
    if (!state.isOpen) return;
    state = { isOpen: false, redirectTo: undefined };
    notify();
  },
  getSnapshot(): AuthDrawerState {
    return state;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useAuthDrawerState(): AuthDrawerState {
  return useSyncExternalStore(
    authDrawer.subscribe,
    authDrawer.getSnapshot,
    authDrawer.getSnapshot,
  );
}
