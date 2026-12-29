import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { DELETION_GRACE_DAYS } from '../../lib/accountDeletion';

const SHEET_SPRING = { type: 'spring' as const, stiffness: 390, damping: 36, mass: 0.85 };
const BACKDROP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface DeleteAccountSheetProps {
  open: boolean;
  onClose: () => void;
  /** User's email address (preferred) or fallback confirmation string. */
  confirmValue: string;
  /** Optional subtitle override for Linkos context. */
  description?: string;
  submitting?: boolean;
  error?: string | null;
  onConfirm: () => void | Promise<void>;
}

/**
 * 21st.dev-style bottom-sheet confirmation modal for permanent account deletion.
 * Matches the pure matte dark/light card system with email confirmation input,
 * circular close button, and paired Cancel / Delete pill actions.
 */
export const DeleteAccountSheet: React.FC<DeleteAccountSheetProps> = ({
  open,
  onClose,
  confirmValue,
  description,
  submitting = false,
  error = null,
  onConfirm,
}) => {
  const titleId = useId();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState('');

  const target = confirmValue.trim() || 'DELETE';
  const isEmailTarget = target.includes('@');
  const matches = isEmailTarget
    ? typed.trim().toLowerCase() === target.toLowerCase()
    : typed.trim().toUpperCase() === target.toUpperCase();
  const canDelete = matches && !submitting;

  useEffect(() => {
    if (!open) {
      setTyped('');
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, submitting]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDelete) return;
    void onConfirm();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: BACKDROP_EASE }}
            onClick={() => {
              if (!submitting) onClose();
            }}
            className="absolute inset-0 bg-black/55 dark:bg-black/70 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Floating bottom sheet card */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={SHEET_SPRING}
            className="relative z-10 w-full max-w-[440px] mx-2.5 mb-2.5 sm:mx-0 sm:mb-0 rounded-[26px] bg-white dark:bg-[#141416] text-[#17181c] dark:text-white shadow-[0_0_0_1px_rgba(16,21,36,0.08),0_20px_50px_rgba(17,27,51,0.18)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
            style={{
              paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            <form onSubmit={handleSubmit} className="px-5 pt-5">
              {/* Header row */}
              <div className="flex items-start justify-between gap-3">
                <h2
                  id={titleId}
                  className="d21-display text-[19.5px] font-semibold tracking-[-0.025em] leading-[1.2] text-[#17181c] dark:text-white pt-0.5"
                >
                  Delete account?
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  aria-label="Close delete account dialog"
                  className="w-9 h-9 -mr-1 -mt-1 shrink-0 rounded-full flex items-center justify-center bg-[#f2f3f5] dark:bg-white/[0.09] text-[#646b78] dark:text-white/75 hover:bg-[#e5e8ed] dark:hover:bg-white/[0.14] hover:text-[#17181c] dark:hover:text-white disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]"
                >
                  <X className="w-[17px] h-[17px]" strokeWidth={2} />
                </button>
              </div>

              {/* Description */}
              <p className="mt-2.5 text-[14.5px] leading-[1.45] text-[#646b78] dark:text-[#98989f]">
                {description ||
                  `This deletes your websites, products, and cancels any subscription. All data is permanently removed after ${DELETION_GRACE_DAYS} days and can’t be undone.`}
              </p>

              {/* Confirmation input */}
              <div className="mt-4">
                <label htmlFor={inputId} className="sr-only">
                  Type {target} to confirm
                </label>
                <input
                  ref={inputRef}
                  id={inputId}
                  type={isEmailTarget ? 'email' : 'text'}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={submitting}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={`Type ${target} to confirm`}
                  className="w-full h-[46px] rounded-[13px] px-3.5 bg-[#f7f8fa] dark:bg-[#1e1e22] border border-[#e5e8ed] dark:border-white/[0.08] text-[14.5px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#6e6e75] transition-colors outline-none focus:border-[#dc3545]/65 dark:focus:border-[#e55353]/55 focus:ring-2 focus:ring-[#dc3545]/15 dark:focus:ring-[#e55353]/20 disabled:opacity-60"
                />
              </div>

              {/* Inline error */}
              {error && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-[12px] bg-[#FF3B30]/[0.08] dark:bg-[#FF453A]/[0.12] px-3 py-2.5 text-[13px] text-[#d9363e] dark:text-[#ff6b63] leading-[1.4]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="h-[46px] rounded-full bg-[#f2f3f5] dark:bg-[#232327] border border-[#e5e8ed]/80 dark:border-white/[0.06] text-[14.5px] font-semibold text-[#17181c] dark:text-white hover:bg-[#e5e8ed] dark:hover:bg-[#2c2c32] active:scale-[0.985] disabled:opacity-50 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canDelete}
                  className={`h-[46px] rounded-full text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dc3545]/50 ${
                    canDelete
                      ? 'bg-[#d9363e] hover:bg-[#c52d35] dark:bg-[#d9464b] dark:hover:bg-[#c43a3f] text-white active:scale-[0.985] cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.12)]'
                      : 'bg-[#d9464b]/45 dark:bg-[#9f3f44]/55 text-white/60 cursor-not-allowed'
                  }`}
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{submitting ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
