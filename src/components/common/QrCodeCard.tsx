import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Download, Printer, ExternalLink, QrCode as QrIcon } from 'lucide-react';
import { Profile } from '../../types';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import { triggerHaptic } from '../../lib/haptics';

interface QrCodeCardProps {
  profile: Profile;
  compact?: boolean;
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({ profile, compact = false }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const fullUrl = fullSlugUrl(profile.username);
  const shortUrl = displaySlugUrl(profile.username);

  useEffect(() => {
    QRCode.toDataURL(fullUrl, {
      width: 480,
      margin: 1.5,
      color: {
        dark: '#111827',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url: string) => setQrDataUrl(url))
      .catch((err: Error) => console.error('QR code generation error:', err));
  }, [fullUrl]);

  const handleCopy = () => {
    triggerHaptic('selection');
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    triggerHaptic('success');
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${profile.username}-linkos-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrint = () => {
    triggerHaptic('selection');
    window.print();
  };

  if (compact) {
    return (
      <div className="qr-light-surface flex flex-col items-center bg-white dark:bg-white p-4 rounded-[16px] border border-[#e5e8ed] shadow-xs">
        {qrDataUrl?.trim() ? (
          <img
            src={qrDataUrl.trim()}
            alt={`QR code for ${profile.business_name}`}
            className="w-28 h-28 object-contain rounded-md"
          />
        ) : (
          <div className="w-28 h-28 bg-[#f7f8fa] animate-pulse rounded-md flex items-center justify-center">
            <QrIcon className="w-6 h-6 text-[#8e8e93]" />
          </div>
        )}
        <span className="text-xs font-mono text-[#646b78] mt-2 truncate max-w-[140px]">
          {shortUrl}
        </span>
      </div>
    );
  }

  return (
    <div className="d21-settings-card bg-white dark:bg-[#141416] rounded-[20px] p-6 md:p-7 max-w-xl mx-auto">
      {/* Printable Card Area */}
      <div
        ref={printRef}
        className="p-6 md:p-7 border border-[#e5e8ed] dark:border-white/[0.08] rounded-[16px] bg-gradient-to-b from-[#f7f8fa] to-white dark:from-[#1c1c1e] dark:to-[#141416] text-center flex flex-col items-center"
      >
        {/* Business Logo or Badge */}
        {profile.logo_url?.trim() ? (
          <img
            src={profile.logo_url.trim()}
            alt={profile.business_name}
            className="w-16 h-16 rounded-full object-cover border-2 border-white dark:border-white/20 shadow-xs mb-3"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#17181c] dark:bg-white text-white dark:text-[#17181c] flex items-center justify-center text-xl font-bold mb-3">
            {profile.business_name.charAt(0)}
          </div>
        )}

        <h3 className="d21-display text-xl font-bold text-[#17181c] dark:text-white tracking-tight">
          {profile.business_name}
        </h3>
        <p className="text-xs text-[#646b78] dark:text-[#8e8e93] mt-0.5 max-w-xs">
          {profile.category} • {profile.city}, {profile.state}
        </p>

        {/* QR Code Graphic — always pure white surface */}
        <div className="qr-light-surface my-5 p-3 bg-white dark:bg-white rounded-[16px] shadow-xs border border-[#e5e8ed] inline-block">
          {qrDataUrl?.trim() ? (
            <img
              src={qrDataUrl.trim()}
              alt={`QR Code for ${profile.business_name}`}
              className="w-48 h-48 md:w-56 md:h-56 object-contain"
            />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center bg-[#f7f8fa] animate-pulse">
              <QrIcon className="w-10 h-10 text-[#9aa1ad]" />
            </div>
          )}
        </div>

        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">
            Scan to view products &amp; WhatsApp
          </p>
          <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 bg-[#f7f8fa] dark:bg-white/[0.08] border border-[#e5e8ed] dark:border-white/[0.08] rounded-full text-xs font-mono text-[#17181c] dark:text-white">
            <span>{shortUrl}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium text-[#17181c] dark:text-[#f4f4f5] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-[#34C759] shrink-0" /> : <Copy className="w-4 h-4 text-[#646b78] dark:text-[#8e8e93] shrink-0" />}
          <span>{copied ? 'Copied!' : 'Copy Link'}</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium text-[#17181c] dark:text-[#f4f4f5] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#646b78] dark:text-[#8e8e93] shrink-0" />
          <span>Download PNG</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="d21-btn-primary col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-[12px] text-[14px] font-semibold text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] cursor-pointer"
        >
          <Printer className="w-4 h-4 shrink-0" />
          <span>Print Standee</span>
        </button>
      </div>

      <div className="mt-4 text-center">
        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => triggerHaptic('selection')}
          className="inline-flex items-center gap-1 min-h-[28px] px-2 rounded-md text-xs text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          <span>Open public link in new tab</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
