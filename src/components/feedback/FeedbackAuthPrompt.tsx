import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, ShieldCheck, ThumbsUp, UserPlus, X } from 'lucide-react';
import { IosIcon } from '../common/IosIcon';
import { buildAuthRedirectUrl } from '../../lib/feedbackBoard';

interface FeedbackAuthPromptProps {
  open: boolean;
  itemId: string | null;
  itemTitle: string;
  returnPath?: string;
  onClose: () => void;
}

/**
 * Portal-mounted Apple iOS sign-in prompt shown when a guest taps Upvote on
 * the Recent Feedback community board. Preserves the exact feedback ID in the
 * `?redirect=` parameter so the user returns and their vote saves automatically.
 */
export const FeedbackAuthPrompt: React.FC<FeedbackAuthPromptProps> = ({
  open,
  itemId,
  itemTitle,
  returnPath = '/help/feedback/recent',
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const loginHref = buildAuthRedirectUrl('login', returnPath, itemId || undefined);
  const signupHref = buildAuthRedirectUrl('signup', returnPath, itemId || undefined);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-auth-prompt-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close sign in prompt"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
      />

      {/* Sheet / Dialog */}
      <div className="relative z-10 w-full sm:max-w-[420px] rounded-t-[24px] sm:rounded-[24px] border border-[#E5E5EA] bg-white shadow-2xl overflow-hidden">
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[#D1D1D6]" />
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <IosIcon icon={ThumbsUp} color="blue" size="feature" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7] text-[#6B7280] hover:bg-[#E5E5EA] hover:text-[#1C1C1E] transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <h2
            id="feedback-auth-prompt-title"
            className="mt-4 text-[20px] font-bold tracking-[-0.02em] text-[#111827]"
          >
            Sign in to upvote
          </h2>
          <p className="mt-1.5 text-[14px] leading-[1.45] text-[#6B7280]">
            One upvote per Linkos account keeps community priorities fair. After you sign in, we&apos;ll bring you
            right back and save your vote automatically.
          </p>

          {itemTitle && (
            <div className="mt-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7]/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                Selected feedback
              </p>
              <p className="mt-0.5 text-[14px] font-semibold text-[#1C1C1E] line-clamp-2">{itemTitle}</p>
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            <Link
              to={loginHref}
              onClick={onClose}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[14px] font-semibold text-white transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign In to Vote</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to={signupHref}
              onClick={onClose}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.08] hover:bg-[#007AFF]/[0.14] px-4 text-[14px] font-semibold text-[#007AFF] transition-colors"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Create Free Account</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-full items-center justify-center rounded-xl text-[13px] font-medium text-[#6B7280] hover:bg-[#F2F2F7] hover:text-[#1C1C1E] transition-colors"
            >
              Maybe later
            </button>
          </div>
        </div>

        <div className="border-t border-[#E5E5EA] bg-[#F9F9FB] px-5 py-3 flex items-center gap-2 text-[12px] text-[#6B7280]">
          <ShieldCheck className="w-4 h-4 text-[#34C759] shrink-0" aria-hidden="true" />
          <span>Your email stays private and is never shown on public feedback.</span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
