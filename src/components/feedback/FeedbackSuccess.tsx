import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bug,
  Check,
  ChevronRight,
  Copy,
  LifeBuoy,
  Lightbulb,
  MessageSquareHeart,
  PlusCircle,
  Users,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { LinkOsLogo } from '../common/LinkOsLogo';
import { useAppTheme } from '../../lib/appTheme';

const NEXT_STEPS = [
  { title: 'Feedback received', desc: 'Your submission is logged in our queue.' },
  { title: 'Team review', desc: 'Our product team reviews every note.' },
  { title: 'Status updates', desc: 'We notify you when related updates ship.' },
];

const EXPLORE: Array<{ icon: React.ElementType; color: IosIconColor; title: string; desc: string; to: string }> = [
  { icon: Lightbulb, color: 'orange', title: 'Request a Feature', desc: 'Share an idea for Linkos', to: '/help/feedback?type=feature' },
  { icon: Bug, color: 'red', title: 'Report a Bug', desc: 'Flag something not working', to: '/help/feedback?type=bug' },
  { icon: BookOpen, color: 'green', title: "Read What's New", desc: 'See recent platform updates', to: '/announcements' },
  { icon: Users, color: 'purple', title: 'Browse Guides', desc: 'Step-by-step setup guides', to: '/resources' },
];

export const FeedbackSuccess: React.FC<{ ticketId: string; onReset: () => void }> = ({ ticketId, onReset }) => {
  const [copied, setCopied] = React.useState(false);
  const { isDark } = useAppTheme();

  const copyTicket = async () => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const submittedAt = new Date().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <section
      className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-6 sm:p-8 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.10)]"
      aria-live="polite"
    >
      <div className="max-w-2xl mx-auto text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#34C759] shadow-[0_10px_24px_-8px_rgba(52,199,89,0.55)]">
          <Check className="w-8 h-8 text-white" strokeWidth={2.75} aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-[28px] font-bold tracking-[-0.025em] text-[#111113] dark:text-white text-balance">
          Thank you for your feedback
        </h1>
        <p className="mt-2 text-[14px] leading-[1.5] text-[#6B7280] dark:text-[#9CA3AF] max-w-md mx-auto">
          Your submission has been recorded. Every suggestion helps us refine Linkos for businesses and creators.
        </p>

        {/* Private lookup reference */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-black/[0.07] dark:border-white/[0.09] bg-[#F9F9FB] dark:bg-[#1C1C1F] p-4 text-left">
          <IosIcon icon={MessageSquareHeart} color="blue" size="feature" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
              Private feedback reference — save this to check for a reply
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-[15px] font-semibold text-[#111113] dark:text-white">
              <span className="truncate">{ticketId}</span>
              <button
                type="button"
                onClick={copyTicket}
                aria-label="Copy private feedback reference"
                className="text-[#8E8E93] hover:text-[#007AFF] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4" />}
              </button>
            </p>
          </div>
          <div className="sm:text-right">
            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] text-[12px] font-semibold">
              Submitted
            </span>
            <p className="mt-1 text-[12px] text-[#8E8E93] dark:text-[#71717A]">{submittedAt}</p>
          </div>
        </div>

        {/* Next steps */}
        <div className="mt-8">
          <h2 className="text-[16px] font-semibold text-[#111113] dark:text-white">What happens next</h2>
          <ol className="mt-4 grid sm:grid-cols-3 gap-4 text-left">
            {NEXT_STEPS.map((step, i) => (
              <li
                key={step.title}
                className="flex items-start gap-3 rounded-xl border border-black/[0.07] dark:border-white/[0.09] bg-[#F9F9FB] dark:bg-[#1C1C1F] p-3.5"
              >
                <span
                  className={`flex w-7 h-7 rounded-full items-center justify-center text-[13px] font-semibold shrink-0 ${
                    i === 0
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#6B7280] dark:text-[#A1A1AA]'
                  }`}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#111113] dark:text-white leading-snug">{step.title}</p>
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-[#6B7280] dark:text-[#9CA3AF]">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Actions */}
        <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={`/help/my-feedback?reference=${encodeURIComponent(ticketId)}`}
            className="h-12 px-6 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] shadow-[0_6px_20px_-4px_rgba(0,122,255,0.45)] transition-all text-[15px] font-semibold text-white flex items-center justify-center gap-2"
          >
            <LifeBuoy className="w-4 h-4" aria-hidden="true" />
            Track My Feedback
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onReset}
            className="h-12 px-6 rounded-xl border border-black/[0.09] dark:border-white/[0.12] bg-white dark:bg-[#1C1C1F] hover:bg-[#F5F5F7] dark:hover:bg-[#27272A] transition-colors text-[15px] font-medium text-[#111113] dark:text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
            Submit More Feedback
          </button>
        </div>
      </div>

      {/* Explore */}
      <div className="mt-8 rounded-2xl bg-[#F9F9FB] dark:bg-[#1C1C1F] border border-black/[0.07] dark:border-white/[0.09] p-5 text-left">
        <h2 className="text-[16px] font-semibold text-[#111113] dark:text-white">Explore more</h2>
        <div className="mt-3.5 grid sm:grid-cols-2 md:grid-cols-4 gap-3">
          {EXPLORE.map((card) => (
            <Link
              key={card.title}
              to={card.to}
              onClick={onReset}
              className="rounded-xl border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-4 hover:border-[#007AFF]/45 transition-colors"
            >
              <div className="flex items-center justify-between">
                <IosIcon icon={card.icon} color={card.color} size="row" />
                <ChevronRight className="w-4 h-4 text-[#C7C7CC] dark:text-[#52525B]" aria-hidden="true" />
              </div>
              <p className="mt-3 text-[14px] font-semibold text-[#111113] dark:text-white">{card.title}</p>
              <p className="mt-0.5 text-[12px] leading-[1.4] text-[#6B7280] dark:text-[#9CA3AF]">{card.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 pt-5 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3">
        <LinkOsLogo size="sm" tone={isDark ? 'light' : 'dark'} />
        <nav className="flex items-center gap-5 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]" aria-label="Footer">
          <Link to="/legal?policy=terms" className="hover:text-[#111113] dark:hover:text-white">Terms of Service</Link>
          <Link to="/legal?policy=privacy" className="hover:text-[#111113] dark:hover:text-white">Privacy Policy</Link>
          <Link to="/help" className="hover:text-[#111113] dark:hover:text-white">Help Center</Link>
        </nav>
      </footer>
    </section>
  );
};
