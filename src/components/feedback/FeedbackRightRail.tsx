import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bug, Check, FileText, Lightbulb, ThumbsUp } from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
const WHY_POINTS = [
  'Helps us improve faster',
  "Brings new features you'll love",
  'Makes Linkos better for everyone',
  "You're shaping the future!",
];

const RECENT: { icon: React.ElementType; color: IosIconColor; title: string; tag: string; time: string; votes: number }[] = [
  { icon: Lightbulb, color: 'orange', title: 'Dark mode for editor', tag: 'Feature Request', time: '2 days ago', votes: 42 },
  { icon: Bug, color: 'red', title: 'Mobile menu issue', tag: 'Bug Report', time: '4 days ago', votes: 18 },
  { icon: Lightbulb, color: 'purple', title: 'More eCommerce templates', tag: 'Feature Request', time: '6 days ago', votes: 36 },
  { icon: FileText, color: 'green', title: 'Custom domain guide', tag: 'Improvement', time: '1 week ago', votes: 24 },
  { icon: Lightbulb, color: 'blue', title: 'Multi-language support', tag: 'Feature Request', time: '1 week ago', votes: 31 },
];

/**
 * Right rail next to the form — "why it matters" pitch and a recent
 * community feedback list.
 */
export const FeedbackRightRail: React.FC = () => {
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white border border-[#E5E5EA] p-5" aria-labelledby="why-matters">
        <div className="flex items-center gap-3">
          <IosIcon icon={Check} color="blue" size="feature" />
          <h2 id="why-matters" className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Why Your Feedback Matters?</h2>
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
        <div className="flex items-center justify-between">
          <h2 id="recent-feedback" className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Recent Feedback</h2>
          <Link to="/resources" className="flex items-center gap-1 text-[13px] font-semibold text-[#007AFF] hover:text-[#0066D6]">
            View All
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-[#E5E5EA]">
          {RECENT.map((item) => (
            <li key={item.title} className="flex items-center gap-3 py-3">
              <IosIcon icon={item.icon} color={item.color} size="row" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-[#1C1C1E]">{item.title}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280]">
                  <span>{item.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.time}</span>
                </p>
              </div>
              <span className="flex items-center gap-1 text-[12px] font-semibold text-[#6B7280] tabular-nums shrink-0">
                <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                {item.votes}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
