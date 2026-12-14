import type { FeedbackStatus, FeedbackType } from './feedback';

export interface PublicFeedbackItem {
  id: string;
  feedback_type: FeedbackType;
  message: string;
  rating: number | null;
  status: FeedbackStatus;
  admin_response: string | null;
  author_label: string;
  votes_count: number;
  viewer_has_voted: boolean;
  created_at: string;
  updated_at: string;
}

export type FeedbackBoardSort = 'trending' | 'recent' | 'replied';

export interface FeedbackBoardFilterOptions {
  query: string;
  type: 'all' | FeedbackType;
  status: 'all' | Exclude<FeedbackStatus, 'archived'>;
  sort: FeedbackBoardSort;
}

/**
 * Splits a feedback message (formatted as "Subject\n\nBody" or plain text) into
 * a crisp display title and body while stripping internal screenshot attachment
 * notes from public community summaries.
 */
export function extractFeedbackTitleAndBody(rawMessage: string): { title: string; body: string } {
  const cleaned = rawMessage
    .replace(/\n*Screenshot(?:\s*\(WebP\))?:\s*https?:\/\/\S+/gi, '')
    .replace(/\n*Screenshot:\s*[^\n]+/gi, '')
    .trim();

  if (!cleaned) {
    return { title: 'Community feedback', body: '' };
  }

  const parts = cleaned.split(/\n{2,}/);
  if (parts.length >= 2 && parts[0].trim().length > 0 && parts[0].trim().length <= 120) {
    return {
      title: parts[0].trim(),
      body: parts.slice(1).join('\n\n').trim(),
    };
  }

  const singleLine = cleaned.replace(/\s+/g, ' ');
  if (singleLine.length <= 72) {
    return { title: singleLine, body: '' };
  }

  const cut = singleLine.slice(0, 72);
  const lastSpace = cut.lastIndexOf(' ');
  const title = `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  return { title, body: cleaned };
}

/** Formats an ISO timestamp into a compact relative label matching the feedback rail. */
export function formatRelativeFeedbackTime(iso: string, nowMs = Date.now()): string {
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 7) return `${diffDays} days ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks === 1) return '1 week ago';
  if (diffWeeks < 5) return `${diffWeeks} weeks ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths === 1) return '1 month ago';
  return `${diffMonths} months ago`;
}

/** Filters and sorts public community feedback items deterministically. */
export function filterAndSortPublicFeedback(
  items: PublicFeedbackItem[],
  options: FeedbackBoardFilterOptions,
): PublicFeedbackItem[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (item.status === 'archived') return false;
    if (options.type !== 'all' && item.feedback_type !== options.type) return false;
    if (options.status !== 'all' && item.status !== options.status) return false;

    if (!normalizedQuery) return true;
    const { title, body } = extractFeedbackTitleAndBody(item.message);
    const haystack = [
      title,
      body,
      item.author_label,
      item.admin_response || '',
      item.feedback_type.replace('_', ' '),
      item.status,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  return [...filtered].sort((a, b) => {
    if (options.sort === 'recent') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (options.sort === 'replied') {
      const aHasReply = a.admin_response ? 1 : 0;
      const bHasReply = b.admin_response ? 1 : 0;
      if (aHasReply !== bHasReply) return bHasReply - aHasReply;
      if (b.votes_count !== a.votes_count) return b.votes_count - a.votes_count;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    }
    // Default: 'trending' (highest upvotes first, then newest)
    if (b.votes_count !== a.votes_count) return b.votes_count - a.votes_count;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

/** Validates that a post-auth redirect target is a safe same-origin relative path. */
export function safeReturnPath(value: string | null | undefined, fallback = '/help/feedback/recent'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Builds a `/login` or `/signup` URL carrying a safe `?redirect=` target.
 * When `pendingVoteId` is provided, the return path carries `?vote=<id>` so the
 * community board can automatically finish the user's upvote once signed in.
 */
export function buildAuthRedirectUrl(
  mode: 'login' | 'signup',
  returnPath: string,
  pendingVoteId?: string,
): string {
  const safeBase = safeReturnPath(returnPath, '/help/feedback/recent');
  let target = safeBase;

  if (pendingVoteId) {
    const [pathname, existingQuery = ''] = safeBase.split('?');
    const params = new URLSearchParams(existingQuery);
    params.set('vote', pendingVoteId);
    target = `${pathname}?${params.toString()}`;
  }

  return `/${mode}?redirect=${encodeURIComponent(target)}`;
}

/** Optimistically toggles an item's vote count in a list without mutating input. */
export function applyOptimisticVote(items: PublicFeedbackItem[], feedbackId: string): PublicFeedbackItem[] {
  return items.map((item) => {
    if (item.id !== feedbackId) return item;
    const nextVoted = !item.viewer_has_voted;
    return {
      ...item,
      viewer_has_voted: nextVoted,
      votes_count: Math.max(0, item.votes_count + (nextVoted ? 1 : -1)),
    };
  });
}

/** Human-readable context banner copy shown on /login or /signup when redirected from feedback pages. */
export function getAuthRedirectBanner(redirectPath: string | null): { title: string; subtitle: string } | null {
  if (!redirectPath) return null;
  const safe = safeReturnPath(redirectPath, '');
  if (!safe) return null;

  if (safe.startsWith('/help/feedback/recent')) {
    const queryIndex = safe.indexOf('?');
    const params = queryIndex >= 0 ? new URLSearchParams(safe.slice(queryIndex + 1)) : null;
    if (params?.get('vote')) {
      return {
        title: 'Sign in to cast your upvote',
        subtitle: "We'll bring you right back to Recent Feedback and save your vote automatically.",
      };
    }
    return {
      title: 'Return to Recent Feedback',
      subtitle: 'Sign in or create an account to upvote ideas and follow product updates.',
    };
  }

  if (safe.startsWith('/help/my-feedback')) {
    return {
      title: 'View your feedback & replies',
      subtitle: "Sign in and we'll take you right back to your My Feedback inbox.",
    };
  }

  if (safe.startsWith('/help/tickets')) {
    return {
      title: 'View your support tickets',
      subtitle: "Sign in and we'll take you right back to My Tickets.",
    };
  }

  return null;
}
