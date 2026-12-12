import React, { useState, useEffect } from 'react';
import { X, Copy, Check, MessageCircle, QrCode as QrIcon, Share2 } from 'lucide-react';
import QRCode from 'qrcode';
import { Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { fullSlugUrl } from '../../lib/siteConfig';
import { IosIcon } from '../common/IosIcon';

interface ShareModalProps {
  profile: Profile;
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ profile, isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [showQr, setShowQr] = useState(false);

  const fullUrl = fullSlugUrl(profile.username);

  useEffect(() => {
    if (isOpen) {
      QRCode.toDataURL(fullUrl, {
        width: 320,
        margin: 1.5,
        color: { dark: '#111827', light: '#FFFFFF' },
      }).then(setQrUrl).catch(console.error);
    }
  }, [isOpen, fullUrl]);

  if (!isOpen) return null;

  const handleCopy = () => {
    StorageService.recordAnalyticsEvent(profile.id, 'share_click', { method: 'copy_link' });
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    StorageService.recordAnalyticsEvent(profile.id, 'share_click', { method: 'whatsapp' });
    const text = `Check out ${profile.business_name} on LinkOS: ${fullUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share business page"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs animate-in fade-in"
    >
      <div
        className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl border border-[#E5E5EA] text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E5EA]">
          <div className="flex items-center gap-2.5">
            <IosIcon icon={Share2} color="blue" size="compact" />
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              Share Business Page
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-full text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between p-3 bg-[#F2F2F7] border border-[#E5E5EA] rounded-xl text-[13px] font-mono text-[#1C1C1E] select-all mb-4">
            <span className="truncate mr-2">{fullUrl}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="p-1.5 rounded-lg bg-white border border-[#E5E5EA] hover:bg-[#F9F9FB] text-[#007AFF] transition-colors shrink-0"
              aria-label="Copy link"
              title="Copy"
            >
              {copied ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="flex items-center justify-center gap-2 h-11 px-3 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] text-white font-semibold text-[14px] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => setShowQr(!showQr)}
              className="flex items-center justify-center gap-2 h-11 px-3 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] font-medium text-[14px] border border-[#E5E5EA] transition-colors"
            >
              <QrIcon className="w-4 h-4 text-[#007AFF]" />
              <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
            </button>
          </div>

          {showQr && qrUrl?.trim() && (
            <div className="mt-4 p-3.5 bg-[#F2F2F7] rounded-2xl border border-[#E5E5EA] inline-block animate-in fade-in zoom-in-95">
              <img src={qrUrl.trim()} alt="QR Code" className="w-44 h-44 object-contain mx-auto rounded-lg bg-white p-1.5" />
              <p className="text-[12px] text-[#6B7280] mt-2">Scan with any phone camera</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
