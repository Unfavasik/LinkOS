import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Crown, ArrowRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { IosIcon } from '../common/IosIcon';

/** Shown when a free user taps "Use this Template" on a Pro template. */
export const ProPaywallModal: React.FC<{
  templateName: string;
  templateId?: string;
  onClose: () => void;
}> = ({ templateName, templateId, onClose }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const modal = (
    <div
      className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Premium template required"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[#0B1B36]/55 backdrop-blur-sm"
      />
      <div className="ios-modal-solid relative w-full sm:max-w-sm bg-white border border-[#E5E5EA] rounded-t-3xl sm:rounded-2xl p-6 pb-8 sm:pb-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="flex justify-center">
          <IosIcon icon={Crown} color="orange" size="feature" />
        </div>
        <h2 className="mt-4 text-[18px] font-bold tracking-[-0.01em] text-[#111827]">Premium Template</h2>
        <p className="mt-1.5 text-[14px] leading-[1.45] text-[#6B7280]">
          <span className="font-semibold text-[#111827]">{templateName}</span> is a Premium template. Upgrade to Starter or Pro to unlock it and publish right away.
        </p>
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate(`/pricing?template=${templateId || ''}`);
          }}
          className="mt-5 w-full h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Lock className="w-4 h-4 text-white" aria-hidden="true" />
          View Plans &amp; Upgrade
          <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="mt-2.5 w-full h-10 rounded-xl text-[14px] font-medium text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
        >
          Maybe later
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
