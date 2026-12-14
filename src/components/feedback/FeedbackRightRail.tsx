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
      <section className="rounded-2xl bg-white border border-[#E5E5EA] p-5" aria-labelledby="why-matters">
        <div className="flex items-center gap-3">
          <IosIcon icon={Check} color="blue" size="feature" />
          <h2 id="why-matters" className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            Why Your Feedback Matters?
          </h2>
        </div>
        <ul className="mt-4 space-y-2.5">
          {WHY_POINTS.map((point) => (
            <li key={point} className="flex items-center gap-2.5 text-[14px] text-[#3C3C43]">
              <span className="flex w-5 h-5 rounded-full bg-[#34C759] items-center justify-center shrink-0">
                <Check className="w-3 h-3 text-white" strokeWidth={3} aria-hidden="true" />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-[#E5E5EA] bg-white p-5" aria-labelledby="recent-feedback">
        <div className="flex items-center justify-between gap-2">
          <h2 id="recent-feedback" className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            Recent Feedback
          </h2>
          <Link
            to="/help/feedback/recent"
            className="flex items-center gap-1 text-[13px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading && !items ? (
          <div className="mt-3 space-y-3" aria-label="Loading recent feedback">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex items-center gap-3 py-1.5 animate-pulse">
                <div className="h-9 w-9 rounded-[10px] bg-[#E5E5EA] shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-3/4 rounded bg-[#E5E5EA]" />
                  <div className="h-2.5 w-1/2 rounded bg-[#F2F2F7]" />
                </div>
              </div>
            ))}
          </div>
        ) : !items || items.length === 0 ? (
          <div className="mt-3 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-3.5 py-4 text-center">
            <p className="text-[13.5px] font-semibold text-[#1C1C1E]">No public feedback yet</p>
            <p className="mt-1 text-[12px] leading-[1.45] text-[#6B7280]">
              Submissions are reviewed privately first. Items published by our team will appear here.
            </p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[#E5E5EA]">
            {items.slice(0, 5).map((item) => {
              const style = TYPE_STYLE[item.feedback_type] ?? TYPE_STYLE.general;
              const { title } = extractFeedbackTitleAndBody(item.message);
              return (
                <li key={item.id}>
                  <Link
                    to={`/help/feedback/recent?highlight=${encodeURIComponent(item.id)}`}
                    className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-[#F2F2F7]/75"
                  >
                    <IosIcon icon={style.icon} color={style.color} size="row" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#1C1C1E] group-hover:text-[#007AFF] transition-colors">
                        {title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280]">
                        <span>{style.tag}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeFeedbackTime(item.created_at)}</span>
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[12px] font-semibold text-[#6B7280] group-hover:text-[#007AFF] tabular-nums shrink-0 transition-colors">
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
