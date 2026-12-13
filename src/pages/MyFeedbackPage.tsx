import React, { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, MessageSquareHeart, Search, Send } from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { ScrollProgressBar } from '../components/landing/ScrollMotion';
import { fetchFeedbackTracking, fetchMyFeedback, type FeedbackItem } from '../lib/feedback';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_STYLES: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700',
  reviewed: 'bg-amber-50 text-amber-700',
  planned: 'bg-violet-50 text-violet-700',
  resolved: 'bg-emerald-50 text-emerald-700',
  archived: 'bg-slate-100 text-slate-600',
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function feedbackLabel(value: string): string {
  return value.replace('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const MyFeedbackPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const reference = searchParams.get('reference')?.trim() || '';
  const [referenceDraft, setReferenceDraft] = useState(reference);
  const [referenceError, setReferenceError] = useState('');

  useEffect(() => setReferenceDraft(reference), [reference]);

  const { data: viewer, isLoading: viewerLoading } = useSWR(
    'my-feedback-viewer',
    async () => {
      if (!isSupabaseConfigured || !supabase) return null;
      const { data, error } = await supabase.auth.getUser();
      return error ? null : data.user;
    },
    { revalidateOnFocus: true },
  );

  const { data: myItems, error: inboxError, isLoading: inboxLoading } = useSWR(
    viewer?.id ? ['my-feedback', viewer.id] : null,
    fetchMyFeedback,
    { refreshInterval: 20_000, revalidateOnFocus: true },
  );

  const validReference = UUID_RE.test(reference) ? reference : '';
  const { data: tracked, error: trackingError, isLoading: trackingLoading } = useSWR(
    validReference ? ['feedback-tracking', validReference] : null,
    () => fetchFeedbackTracking(validReference),
    { refreshInterval: 20_000, revalidateOnFocus: true },
  );

  const handleTrack = (event: React.FormEvent) => {
    event.preventDefault();
    const value = referenceDraft.trim();
    if (!UUID_RE.test(value)) {
      setReferenceError('Enter the complete private reference ID shown after you submitted feedback.');
      return;
    }
    setReferenceError('');
    setSearchParams({ reference: value });
  };

  const clearReference = () => {
    setReferenceDraft('');
    setReferenceError('');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <SeoHead title="My Feedback & Replies | Linkos" description="Check Linkos feedback status and team replies." />
      <ScrollProgressBar />
      <PublicNavbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        <Link to="/help/feedback" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] hover:underline">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to feedback
        </Link>

        <header className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#007AFF]/10 text-[#007AFF]">
              <MessageSquareHeart className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-[25px] font-bold tracking-[-0.02em] text-[#111827]">My Feedback &amp; Replies</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-[#6B7280]">
                Team replies appear here. You can submit feedback without an account and track it with your private reference ID.
              </p>
            </div>
          </div>
        </header>

        <section className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-6" aria-labelledby="track-feedback-heading">
          <h2 id="track-feedback-heading" className="text-[17px] font-semibold text-[#1C1C1E]">Track a feedback reference</h2>
          <p className="mt-1 text-[13px] text-[#6B7280]">Guests can paste the private reference ID from the thank-you screen. Keep it private, like a password.</p>
          <form onSubmit={handleTrack} className="mt-3 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={referenceDraft}
              onChange={(event) => {
                setReferenceDraft(event.target.value);
                if (referenceError) setReferenceError('');
              }}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              aria-label="Feedback reference ID"
              className="min-w-0 flex-1 h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-[13px] font-mono text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
            />
            <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[14px] font-semibold text-white hover:bg-[#0066D6]">
              <Search className="h-4 w-4" aria-hidden="true" />
              Check reply
            </button>
          </form>
          {referenceError && <p role="alert" className="mt-2 text-[12px] font-medium text-red-600">{referenceError}</p>}

          {reference && !validReference && (
            <p role="alert" className="mt-3 text-[13px] text-amber-700">That reference ID is incomplete or invalid.</p>
          )}
          {validReference && trackingLoading && (
            <p className="mt-4 text-[13px] text-slate-500">Checking your feedback…</p>
          )}
          {validReference && trackingError && (
            <p role="alert" className="mt-4 text-[13px] text-red-600">Could not load this feedback right now. Please try again.</p>
          )}
          {validReference && !trackingLoading && !trackingError && tracked === null && (
            <p className="mt-4 text-[13px] text-slate-600">No feedback was found for that private reference. Check the ID and try again.</p>
          )}
          {validReference && tracked && (
            <div className="mt-4 rounded-xl border border-[#E5E5EA] bg-[#F8FAFC] p-4" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#1C1C1E]">{feedbackLabel(tracked.feedback_type)} feedback</p>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${STATUS_STYLES[tracked.status] || STATUS_STYLES.new}`}>
                  {tracked.status}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#6B7280]">Submitted {formatDate(tracked.created_at)}</p>
              {tracked.admin_response ? (
                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-blue-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Reply from the LinkOS team
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-slate-800">{tracked.admin_response}</p>
                </div>
              ) : (
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-white p-3 text-[13px] text-slate-600">
                  <Clock3 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  The team has received your feedback. There is no reply yet; this page checks for updates automatically.
                </p>
              )}
              <button type="button" onClick={clearReference} className="mt-3 text-[12px] font-medium text-[#007AFF] hover:underline">
                Clear reference
              </button>
            </div>
          )}
        </section>

        {viewer?.id ? (
          <section className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-6" aria-labelledby="my-feedback-list-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="my-feedback-list-heading" className="text-[17px] font-semibold text-[#1C1C1E]">Your signed-in submissions</h2>
                <p className="mt-1 text-[12px] text-[#6B7280]">Replies are also linked to your account.</p>
              </div>
              {viewer.email && <span className="max-w-full truncate rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-600">{viewer.email}</span>}
            </div>

            {inboxError ? (
              <p role="alert" className="mt-4 text-[13px] text-red-600">Could not load your feedback. Please refresh and try again.</p>
            ) : inboxLoading || !myItems ? (
              <p className="mt-4 text-[13px] text-slate-500">Loading your feedback…</p>
            ) : myItems.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-[13px] text-slate-600">You have not submitted feedback from this account yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {myItems.map((item: FeedbackItem) => (
                  <li key={item.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-[#1C1C1E]">{feedbackLabel(item.feedback_type)}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${STATUS_STYLES[item.status] || STATUS_STYLES.new}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-700">{item.message}</p>
                    <p className="mt-2 text-[11px] text-slate-500">Submitted {formatDate(item.created_at)}</p>
                    {item.admin_response ? (
                      <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3.5">
                        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-blue-700">
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          Reply from the LinkOS team
                        </p>
                        <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">{item.admin_response}</p>
                      </div>
                    ) : (
                      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-slate-500">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> Waiting for a team reply.
                      </p>
                    )}
                    <p className="mt-3 break-all font-mono text-[10px] text-slate-400">Private reference: {item.id}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : !viewerLoading ? (
          <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-[13px] leading-relaxed text-blue-900">
            Want a full history across devices? <Link to="/login" className="font-semibold underline">Sign in</Link>. Guests can still submit and track feedback using the private reference above.
          </div>
        ) : null}

        <Link to="/help/feedback" className="mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#007AFF] hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Submit more feedback
        </Link>
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
