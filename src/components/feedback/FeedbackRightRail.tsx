import React from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import {
  AlertCircle,
  ArrowRight,
  Bug,
  Check,
  FileText,
  Heart,
  Lightbulb,
  ThumbsUp,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { fetchPublicFeedbackBoard, type FeedbackType } from '../../lib/feedback';
import { extractFeedbackTitleAndBody, formatRelativeFeedbackTime } from '../../lib/feedbackBoard';

const WHY_POINTS = [
  'Helps us improve faster',
  "Brings new features you'll love",
  'Makes Linkos better for everyone',
  "You're shaping the future!",
];

const TYPE_STYLE: Record<FeedbackType, { icon: React.ElementType; color: IosIconColor; tag: string }> = {
  feature_request: { icon: Lightbulb, color: 'orange', tag: 'Feature Request' },
  bug: { icon: Bug, color: 'red', tag: 'Bug Report' },
  general: { icon: FileText, color: 'green', tag: 'Improvement' },
  testimonial: { icon: Heart, color: 'purple', tag: 'Testimonial' },
  complaint: { icon: AlertCircle, color: 'gray', tag: 'Feedback' },
};

/**
 * Right rail next to the form — "why it matters" pitch and a live recent
 * community feedback list linked to the dedicated View All page.
 */
export const FeedbackRightRail: React.FC = () => {
  const { data: items, isLoading } = useSWR(
    'public-feedback-rail',
    () => fetchPublicFeedbackBoard(5),
    { revalidateOnFocus: true, refreshInterval: 30_000 },
  );

  return (
    <div className="space-y-5">
      <section
        className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]"
        aria-labelledby="why-matters"
      >
        <div className="flex items-center gap-3">
          <IosIcon icon={Check} color="blue" size="feature" />
          <h2 id="why-matters" className="text-[16px] font-semibold tracking-[-0.015em] text-[#111113] dark:text-white">
            Why Your Feedback Matters
          </h2>
        </div>
        <ul className="mt-4 space-y-2.5">
          {WHY_POINTS.map((point) => (
            <li key={point} className="flex items-center gap-2.5 text-[13.5px] text-[#374151] dark:text-[#D4D4D8]">
              <span className="flex w-5 h-5 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] items-center justify-center shrink-0">
                <Check className="w-3 h-3" strokeWidth={2.75} aria-hidden="true" />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]"
        aria-labelledby="recent-feedback"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="recent-feedback" className="text-[16px] font-semibold tracking-[-0.015em] text-[#111113] dark:text-white">
            Recent Feedback
          </h2>
          <Link
            to="/help/feedback/recent"
            className="flex items-center gap-1 text-[13px] font-semibold text-[#007AFF] dark:text-[#60A5FA] hover:opacity-80 transition-opacity"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading && !items ? (
          <div className="mt-3 space-y-3" aria-label="Loading recent feedback">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex items-center gap-3 py-1.5 animate-pulse">
                <div className="h-9 w-9 rounded-[10px] bg-black/[0.06] dark:bg-white/[0.08] shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-3/4 rounded bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="h-2.5 w-1/2 rounded bg-black/[0.04] dark:bg-white/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        ) : !items || items.length === 0 ? (
          <div className="mt-3 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F9F9FB] dark:bg-[#1C1C1F] px-3.5 py-4 text-center">
            <p className="text-[13.5px] font-semibold text-[#111113] dark:text-white">No public feedback yet</p>
            <p className="mt-1 text-[12px] leading-[1.45] text-[#6B7280] dark:text-[#9CA3AF]">
              Submissions are reviewed privately first. Items published by our team will appear here.
            </p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            {items.slice(0, 5).map((item) => {
              const style = TYPE_STYLE[item.feedback_type] ?? TYPE_STYLE.general;
              const { title } = extractFeedbackTitleAndBody(item.message);
              return (
                <li key={item.id}>
                  <Link
                    to={`/help/feedback/recent?highlight=${encodeURIComponent(item.id)}`}
                    className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  >
                    <IosIcon icon={style.icon} color={style.color} size="row" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-[#111113] dark:text-[#F5F5F7] group-hover:text-[#007AFF] dark:group-hover:text-[#60A5FA] transition-colors">
                        {title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
                        <span>{style.tag}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeFeedbackTime(item.created_at)}</span>
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[12px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] group-hover:text-[#007AFF] dark:group-hover:text-[#60A5FA] tabular-nums shrink-0 transition-colors">
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      {item.votes_count}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
