import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Printer,
  Copy,
  Check,
  Sparkles,
  QrCode,
  Link2,
} from 'lucide-react';
import { Profile } from '../../types';
import { QrCodeCard } from '../../components/common/QrCodeCard';
import { IosIcon } from '../../components/common/IosIcon';

export const QrCodePage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const [copied, setCopied] = useState(false);

  if (!profile) {
    return (
      <div className="p-8 text-center text-[14px] text-[#6B7280]">
        Loading QR Code generator...
      </div>
    );
  }

  const username = profile.username || 'anant';
  const fullUrl = `${window.location.origin}/${username}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
        <div className="flex items-center gap-3.5">
          <IosIcon icon={QrCode} color="teal" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              QR Code &amp; Counter Standee
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
              Generate printable QR codes for shop counters, vehicle stickers, and packaging.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[14px] font-semibold text-[#1C1C1E] transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4 text-[#007AFF]" />}
            <span>{copied ? 'Copied' : 'Copy URL'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
          >
            <Printer className="w-4 h-4 text-white" />
            <span>Print Standee</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Standee Card Preview */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-sm">
            <div id="printable-standee-section">
              <QrCodeCard profile={profile} />
            </div>
          </div>
        </div>

        {/* Placement Guide & Direct Link */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
            <div className="flex items-center gap-3 mb-3.5">
              <IosIcon icon={Sparkles} color="orange" size="row" />
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Counter Standee Best Practices
              </h2>
            </div>
            <ul className="space-y-3 text-[14px] text-[#3C3C43] leading-[1.45]">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#007AFF] mt-2 shrink-0" />
                <span>
                  <strong className="font-semibold text-[#1C1C1E]">Billing Counter:</strong> Place an acrylic standee next to your payment code so customers scan while waiting.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#007AFF] mt-2 shrink-0" />
                <span>
                  <strong className="font-semibold text-[#1C1C1E]">Packaging &amp; Bags:</strong> Print stickers on boxes or carry bags for repeated customer re-orders.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#007AFF] mt-2 shrink-0" />
                <span>
                  <strong className="font-semibold text-[#1C1C1E]">Vehicle Decals:</strong> Place QR stickers on rear windows for drive-by discovery.
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
            <div className="flex items-center gap-3 mb-3">
              <IosIcon icon={Link2} color="blue" size="row" />
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Direct Link
              </h2>
            </div>
            <div className="p-3.5 bg-[#F2F2F7] rounded-xl border border-[#E5E5EA] font-mono text-[13px] text-[#1C1C1E] break-all select-all">
              {fullUrl}
            </div>
            <p className="text-[13px] text-[#6B7280] mt-2 leading-[1.45]">
              Encodes automatic UTM tags for tracking physical QR scans in your Analytics tab.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
