export const PULL_TO_REFRESH_EVENT = 'linkos:pull-to-refresh';
export const PULL_TRIGGER_THRESHOLD = 72;
export const PULL_MAX_DISTANCE = 118;
export const PULL_DIRECTION_LOCK_PX = 8;

export type PullToRefreshPhase = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'done';

export function computeDampedPullDistance(rawDeltaY: number, maxPull = PULL_MAX_DISTANCE): number {
  if (!Number.isFinite(rawDeltaY) || rawDeltaY <= 0) return 0;
  return maxPull * (1 - Math.exp(-rawDeltaY / (maxPull * 1.65)));
}

export function computePullProgress(pullDistance: number, threshold = PULL_TRIGGER_THRESHOLD): number {
  if (!Number.isFinite(pullDistance) || pullDistance <= 0 || threshold <= 0) return 0;
  return Math.min(1, pullDistance / threshold);
}

export function isPullThresholdMet(pullDistance: number, threshold = PULL_TRIGGER_THRESHOLD): boolean {
  return Number.isFinite(pullDistance) && pullDistance >= threshold;
}

export function classifyTouchDirection(dx: number, dy: number, lockPx = PULL_DIRECTION_LOCK_PX): 'pending' | 'pull' | 'scroll' {
  if (Math.abs(dx) < lockPx && Math.abs(dy) < lockPx) return 'pending';
  if (dy <= 0 || Math.abs(dx) > dy * 0.85) return 'scroll';
  return 'pull';
}

export interface PullRefreshEventDetail {
  waitUntil: (promise: Promise<unknown>) => void;
}

export async function dispatchPullToRefresh(timeoutMs = 4500): Promise<void> {
  if (typeof window === 'undefined') return;
  const pending: Array<Promise<unknown>> = [];
  const detail: PullRefreshEventDetail = {
    waitUntil: (promise) => pending.push(Promise.resolve(promise).catch(() => undefined)),
  };
  window.dispatchEvent(new CustomEvent<PullRefreshEventDetail>(PULL_TO_REFRESH_EVENT, { detail }));
  if (!pending.length) return;
  await Promise.race([
    Promise.allSettled(pending),
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

export function subscribePullToRefresh(handler: () => Promise<unknown> | unknown): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<PullRefreshEventDetail | undefined>).detail;
    const task = Promise.resolve().then(handler);
    detail?.waitUntil(task);
    if (!detail) void task.catch(() => undefined);
  };
  window.addEventListener(PULL_TO_REFRESH_EVENT, listener);
  return () => window.removeEventListener(PULL_TO_REFRESH_EVENT, listener);
}

const BLOCKED_TARGET_SELECTOR = 'input, textarea, select, canvas, [contenteditable="true"], [role="slider"], [data-no-pull-refresh="true"]';

function getWindowScrollTop(): number {
  if (typeof window === 'undefined') return 0;
  const documentTop = typeof document !== 'undefined' ? document.scrollingElement?.scrollTop ?? 0 : 0;
  return Math.max(window.scrollY || 0, documentTop);
}

export function isPullAllowedForTarget(target: EventTarget | null): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof Element === 'undefined' || !(target instanceof Element)) return getWindowScrollTop() <= 1;
  if (target.closest(BLOCKED_TARGET_SELECTOR)) return false;

  let current: Element | null = target;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const scrollable = ['auto', 'scroll', 'overlay'].includes(style.overflowY) && current.scrollHeight > current.clientHeight + 2;
    if (scrollable && current.scrollTop > 1) return false;
    current = current.parentElement;
  }
  return getWindowScrollTop() <= 1;
}
