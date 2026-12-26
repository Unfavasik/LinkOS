import { iosToast } from './iosToastStore';

export interface UndoableOptions<T> {
  title: string;
  description?: string;
  snapshot: T;
  onRestore: (snapshot: T) => Promise<void> | void;
  durationMs?: number;
}

/**
 * Displays a toast with an interactive Undo button so accidental deletes or
 * edits can be reverted with a single click.
 */
export function showUndoToast<T>({
  title,
  description,
  snapshot,
  onRestore,
  durationMs = 6000,
}: UndoableOptions<T>): string {
  let restored = false;
  let toastId = '';

  toastId = iosToast.show({
    title,
    description,
    tone: 'info',
    icon: 'trash',
    durationMs,
    action: {
      label: 'Undo',
      onClick: () => {
        if (restored) return;
        restored = true;
        iosToast.dismiss(toastId);
        Promise.resolve(onRestore(snapshot))
          .then(() => {
            iosToast.success('Action undone', 'Your item has been restored.');
          })
          .catch(() => {
            iosToast.error('Could not undo', 'Please refresh and try again.');
          });
      },
    },
  });

  return toastId;
}
