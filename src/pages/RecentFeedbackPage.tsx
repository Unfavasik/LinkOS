import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import {
  AlertCircle,
  ArrowRight,
  Bug,
  CheckCircle2,
  ChevronRight,
  FileText,
  Heart,
  Inbox,
  Lightbulb,
  Loader2,
  LogIn,
  MessageSquare,
  MessageSquarePlus,
  PenSquare,
  RefreshCw,
  Search,
  Sparkles,
  ThumbsUp,
  UserPlus,
  X,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { FeedbackSidebar } from '../components/feedback/FeedbackSidebar';
import { FeedbackAuthPrompt } from '../components/feedback/FeedbackAuthPrompt';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { SeoHead } from '../components/common/SeoHead';
import { SkeletonListRows } from '../components/common/Skeleton';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { StorageService } from '../lib/storage';
import { shouldClearActiveUserOnAuthEvent } from '../lib/authSession';
import {
  fetchPublicFeedbackBoard,
  toggleFeedbackVote,
  type FeedbackStatus,
  type FeedbackType,
} from '../lib/feedback';
import {
  applyOptimisticVote,
  buildAuthRedirectUrl,
  extractFeedbackTitleAndBody,
  filterAndSortPublicFeedback,
  formatRelativeFeedbackTime,
  type FeedbackBoardSort,
  type PublicFeedbackItem,
} from '../lib/feedbackBoard';
import { formatAccountHandle } from '../lib/accountUsername';

interface Viewer {
  id: string;
  username: string;
  handle: string;
}

const TYPE_META: Record<
  FeedbackType,
  { label: string; icon: React.ElementType; color: IosIconColor }
> = {
  feature_request: { label: 'Feature Request', icon: Lightbulb, color: 'orange' },
  bug: { label: 'Bug Report', icon: Bug, color: 'red' },
  general: { label: 'Improvement', icon: FileText, color: 'green' },
  testimonial: { label: 'Testimonial', icon: Heart, color: 'purple' },
  complaint: { label: 'Concern', icon: AlertCircle, color: 'gray' },
};

const STATUS_STYLE: Record<FeedbackStatus, { label: string; dot: string; chip: string }> = {
  new: { label: 'New', dot: 'bg-[#007AFF]', chip: 'bg-[#007AFF]/10 text-[#007AFF]' },
  reviewed: { label: 'Reviewed', dot: 'bg-[#FF9500]', chip: 'bg-[#FF9500]/12 text-[#B26A00]' },
  planned: { label: 'Planned', dot: 'bg-[#AF52DE]', chip: 'bg-[#AF52DE]/12 text-[#7B2CBF]' },
  resolved: { label: 'Shipped', dot: 'bg-[#34C759]', chip: 'bg-[#34C759]/12 text-[#1D7A36]' },
  archived: { label: 'Archived', dot: 'bg-[#8E8E93]', chip: 'bg-[#8E8E93]/15 text-[#6B7280]' },
};

const TYPE_FILTERS: { id: 'all' | FeedbackType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'feature_request', label: 'Feature Requests' },
  { id: 'bug', label: 'Bug Reports' },
  { id: 'general', label: 'Improvements' },
  { id: 'testimonial', label: 'Testimonials' },
];

const STATUS_FILTERS: { id: 'all' | Exclude<FeedbackStatus, 'archived'>; label: string }[] = [
  { id: 'all', label: 'All statuses' },
  { id: 'planned', label: 'Planned' },
  { id: 'resolved', label: 'Shipped' },
  { id: 'reviewed', label: 'Reviewed' },
  { id: 'new', label: 'New' },
];

function getTypeMeta(type: string) {
  return TYPE_META[(type as FeedbackType) || 'general'] ?? TYPE_META.general;
}

function getStatusStyle(status: string) {
  return STATUS_STYLE[(status as FeedbackStatus) || 'new'] ?? STATUS_STYLE.new;
}

