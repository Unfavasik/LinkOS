import { volatileStorage } from './volatileStorage';
import { supabase, isSupabaseConfigured } from './supabase';
import { sendNotification } from './userNotifications';
import type { PublicFeedbackItem } from './feedbackBoard';
import { isValidEmailAddress } from './emailValidation';

/**
 * User feedback stored in public.feedback. Authenticated submissions are linked
 * to the verified Supabase user; guests remain supported and can use the private
 * UUID reference from the thank-you page to check for a team reply.
 */

export type FeedbackType = 'general' | 'bug' | 'feature_request' | 'testimonial' | 'complaint';
export type FeedbackStatus = 'new' | 'reviewed' | 'planned' | 'resolved' | 'archived';

export interface FeedbackItem {
  id: string;
  user_id: string | null;
  email: string;
  name: string;
  display_name?: string | null;
  username?: string | null;
  avatar_url?: string | null;
  feedback_type: FeedbackType;
  message: string;
  rating: number | null;
  page_url: string | null;
  status: FeedbackStatus;
  admin_response: string | null;
  is_public?: boolean;
  base_votes?: number;
  created_at: string;
  updated_at: string;
}

export interface FeedbackTrackingItem {
  id: string;
  feedback_type: FeedbackType;
  status: FeedbackStatus;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackReply {
  id: string;
  feedback_id: string;
  user_id: string | null;
  sender_role: 'user' | 'admin';
  message: string;
  created_at: string;
}

interface FeedbackRow {
  id: string;
  user_id: string | null;
  email: string | null;
  name: string | null;
  feedback_type: string | null;
  message: string;
  rating: number | null;
  page_url: string | null;
  status: string | null;
  admin_response: string | null;
  is_public?: boolean | null;
  base_votes?: number | null;
  created_at: string;
  updated_at: string;
}

const LS_KEY = 'linkos_feedback_v1';
const LS_VOTES_KEY = 'linkos_feedback_votes_v1';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readLocalVotes(): Record<string, string[]> {
  try {
    const raw = volatileStorage.getItem(LS_VOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

function readLocal(): FeedbackItem[] {
  try {
    const raw = volatileStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as FeedbackItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(items: FeedbackItem[]) {
  try {
    volatileStorage.setItem(LS_KEY, JSON.stringify(items));
  } catch {
    /* storage full — ignore */
  }
}

function rowToFeedback(row: FeedbackRow): FeedbackItem {
  return {
    id: row.id,
    user_id: row.user_id,
    email: row.email || '',
    name: row.name || 'Guest user',
    feedback_type: (row.feedback_type as FeedbackType) || 'general',
    message: row.message,
    rating: row.rating,
    page_url: row.page_url,
    status: (row.status as FeedbackStatus) || 'new',
    admin_response: row.admin_response,
    is_public: typeof row.is_public === 'boolean' ? row.is_public : false,
    base_votes: typeof row.base_votes === 'number' ? row.base_votes : 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function submitFeedback(input: {
  feedback_type: FeedbackType;
  message: string;
  rating: number | null;
  subject?: string;
  email?: string;
}): Promise<FeedbackItem> {
  const optionalEmail = input.email?.trim() || '';
  if (!['general', 'bug', 'feature_request', 'testimonial', 'complaint'].includes(input.feedback_type)) {
    throw new Error('Please choose a valid feedback type.');
  }
  if (input.subject && input.subject.trim().length > 120) {
    throw new Error('Subject must be 120 characters or fewer.');
  }
  if (input.message.trim().length < 5 || input.message.trim().length > 10000) {
    throw new Error('Message must be between 5 and 10,000 characters.');
  }
  if (input.rating !== null && (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)) {
    throw new Error('Rating must be between 1 and 5.');
  }
  let authUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase.auth.getUser();
      authUser = data.user;
    } catch {
      // A guest submission is still allowed if there is no valid auth session.
    }
  }

  const metadata = authUser?.user_metadata;
  const accountName = [metadata?.display_name, metadata?.full_name, metadata?.name]
    .find((value): value is string => typeof value === 'string' && value.trim().length > 0)
    ?.trim();
  const verifiedEmail = authUser?.email?.trim() || '';
  if (!verifiedEmail && optionalEmail && !isValidEmailAddress(optionalEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  const storedEmail = verifiedEmail || optionalEmail || 'guest@linkos.app';
  if (!isValidEmailAddress(storedEmail)) throw new Error('Please enter a valid email address.');
  const now = new Date().toISOString();
  const item: FeedbackItem = {
    // This unpredictable UUID doubles as the private guest tracking reference.
    id: crypto.randomUUID(),
    user_id: authUser?.id && UUID_RE.test(authUser.id) ? authUser.id : null,
    email: storedEmail,
    name: authUser ? accountName || verifiedEmail.split('@')[0] || 'LinkOS user' : 'Guest user',
    feedback_type: input.feedback_type,
    message: input.subject?.trim() ? `${input.subject.trim()}\n\n${input.message}` : input.message,
    rating: input.rating,
    page_url: typeof window !== 'undefined' ? window.location.pathname : null,
    status: 'new',
    admin_response: null,
    // Every user submission starts hidden until an admin explicitly publishes it.
    is_public: false,
    base_votes: 0,
    created_at: now,
    updated_at: now,
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const basePayload = {
        id: item.id,
        user_id: item.user_id,
        email: item.email,
        name: item.name,
        feedback_type: item.feedback_type,
        message: item.message,
        rating: item.rating,
        page_url: item.page_url,
        status: item.status,
      };
      const { error } = await supabase.from('feedback').insert({
        ...basePayload,
        is_public: false,
      });
      if (!error) return item;
      // If the remote database hasn't applied the public-board migration yet, retry without is_public.
      if (/is_public|column/i.test(error.message || '')) {
        const retry = await supabase.from('feedback').insert(basePayload);
        if (!retry.error) return item;
        throw new Error(retry.error.message || 'Could not submit feedback.');
      }
      throw new Error(error.message || 'Could not submit feedback.');
    } catch (err) {
      throw err instanceof Error ? err : new Error('Could not submit feedback.');
    }
  }

  writeLocal([item, ...readLocal()]);
  return item;
}

export async function fetchAllFeedback(): Promise<FeedbackItem[]> {
  let remote: FeedbackItem[] | null = null;
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (!error && data) {
        remote = (data as FeedbackRow[]).map(rowToFeedback);

        // Feedback.user_id is set from auth.uid() by the server-side trigger.
        // Resolve it to the actual LinkOS profile rather than showing "Guest user".
        const userIds = [...new Set(remote.map((item) => item.user_id).filter((id): id is string => Boolean(id)))];
        if (userIds.length > 0) {
          const { data: profiles, error: profileError } = await supabase
            .from('user_profiles')
            .select('user_id, username, display_name, email, avatar_url')
            .in('user_id', userIds);
          if (profileError) {
            console.warn('[v0] feedback profile lookup failed:', profileError.message);
          } else {
            const profileById = new Map(
              (profiles ?? []).map((profile) => [profile.user_id as string, profile]),
            );
            remote = remote.map((item) => {
              const profile = item.user_id ? profileById.get(item.user_id) : undefined;
              return {
                ...item,
                display_name: (profile?.display_name as string | null) || null,
                username: (profile?.username as string | null) || null,
                avatar_url: (profile?.avatar_url as string | null) || null,
                email: (profile?.email as string | null) || item.email,
              };
            });
          }
        }
      } else if (error) {
        console.warn('[v0] feedback fetch failed:', error.message);
      }
    } catch (err) {
      console.warn('[v0] feedback fetch error:', err);
    }
  }
  if (isSupabaseConfigured) return remote || [];
  if (!remote) return readLocal().sort((a, b) => b.created_at.localeCompare(a.created_at));
  const remoteIds = new Set(remote.map((f) => f.id));
  const localOnly = readLocal().filter((f) => !remoteIds.has(f.id));
  return [...remote, ...localOnly].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Authenticated inbox. RLS independently restricts this query to auth.uid(). */
export async function fetchMyFeedback(): Promise<FeedbackItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return [];
    const { data, error } = await supabase
      .from('feedback')
      .select('id, user_id, email, name, feedback_type, message, rating, page_url, status, admin_response, created_at, updated_at')
      .eq('user_id', authData.user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message || 'Could not load your feedback.');
    return ((data ?? []) as FeedbackRow[]).map(rowToFeedback);
  }

  const userId = readLocal()[0]?.user_id;
  return userId ? readLocal().filter((item) => item.user_id === userId) : [];
}

/** Public, limited projection used only with an unguessable UUID reference. */
export async function fetchFeedbackTracking(referenceId: string): Promise<FeedbackTrackingItem | null> {
  if (!UUID_RE.test(referenceId)) return null;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_linkos_feedback_tracking', {
      p_feedback_id: referenceId,
    });
    if (error) throw new Error(error.message || 'Could not check this feedback reference.');
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
    if (!row) return null;
    return {
      id: String(row.id),
      feedback_type: (row.feedback_type as FeedbackType) || 'general',
      status: (row.status as FeedbackStatus) || 'new',
      admin_response: typeof row.admin_response === 'string' ? row.admin_response : null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  const row = readLocal().find((item) => item.id.toLowerCase() === referenceId.toLowerCase());
  return row
    ? {
        id: row.id,
        feedback_type: row.feedback_type,
        status: row.status,
        admin_response: row.admin_response,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }
    : null;
}

export async function setFeedbackStatus(id: string, status: FeedbackStatus): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('feedback')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (!error) return;
      throw new Error(error.message || 'Could not update feedback.');
    } catch (err) {
      throw err instanceof Error ? err : new Error('Could not update feedback.');
    }
  }
  if (isSupabaseConfigured) throw new Error('Could not update feedback.');
  const items = readLocal();
  const idx = items.findIndex((f) => f.id === id);
  if (idx !== -1) {
    items[idx] = { ...items[idx], status, updated_at: new Date().toISOString() };
    writeLocal(items);
  }
}

