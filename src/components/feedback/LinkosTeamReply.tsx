import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { formatRelativeFeedbackTime } from '../../lib/feedbackBoard';
import { LinkosSymbol } from '../common/LinkosSymbol';

interface LinkosTeamReplyProps {
  message: string;
  timestamp?: string | null;
  className?: string;
}

/**
 * Compact, modern iOS / SaaS read-only reply bubble for official Linkos Team
 * responses on feedback cards (Recent Feedback and My Feedback).
 */
export const LinkosTeamReply: React.FC<LinkosTeamReplyProps> = ({
  message,
  timestamp,
  className = '',
}) => {
  const timeAgo = timestamp ? formatRelativeFeedbackTime(timestamp) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      className={`relative w-full overflow-hidden rounded-[18px] rounded-tl-[6px] border border-[#007AFF]/[0.16] dark:border-[#60A5FA]/[0.20] bg-gradient-to-br from-[#F0F7FF]/95 via-[#F8FBFF]/92 to-[#E8F2FF]/88 dark:from-[#0A84FF]/[0.16] dark:via-[#151C2C]/88 dark:to-[#0F172A]/82 backdrop-blur-md pl-4 pr-3.5 py-2.5 sm:pl-[18px] sm:pr-4 sm:py-3 shadow-[0_2px_12px_-4px_rgba(0,122,255,0.12),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-8px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)] ${className}`}
    >
      {/* Thin brand-blue accent line on the left edge */}
      <span
        aria-hidden="true"
        className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-[#007AFF] to-[#1044FC] dark:from-[#5AC8FA] dark:to-[#0A84FF]"
      />

      {/* Header: Linkos badge + verified check + name + Official pill + time ago */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.08] dark:ring-white/[0.14]">
            <LinkosSymbol
              size={24}
              withBg
              className="h-6 w-6 rounded-full overflow-hidden select-none"
            />
            <span
              aria-label="Verified"
              className="absolute -bottom-0.5 -right-0.5 flex h-[11px] w-[11px] items-center justify-center rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white ring-[1.5px] ring-white dark:ring-[#151C2C]"
            >
              <Check className="h-[7px] w-[7px]" strokeWidth={3.5} aria-hidden="true" />
            </span>
          </span>

          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[#111113] dark:text-white">
              Linkos Team
            </span>
            <span className="inline-flex shrink-0 items-center rounded-full border border-[#007AFF]/20 dark:border-[#60A5FA]/25 bg-[#007AFF]/[0.08] dark:bg-[#0A84FF]/[0.18] px-1.5 py-[1px] text-[10px] font-semibold leading-[1.35] text-[#0066D6] dark:text-[#7CC4FF]">
              Official
            </span>
          </div>
        </div>

        {timeAgo && (
          <span className="shrink-0 whitespace-nowrap text-[11.5px] font-medium text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            {timeAgo}
          </span>
        )}
      </div>

      {/* Reply body */}
      <p className="mt-1.5 whitespace-pre-wrap break-words text-[14.5px] sm:text-[15px] leading-[1.5] text-[#111113] dark:text-[#F4F6FA]">
        {message}
      </p>
    </motion.div>
  );
};
