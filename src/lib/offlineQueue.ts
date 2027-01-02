import { volatileStorage } from './volatileStorage';

export interface QueuedMutation {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

const OFFLINE_QUEUE_KEY = 'linkos_offline_mutation_queue_v1';
const OFFLINE_DLQ_KEY = 'linkos_offline_dlq_v1';
const MAX_QUEUE_SIZE = 50;
const MAX_DLQ_SIZE = 50;
const MAX_ATTEMPTS = 5;

function readList(key: string): QueuedMutation[] {
  try {
    const raw = volatileStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedMutation[]) : [];
  } catch {
    return [];
  }
}

function writeList(key: string, items: QueuedMutation[], limit: number): void {
  try {
    volatileStorage.setItem(key, JSON.stringify(items.slice(-limit)));
  } catch {
    // Ignore storage quota errors
  }
}

export const offlineQueue = {
  list(): QueuedMutation[] {
    return readList(OFFLINE_QUEUE_KEY);
  },

  listDeadLetters(): QueuedMutation[] {
    return readList(OFFLINE_DLQ_KEY);
  },

  enqueue(kind: string, payload: Record<string, unknown>): QueuedMutation {
    const items = readList(OFFLINE_QUEUE_KEY);
    const entry: QueuedMutation = {
      id: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      kind,
      payload,
      createdAt: new Date().toISOString(),
      attempts: 0,
    };
    items.push(entry);
    writeList(OFFLINE_QUEUE_KEY, items, MAX_QUEUE_SIZE);
    return entry;
  },

  remove(id: string): void {
    const next = readList(OFFLINE_QUEUE_KEY).filter((item) => item.id !== id);
    writeList(OFFLINE_QUEUE_KEY, next, MAX_QUEUE_SIZE);
  },

  retryDeadLetter(id: string): boolean {
    const dlq = readList(OFFLINE_DLQ_KEY);
    const found = dlq.find((item) => item.id === id);
    if (!found) return false;
    writeList(
      OFFLINE_DLQ_KEY,
      dlq.filter((item) => item.id !== id),
      MAX_DLQ_SIZE,
    );
    const active = readList(OFFLINE_QUEUE_KEY);
    active.push({ ...found, attempts: 0, lastError: undefined });
    writeList(OFFLINE_QUEUE_KEY, active, MAX_QUEUE_SIZE);
    return true;
  },

  clear(): void {
    volatileStorage.removeItem(OFFLINE_QUEUE_KEY);
  },

  clearDeadLetters(): void {
    volatileStorage.removeItem(OFFLINE_DLQ_KEY);
  },

  async flush(
    handler: (item: QueuedMutation) => Promise<void>,
  ): Promise<{ processed: number; failed: number; deadLettered: number }> {
    const items = readList(OFFLINE_QUEUE_KEY);
    if (items.length === 0) return { processed: 0, failed: 0, deadLettered: 0 };

    const remaining: QueuedMutation[] = [];
    const dlq = readList(OFFLINE_DLQ_KEY);
    let processed = 0;
    let failed = 0;
    let deadLettered = 0;

    for (const item of items) {
      try {
        await handler(item);
        processed += 1;
      } catch (err) {
        failed += 1;
        const nextAttempts = item.attempts + 1;
        const lastError = err instanceof Error ? err.message : String(err ?? 'Unknown error');
        if (nextAttempts < MAX_ATTEMPTS) {
          remaining.push({ ...item, attempts: nextAttempts, lastError });
        } else {
          dlq.push({ ...item, attempts: nextAttempts, lastError });
          deadLettered += 1;
        }
      }
    }

    writeList(OFFLINE_QUEUE_KEY, remaining, MAX_QUEUE_SIZE);
    if (deadLettered > 0) {
      writeList(OFFLINE_DLQ_KEY, dlq, MAX_DLQ_SIZE);
    }
    return { processed, failed, deadLettered };
  },
};