export async function replyToFeedback(id: string, response: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: previous, error: lookupError } = await supabase
        .from('feedback')
        .select('user_id, admin_response, status')
        .eq('id', id)
        .maybeSingle();
      if (lookupError) throw lookupError;

      const prevStatus = (previous?.status as FeedbackStatus | undefined) || 'new';
      const nextStatus: FeedbackStatus =
        prevStatus === 'planned' || prevStatus === 'resolved' ? prevStatus : 'reviewed';

      const { error } = await supabase
        .from('feedback')
        .update({ admin_response: response, status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      if (response.trim()) {
        try {
          const { data: adminAuth } = await supabase.auth.getUser();
          await supabase.from('feedback_replies').insert({
            feedback_id: id,
            user_id: adminAuth?.user?.id ?? null,
            sender_role: 'admin',
            message: response.trim().slice(0, 2000),
          });
        } catch {
          // Keep admin_response saved even if thread insert fails.
        }
      }

      if (previous?.user_id && previous.admin_response !== response) {
        try {
          await sendNotification({
            recipientId: previous.user_id,
            title: 'LinkOS replied to your feedback',
            body: response.slice(0, 180),
            link: `/help/my-feedback?reference=${encodeURIComponent(id)}`,
          });
        } catch {
          // The reply remains available in My Feedback even if notification delivery fails.
        }
      }
      return;
    } catch (err) {
      throw err instanceof Error ? err : new Error('Could not reply to feedback.');
    }
  }
  if (isSupabaseConfigured) throw new Error('Could not reply to feedback.');
  const items = readLocal();
  const idx = items.findIndex((f) => f.id === id);
  if (idx !== -1) {
    const prevStatus = items[idx].status;
    const nextStatus: FeedbackStatus =
      prevStatus === 'planned' || prevStatus === 'resolved' ? prevStatus : 'reviewed';
    items[idx] = {
      ...items[idx],
      admin_response: response,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };
    writeLocal(items);
  }
}