export const RecentFeedbackPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const pendingVoteParam = (searchParams.get('vote') || '').trim();
  const highlightParam = (searchParams.get('highlight') || '').trim();

  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [viewerLoading, setViewerLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | FeedbackType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | Exclude<FeedbackStatus, 'archived'>>('all');
  const [sort, setSort] = useState<FeedbackBoardSort>('trending');

  const [votingIds, setVotingIds] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(highlightParam || null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [authPrompt, setAuthPrompt] = useState<{ open: boolean; itemId: string | null; itemTitle: string }>({
    open: false,
    itemId: null,
    itemTitle: '',
  });

  const handledPendingVoteRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured || !supabase) {
      setViewer(null);
      setViewerLoading(false);
      return;
    }

    const client = supabase;
    const hydrateViewer = async (user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> | null } | null) => {
      if (!user) {
        if (active) {
          setViewer(null);
          setViewerLoading(false);
        }
        return;
      }
      try {
        const identity = await StorageService.resolveViewerIdentity(user);
        if (active) {
          setViewer({ id: identity.id, username: identity.username, handle: identity.handle });
        }
      } catch {
        if (active) {
          setViewer({ id: user.id, username: '', handle: 'Linkos Member' });
        }
      } finally {
        if (active) setViewerLoading(false);
      }
    };

    const syncUser = async () => {
      const cached = StorageService.getActiveUser();
      if (cached && active) {
        setViewer({
          id: cached.id,
          username: cached.username || '',
          handle: formatAccountHandle({
            accountUsername: cached.username,
            displayName: cached.business_name,
            fallback: 'Linkos Member',
          }),
        });
        setViewerLoading(false);
      }

      try {
        const { data, error } = await client.auth.getSession();
        if (error) {
          if (active) setViewerLoading(false);
          return;
        }
        if (data.session?.user) {
          await hydrateViewer(data.session.user);
        } else if (!cached) {
          await hydrateViewer(null);
        } else if (active) {
          setViewerLoading(false);
        }
      } catch {
        if (active) {
          if (!cached) setViewer(null);
          setViewerLoading(false);
        }
      }
    };

    void syncUser();
    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (shouldClearActiveUserOnAuthEvent(event, session)) {
        void hydrateViewer(null);
        return;
      }
      if (session?.user) {
        void hydrateViewer(session.user);
      }
    });
    const unsubActive = StorageService.subscribeActiveUser((activeUser) => {
      if (!active || !activeUser) return;
      if (activeUser.username) {
        setViewer((prev) =>
          prev && prev.id === activeUser.id
            ? {
                ...prev,
                username: activeUser.username || prev.username,
                handle: formatAccountHandle({
                  accountUsername: activeUser.username,
                  displayName: activeUser.business_name,
                  fallback: prev.handle || 'Linkos Member',
                }),
              }
            : prev,
        );
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      unsubActive();
    };
  }, []);

  const {
    data: items,
    error,
    isLoading,
    mutate,
  } = useSWR(['public-feedback-board', viewer?.id ?? 'guest'], () => fetchPublicFeedbackBoard(100), {
    revalidateOnFocus: true,
    refreshInterval: 30_000,
  });

  const handleToggleVote = useCallback(
    async (item: PublicFeedbackItem, opts?: { autoFromLogin?: boolean }) => {
      if (!viewer) {
        const { title } = extractFeedbackTitleAndBody(item.message);
        setAuthPrompt({ open: true, itemId: item.id, itemTitle: title });
        return;
      }

      if (votingIds[item.id]) return;

      // Optimistic toggle
      setVotingIds((prev) => ({ ...prev, [item.id]: true }));
      const previous = items ?? [];
      void mutate(applyOptimisticVote(previous, item.id), { revalidate: false });

      try {
        const result = await toggleFeedbackVote(item.id);
        void mutate(
          (current) =>
            (current ?? previous).map((entry) =>
              entry.id === item.id
                ? { ...entry, viewer_has_voted: result.voted, votes_count: result.votes_count }
                : entry,
            ),
          { revalidate: false },
        );
        const { title } = extractFeedbackTitleAndBody(item.message);
        if (opts?.autoFromLogin) {
          setBanner({
            tone: 'success',
            text: `Welcome back! Your upvote on "${title}" has been saved.`,
          });
        } else if (result.voted) {
          setBanner({
            tone: 'success',
            text: `Upvoted "${title}".`,
          });
        } else {
          setBanner({
            tone: 'info',
            text: `Removed your upvote from "${title}".`,
          });
        }
      } catch (err) {
        // Roll back optimistic state
        void mutate(previous, { revalidate: false });
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'AUTH_REQUIRED') {
          const { title } = extractFeedbackTitleAndBody(item.message);
          setAuthPrompt({ open: true, itemId: item.id, itemTitle: title });
        } else {
          setBanner({
            tone: 'error',
            text: msg || 'Could not update your vote right now. Please try again.',
          });
        }
      } finally {
        setVotingIds((prev) => {
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      }
    },
    [items, mutate, viewer, votingIds],
  );

  // Auto-complete a pending upvote when returning from /login or /signup with ?vote=<id>
  useEffect(() => {
    if (!pendingVoteParam || viewerLoading || !items) return;
    if (handledPendingVoteRef.current === `${viewer?.id ?? 'guest'}:${pendingVoteParam}`) return;

    const target = items.find((item) => item.id === pendingVoteParam);
    if (!target) {
      handledPendingVoteRef.current = `${viewer?.id ?? 'guest'}:${pendingVoteParam}`;
      return;
    }

    if (!viewer) {
      // Guest opened a ?vote=<id> link directly — prompt them to sign in cleanly
      handledPendingVoteRef.current = `guest:${pendingVoteParam}`;
      const { title } = extractFeedbackTitleAndBody(target.message);
      setAuthPrompt({ open: true, itemId: target.id, itemTitle: title });
      return;
    }

    handledPendingVoteRef.current = `${viewer.id}:${pendingVoteParam}`;
    setHighlightedId(target.id);

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('vote');
    setSearchParams(nextParams, { replace: true });

    const { title } = extractFeedbackTitleAndBody(target.message);
    if (target.viewer_has_voted) {
      setBanner({
        tone: 'info',
        text: `Welcome back! You already upvoted "${title}".`,
      });
    } else {
      void handleToggleVote(target, { autoFromLogin: true });
    }
  }, [handleToggleVote, items, pendingVoteParam, searchParams, setSearchParams, viewer, viewerLoading]);

  // Smooth scroll to highlighted item once loaded
  useEffect(() => {
    if (!highlightedId || !items?.length) return;
    const el = document.getElementById(`feedback-card-${highlightedId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedId, items]);

  // Auto-dismiss transient toast banner
  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 5000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const stats = useMemo(() => {
    const list = items ?? [];
    const total = list.length;
    const plannedOrShipped = list.filter((i) => i.status === 'planned' || i.status === 'resolved').length;
    const totalVotes = list.reduce((sum, i) => sum + i.votes_count, 0);
    const myVotes = list.filter((i) => i.viewer_has_voted).length;
    return { total, plannedOrShipped, totalVotes, myVotes };
  }, [items]);

  const visibleItems = useMemo(
    () =>
      filterAndSortPublicFeedback(items ?? [], {
        query,
        type: typeFilter,
        status: statusFilter,
        sort,
      }),
    [items, query, typeFilter, statusFilter, sort],
  );

  const hasActiveFilters = query.trim().length > 0 || typeFilter !== 'all' || statusFilter !== 'all';
  const loginReturnUrl = buildAuthRedirectUrl('login', '/help/feedback/recent');
  const signupReturnUrl = buildAuthRedirectUrl('signup', '/help/feedback/recent');

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <SeoHead
        title="Recent Feedback & Feature Requests | Linkos"
        description="Browse recent community feedback on Linkos, upvote ideas you want built next, and follow official replies from our product team."
      />
      <ScrollProgressBar />
      <PublicNavbar />

      <div className="px-3 sm:px-4 pt-6 pb-24 md:pb-12">
        <main className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-[215px_minmax(0,1fr)] gap-6 items-start">
            <ScrollReveal direction="left" distance={36} amount={0.1}>
              <FeedbackSidebar variant="recent" />
            </ScrollReveal>

            <div className="min-w-0 space-y-5">
              {/* Breadcrumb */}
              <nav
                aria-label="Breadcrumb"
                className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280]"
              >
                <Link to="/help" className="hover:text-[#007AFF] transition-colors">
                  Help Center
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
                <Link to="/help/feedback" className="hover:text-[#007AFF] transition-colors">
                  Feedback
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
                <span className="text-[#1C1C1E] font-medium">Recent Feedback</span>
              </nav>

              {/* Header */}
              <ScrollReveal direction="down" distance={28} amount={0.08} margin="0px 0px 0px 0px">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h1 className="text-[28px] font-bold tracking-[-0.02em] leading-[1.2] text-[#111827]">
                      Recent Feedback
                    </h1>
                    <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280]">
                      Upvote community ideas, see what&apos;s planned next, and read replies from the Linkos team.
                    </p>
                  </div>
                  <Link
                    to="/help/feedback"
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] transition-colors text-[14px] font-semibold text-white shrink-0 self-start sm:self-auto"
                  >
                    <PenSquare className="w-4 h-4" aria-hidden="true" />
                    <span>Share Feedback</span>
                  </Link>
                </div>
              </ScrollReveal>

              {/* Status Banner / Vote Confirmation */}
              {banner && (
                <div
                  role={banner.tone === 'error' ? 'alert' : 'status'}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] font-medium ${
                    banner.tone === 'success'
                      ? 'border-[#34C759]/25 bg-[#34C759]/[0.08] text-[#1D7A36]'
                      : banner.tone === 'error'
                        ? 'border-[#FF3B30]/25 bg-[#FF3B30]/[0.08] text-[#B91C1C]'
                        : 'border-[#007AFF]/20 bg-[#007AFF]/[0.07] text-[#0051A8]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {banner.tone === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : banner.tone === 'error' ? (
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{banner.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBanner(null)}
                    aria-label="Dismiss notification"
                    className="shrink-0 opacity-70 hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Account / Auth Strip */}
              {!viewerLoading && (
                <ScrollReveal direction="down" distance={20} amount={0.08} margin="0px 0px 0px 0px">
                  {viewer ? (
                    <section className="rounded-2xl border border-[#E5E5EA] bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <IosIcon icon={ThumbsUp} color="green" size="row" />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">
                            Signed in as {viewer.handle || 'Linkos Member'}
                          </p>
                          <p className="text-[12px] text-[#6B7280]">
                            {stats.myVotes > 0
                              ? `You've upvoted ${stats.myVotes} ${stats.myVotes === 1 ? 'idea' : 'ideas'} on the board.`
                              : 'Tap any thumbs-up button below to help prioritize what we build next.'}
                          </p>
                        </div>
                      </div>
                      <Link
                        to="/help/my-feedback"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] px-3 text-[13px] font-semibold text-[#1C1C1E] transition-colors shrink-0"
                      >
                        <Inbox className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
                        <span>My Feedback</span>
                      </Link>
                    </section>
                  ) : (
                    <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <IosIcon icon={LogIn} color="blue" size="feature" />
                        <div className="min-w-0">
                          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            Sign in to upvote community ideas
                          </h2>
                          <p className="mt-0.5 text-[13px] leading-[1.45] text-[#6B7280]">
                            Everyone can browse feedback. Sign in or create a free account to cast your vote and return right here.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={loginReturnUrl}
                          className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.08] hover:bg-[#007AFF]/[0.14] px-4 text-[13px] font-semibold text-[#007AFF] transition-colors"
                        >
                          <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sign In</span>
                        </Link>
                        <Link
                          to={signupReturnUrl}
                          className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] px-3.5 text-[13px] font-semibold text-[#1C1C1E] transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
                          <span>Create Account</span>
                        </Link>
                      </div>
                    </section>
                  )}
                </ScrollReveal>
              )}

              {/* Summary KPI Cards */}
              {!isLoading && items && (
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="rounded-2xl border border-[#E5E5EA] bg-white p-3.5 sm:p-4 flex flex-col justify-between">
                    <p className="text-[12px] font-medium leading-tight text-[#6B7280]">Community Ideas</p>
                    <p className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#1C1C1E] tabular-nums leading-none">
                      {stats.total}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E5E5EA] bg-white p-3.5 sm:p-4 flex flex-col justify-between">
                    <p className="text-[12px] font-medium leading-tight text-[#6B7280]">Planned &amp; Shipped</p>
                    <p className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#7B2CBF] tabular-nums leading-none">
                      {stats.plannedOrShipped}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E5E5EA] bg-white p-3.5 sm:p-4 flex flex-col justify-between">
                    <p className="text-[12px] font-medium leading-tight text-[#6B7280]">Total Upvotes</p>
                    <p className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#007AFF] tabular-nums leading-none">
                      {stats.totalVotes}
                    </p>
                  </div>
                </div>
              )}

              {/* Search, Sort & Filter Controls */}
              <section
                aria-label="Filter community feedback"
                className="rounded-2xl border border-[#E5E5EA] bg-white p-4 space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative w-full sm:w-auto sm:flex-1 min-w-0 shrink-0">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <input
                      id="recent-feedback-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search feature requests, bug fixes, or topics..."
                      aria-label="Search community feedback"
                      className="h-11 w-full rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] pl-10 pr-9 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none transition-colors focus:border-[#007AFF] focus:bg-white focus:ring-2 focus:ring-[#007AFF]/15"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#8E8E93] hover:bg-[#E5E5EA] hover:text-[#1C1C1E]"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor="recent-feedback-sort" className="sr-only">
                      Sort feedback
                    </label>
                    <select
                      id="recent-feedback-sort"
                      value={sort}
                      onChange={(e) => setSort(e.target.value as FeedbackBoardSort)}
                      className="h-11 flex-1 sm:flex-none rounded-xl border border-[#E5E5EA] bg-white px-3.5 text-[13px] font-semibold text-[#1C1C1E] outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15"
                    >
                      <option value="trending">Most Voted</option>
                      <option value="recent">Newest First</option>
                      <option value="replied">Team Replied</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => void mutate()}
                      aria-label="Refresh feedback list"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E5EA] bg-white text-[#6B7280] hover:bg-[#F2F2F7] hover:text-[#1C1C1E] transition-colors shrink-0"
                    >
                      <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Type filter pills */}
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by category">
                  {TYPE_FILTERS.map((tab) => {
                    const active = typeFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTypeFilter(tab.id)}
                        className={`h-8 rounded-lg px-3 text-[12.5px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#007AFF] text-white'
                            : 'bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Status filter row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2F2F7]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {STATUS_FILTERS.map((st) => {
                      const active = statusFilter === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStatusFilter(st.id)}
                          className={`h-7 rounded-full px-2.5 text-[12px] font-medium transition-colors ${
                            active
                              ? 'bg-[#1C1C1E] text-white'
                              : 'bg-white border border-[#E5E5EA] text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setTypeFilter('all');
                        setStatusFilter('all');
                      }}
                      className="text-[12px] font-semibold text-[#007AFF] hover:underline"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              </section>

              {/* Feedback Board List */}
              {error ? (
                <div role="alert" className="rounded-2xl border border-[#E5E5EA] bg-white p-8 text-center">
                  <div className="flex justify-center">
                    <IosIcon icon={AlertCircle} color="red" size="feature" />
                  </div>
                  <h2 className="mt-3.5 text-[16px] font-semibold text-[#1C1C1E]">
                    Could not load recent feedback
                  </h2>
                  <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#6B7280]">
                    Please check your connection and try refreshing.
                  </p>
                  <button
                    type="button"
                    onClick={() => void mutate()}
                    className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-5 text-[14px] font-semibold text-white transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              ) : isLoading || !items ? (
                <div
                  className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden"
                  aria-label="Loading recent feedback"
                  aria-live="polite"
                >
                  <SkeletonListRows rows={5} withAvatar />
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E5EA] bg-white p-8 text-center">
                  <div className="flex justify-center">
                    <IosIcon icon={hasActiveFilters ? Search : Inbox} color="blue" size="feature" />
                  </div>
                  <h2 className="mt-3.5 text-[16px] font-semibold text-[#1C1C1E]">
                    {hasActiveFilters ? 'No matching feedback found' : 'No public feedback yet'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-sm text-[13px] leading-[1.45] text-[#6B7280]">
                    {hasActiveFilters
                      ? 'Try clearing your search or switching filters, or submit this idea yourself.'
                      : 'All submitted feedback is reviewed privately by our team. Featured items published by admins appear here.'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          setTypeFilter('all');
                          setStatusFilter('all');
                        }}
                        className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] px-4 text-[13px] font-semibold text-[#1C1C1E] transition-colors"
                      >
                        Clear Filters
                      </button>
                    )}
                    <Link
                      to="/help/feedback"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[13px] font-semibold text-white transition-colors"
                    >
                      <PenSquare className="w-4 h-4" aria-hidden="true" />
                      <span>Share Feedback</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleItems.map((item, idx) => {
                    const meta = getTypeMeta(item.feedback_type);
                    const statusStyle = getStatusStyle(item.status);
                    const { title, body } = extractFeedbackTitleAndBody(item.message);
                    const isHighlighted = highlightedId === item.id;
                    const isVoting = Boolean(votingIds[item.id]);

                    return (
                      <ScrollReveal
                        key={item.id}
                        direction="down"
                        distance={22}
                        delay={Math.min(idx * 0.03, 0.14)}
                        amount={0.05}
                        margin="0px 0px 0px 0px"
                      >
                        <article
                          id={`feedback-card-${item.id}`}
                          className={`rounded-2xl border bg-white p-4 sm:p-5 transition-all ${
                            isHighlighted
                              ? 'border-[#007AFF] ring-2 ring-[#007AFF]/20'
                              : 'border-[#E5E5EA] hover:border-[#D1D1D6]'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            {/* Category Icon */}
                            <IosIcon icon={meta.icon} color={meta.color} size="row" className="mt-0.5 shrink-0" />

                            {/* Content */}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-snug">
                                  {title}
                                </h2>
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle.chip}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} aria-hidden="true" />
                                  {statusStyle.label}
                                </span>
                              </div>

                              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280]">
                                <span className="font-medium text-[#3C3C43]">{meta.label}</span>
                                <span aria-hidden="true">·</span>
                                <span>by {item.author_label}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatRelativeFeedbackTime(item.created_at)}</span>
                              </p>

                              {body && (
                                <p className="mt-2.5 text-[14px] leading-[1.5] text-[#3C3C43] whitespace-pre-wrap">
                                  {body}
                                </p>
                              )}

                              {item.admin_response && (
                                <div className="mt-3.5 rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.05] px-3.5 py-3">
                                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#007AFF]">
                                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Linkos Team Reply</span>
                                  </div>
                                  <p className="mt-1 text-[13.5px] leading-[1.45] text-[#1C1C1E] whitespace-pre-wrap">
                                    {item.admin_response}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Interactive Upvote Pill */}
                            <button
                              type="button"
                              onClick={() => void handleToggleVote(item)}
                              disabled={isVoting}
                              aria-pressed={item.viewer_has_voted}
                              aria-label={`${item.viewer_has_voted ? 'Remove upvote from' : 'Upvote'} ${title} (${item.votes_count} votes)`}
                              className={`flex flex-col items-center justify-center min-w-[58px] h-[58px] rounded-2xl border px-2.5 transition-all shrink-0 cursor-pointer active:scale-95 disabled:opacity-60 ${
                                item.viewer_has_voted
                                  ? 'border-[#007AFF] bg-[#007AFF] text-white shadow-xs'
                                  : 'border-[#E5E5EA] bg-[#F2F2F7]/80 text-[#1C1C1E] hover:border-[#007AFF]/40 hover:bg-[#007AFF]/[0.07] hover:text-[#007AFF]'
                              }`}
                            >
                              {isVoting ? (
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <ThumbsUp
                                  className={`w-4 h-4 ${item.viewer_has_voted ? 'fill-white/20' : ''}`}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="mt-1 text-[13px] font-bold tabular-nums leading-none">
                                {item.votes_count}
                              </span>
                            </button>
                          </div>
                        </article>
                      </ScrollReveal>
                    );
                  })}
                </div>
              )}

              {/* Bottom cross-link card */}
              <ScrollReveal direction="down" distance={20} amount={0.1}>
                <Link
                  to="/help/feedback"
                  className="flex items-center gap-3.5 rounded-2xl border border-[#E5E5EA] bg-white px-5 py-4 hover:bg-[#F9F9FB] transition-colors"
                >
                  <IosIcon icon={MessageSquarePlus} color="orange" size="row" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#1C1C1E]">
                      Don&apos;t see your idea listed yet?
                    </p>
                    <p className="text-[12.5px] text-[#6B7280]">
                      Share your suggestion or bug report directly with the Linkos product team
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                </Link>
              </ScrollReveal>
            </div>
          </div>
        </main>
      </div>

      <MobileTabBar active="Resources" />

      <FeedbackAuthPrompt
        open={authPrompt.open}
        itemId={authPrompt.itemId}
        itemTitle={authPrompt.itemTitle}
        returnPath="/help/feedback/recent"
        onClose={() => setAuthPrompt((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};
