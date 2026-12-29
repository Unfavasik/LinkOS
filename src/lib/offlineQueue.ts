import { volatileStorage } from './volatileStorage';

export interface QueuedMutation {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

const OFFLINE_QUEUE_KEY = 'linkos_offline_mutation_queue_v1';
const MAX_QUEUE_SIZE = 50;

function readQueue(): QueuedMutation[] {
  try {
    const raw = volatileStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedMutation[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedMutation[]): void {
  try {
    volatileStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items.slice(-MAX_QUEUE_SIZE)));
  } catch {
    // Ignore storage quota errors
  }
}

export const offlineQueue = {
  list(): QueuedMutation[] {
    return readQueue();
  },

  enqueue(kind: string, payload: Record<string, unknown>): QueuedMutation {
    const items = readQueue();
    const entry: QueuedMutation = {
      id: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      kind,
      payload,
      createdAt: new Date().toISOString(),
      attempts: 0,
    };
    items.push(entry);
    writeQueue(items);
    return entry;
  },

  remove(id: string): void {
    const next = readQueue().filter((item) => item.id !== id);
    writeQueue(next);
  },

  clear(): void {
    volatileStorage.removeItem(OFFLINE_QUEUE_KEY);
  },

  async flush(
    handler: (item: QueuedMutation) => Promise<void>,
  ): Promise<{ processed: number; failed: number }> {
    const items = readQueue();
    if (items.length === 0) return { processed: 0, failed: 0 };

    const remaining: QueuedMutation[] = [];
    let processed = 0;
    let failed = 0;

    for (const item of items) {
      try {
        await handler(item);
        processed += 1;
      } catch {
        failed += 1;
        if (item.attempts < 5) {
          remaining.push({ ...item, attempts: item.attempts + 1 });
        }
      }
    }

    writeQueue(remaining);
    return { processed, failed };
  },
};