/** Staff toggle to publish or hide a feedback submission on the public Recent Feedback board. */
export async function setFeedbackPublic(id: string, isPublic: boolean): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('feedback')
      .update({ is_public: isPublic, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new Error(error.message || 'Could not update public board visibility.');
    return;
  }
  const items = readLocal();
  const idx = items.findIndex((f) => f.id === id);
  if (idx !== -1) {
    items[idx] = { ...items[idx], is_public: isPublic, updated_at: new Date().toISOString() };
    writeLocal(items);
  }
}

const PUBLIC_BOARD_RPC_RETRY_MS = 60_000;
let publicBoardRpcMissingUntil = 0;

/**
 * Sanitized public feedback board feed. Returns ONLY real submissions that an
 * admin has explicitly published (`is_public = true` and not archived).
 * Never injects dummy/seeded placeholder rows.
 */
export async function fetchPublicFeedbackBoard(limit = 100): Promise<PublicFeedbackItem[]> {
  if (isSupabaseConfigured && supabase) {
    if (Date.now() < publicBoardRpcMissingUntil) return [];
    try {
      const { data, error } = await supabase.rpc('get_public_feedback_board', {
        p_limit: Math.max(1, Math.min(limit, 100)),
      });
      if (!error && Array.isArray(data)) {
        publicBoardRpcMissingUntil = 0;
        return (data as Array<Record<string, unknown>>).map((row) => ({
          id: String(row.id),
          feedback_type: (row.feedback_type as FeedbackType) || 'general',
          message: String(row.message || ''),
          rating: typeof row.rating === 'number' ? row.rating : null,
          status: (row.status as FeedbackStatus) || 'new',
          admin_response: typeof row.admin_response === 'string' ? row.admin_response : null,
          author_label: typeof row.author_label === 'string' && row.author_label.trim()
            ? row.author_label.trim()
            : 'Community member',
          votes_count: Number(row.votes_count ?? 0),
          viewer_has_voted: Boolean(row.viewer_has_voted),
          created_at: String(row.created_at),
          updated_at: String(row.updated_at || row.created_at),
        }));
      }
      if (
        error &&
        (error.code === '42883' ||
          error.code === 'PGRST202' ||
          /could not find the function|does not exist/i.test(error.message || ''))
      ) {
        publicBoardRpcMissingUntil = Date.now() + PUBLIC_BOARD_RPC_RETRY_MS;
      }
    } catch {
      // Return empty list cleanly if the RPC is unavailable.
    }
    return [];
  }

  const votesMap = readLocalVotes();
  return readLocal()
    .filter((item) => item.is_public === true && item.status !== 'archived')
    .map((item) => {
      const voters = votesMap[item.id] ?? [];
      return {
        id: item.id,
        feedback_type: item.feedback_type,
        message: item.message,
        rating: item.rating,
        status: item.status,
        admin_response: item.admin_response,
        author_label: item.name && item.name !== 'Guest user' ? item.name.split(' ')[0] : 'Community member',
        votes_count: (item.base_votes ?? 0) + voters.length,
        viewer_has_voted: false,
        created_at: item.created_at,
        updated_at: item.updated_at,
      };
    })
    .slice(0, Math.max(1, Math.min(limit, 100)));
}

