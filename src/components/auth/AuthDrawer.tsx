import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { authDrawer, useAuthDrawerState } from '../../lib/authDrawerStore';
import { useAppTheme } from '../../lib/appTheme';
import { AuthPage } from '../../pages/AuthPage';

export const AuthDrawer: React.FC = () => {
  const { isOpen, redirectTo } = useAuthDrawerState();
  const { isDark } = useAppTheme();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') authDrawer.close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className={`fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4 ${
            isDark ? 'dark' : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to Linkos"
        >
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => authDrawer.close()}
            aria-hidden="true"
            className="fixed inset-0 bg-black/55 backdrop-blur-[3px]"
          />

          {/* 21st.dev-style bottom sheet on mobile, centered modal on desktop */}
          <motion.div
            initial={{ opacity: 0, y: 44 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className={`ios-modal-solid relative z-10 w-full sm:max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] border-t sm:border shadow-[0_-16px_48px_rgba(0,0,0,0.28)] sm:shadow-[0_24px_64px_rgba(0,0,0,0.32)] px-6 pt-7 pb-[max(1.75rem,env(safe-area-inset-bottom))] ${
              isDark
                ? 'bg-[#1C1C1F] border-white/[0.1] text-white'
                : 'bg-white border-black/[0.08] text-[#111113]'
            }`}
          >
            {/* Top-right circular close button (matching 21st.dev drawer) */}
            <button
              type="button"
              onClick={() => authDrawer.close()}
              aria-label="Close sign in drawer"
              className={`absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                isDark
                  ? 'border-white/[0.12] bg-white/[0.06] text-white/75 hover:bg-white/[0.12] hover:text-white'
                  : 'border-black/[0.08] bg-black/[0.04] text-[#6E6E73] hover:bg-black/[0.08] hover:text-[#111113]'
              }`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <AuthPage
              mode="drawer"
              drawerRedirectTo={redirectTo}
              onRequestClose={() => authDrawer.close()}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