/**
 * Toggles the signed-in user's upvote on an admin-published feedback item.
 * Throws `AUTH_REQUIRED` if the viewer is not authenticated.
 */
export async function toggleFeedbackVote(
  feedbackId: string,
): Promise<{ feedback_id: string; voted: boolean; votes_count: number }> {
  if (!UUID_RE.test(feedbackId)) {
    throw new Error('Invalid feedback item.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      throw new Error('AUTH_REQUIRED');
    }

    const { data, error } = await supabase.rpc('toggle_feedback_vote', {
      p_feedback_id: feedbackId,
    });

    if (!error && data) {
      const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
      if (row) {
        return {
          feedback_id: String(row.feedback_id || feedbackId),
          voted: Boolean(row.voted),
          votes_count: Number(row.votes_count ?? 0),
        };
      }
    }

    throw new Error(error?.message || 'Could not update your vote.');
  }

  throw new Error('AUTH_REQUIRED');
}

const LS_REPLIES_KEY = 'linkos_feedback_replies_v1';

function readLocalReplies(): FeedbackReply[] {
  try {
    const raw = volatileStorage.getItem(LS_REPLIES_KEY);
    return raw ? (JSON.parse(raw) as FeedbackReply[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReplies(items: FeedbackReply[]): void {
  try {
    volatileStorage.setItem(LS_REPLIES_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export async function fetchFeedbackReplies(
  feedbackIds: string[],
): Promise<Record<string, FeedbackReply[]>> {
  const validIds = feedbackIds.filter((id) => UUID_RE.test(id));
  const grouped: Record<string, FeedbackReply[]> = {};
  if (validIds.length === 0) return grouped;

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('feedback_replies')
        .select('id, feedback_id, user_id, sender_role, message, created_at')
        .in('feedback_id', validIds)
        .order('created_at', { ascending: true });
      if (error || !data) return grouped;
      for (const row of data as FeedbackReply[]) {
        if (!grouped[row.feedback_id]) grouped[row.feedback_id] = [];
        grouped[row.feedback_id].push(row);
      }
      return grouped;
    } catch {
      return grouped;
    }
  }

  for (const r of readLocalReplies()) {
    if (validIds.includes(r.feedback_id)) {
      if (!grouped[r.feedback_id]) grouped[r.feedback_id] = [];
      grouped[r.feedback_id].push(r);
    }
  }
  return grouped;
}

export async function addUserFeedbackReply(
  feedbackId: string,
  message: string,
): Promise<FeedbackReply> {
  const clean = message.trim().slice(0, 2000);
  if (!clean) {
    throw new Error('Please write a reply before sending.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      throw new Error('AUTH_REQUIRED');
    }

    const { data, error } = await supabase
      .from('feedback_replies')
      .insert({
        feedback_id: feedbackId,
        user_id: authData.user.id,
        sender_role: 'user',
        message: clean,
      })
      .select('id, feedback_id, user_id, sender_role, message, created_at')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Could not send your reply.');
    }
    return data as FeedbackReply;
  }

  const reply: FeedbackReply = {
    id: crypto.randomUUID(),
    feedback_id: feedbackId,
    user_id: null,
    sender_role: 'user',
    message: clean,
    created_at: new Date().toISOString(),
  };
  writeLocalReplies([...readLocalReplies(), reply]);
  return reply;
}

