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
import { Button } from '@astryxdesign/core/Button';
import { Profile } from '../../types';
import { QrCodeCard } from '../../components/common/QrCodeCard';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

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

  const username = (profile.username || '').trim();
  const hasUsername = username.length > 0;
  const fullUrl = hasUsername ? `${window.location.origin}/${username}` : '';

  const handleCopy = () => {
    if (!fullUrl) return;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    if (!hasUsername) return;
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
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
            <Button
              variant="secondary"
              size="md"
              isDisabled={!hasUsername}
              label={copied ? 'Copied' : 'Copy URL'}
              icon={copied ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4" />}
              onClick={handleCopy}
            />
            <Button
              variant="primary"
              size="md"
              isDisabled={!hasUsername}
              label="Print Standee"
              icon={<Printer className="w-4 h-4" />}
              onClick={handlePrint}
            />
          </div>
        </div>
      </ScrollReveal>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Standee Card Preview */}
        <ScrollReveal direction="left" distance={36} amount={0.1} className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-sm">
            {hasUsername ? (
              <div id="printable-standee-section">
                <QrCodeCard profile={profile} />
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-[#C7C7CC] p-8 text-center">
                <div className="flex justify-center mb-3">
                  <IosIcon icon={QrCode} color="teal" size="feature" />
                </div>
                <h2 className="text-[16px] font-semibold text-[#1C1C1E]">Set your page address first</h2>
                <p className="text-[13.5px] text-[#6B7280] mt-1">
                  Choose a public username in Settings to generate a scannable QR standee for your business.
                </p>
              </div>
            )}
          </div>
        </ScrollReveal>

        {/* Placement Guide & Direct Link */}
        <div className="lg:col-span-5 space-y-4">
          <ScrollReveal direction="right" distance={34} amount={0.12}>
            <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
              <div className="flex items-center gap-3 mb-3.5">
                <IosIcon icon={Sparkles} color="orange" size="row" />
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Counter Standee Best Practices
                </h2>
              </div>
              <ol className="space-y-3 text-[14px] text-[#3C3C43] leading-[1.45]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] mt-0.5 shrink-0">01.</span>
                  <span>
                    <strong className="font-semibold text-[#1C1C1E]">Billing Counter:</strong> Place an acrylic standee next to your payment code so customers scan while waiting.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] mt-0.5 shrink-0">02.</span>
                  <span>
                    <strong className="font-semibold text-[#1C1C1E]">Packaging &amp; Bags:</strong> Print stickers on boxes or carry bags for repeated customer re-orders.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] mt-0.5 shrink-0">03.</span>
                  <span>
                    <strong className="font-semibold text-[#1C1C1E]">Vehicle Decals:</strong> Place QR stickers on rear windows for drive-by discovery.
                  </span>
                </li>
              </ol>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" distance={34} delay={0.08} amount={0.1} margin="0px 0px 0px 0px">
            <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
              <div className="flex items-center gap-3 mb-3">
                <IosIcon icon={Link2} color="blue" size="row" />
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Direct Link
                </h2>
              </div>
              <div className="p-3.5 bg-[#F2F2F7] rounded-xl border border-[#E5E5EA] font-mono text-[13px] text-[#1C1C1E] break-all select-all">
                {hasUsername ? fullUrl : 'Not set yet — configure your page URL in Settings'}
              </div>
              <p className="text-[13px] text-[#6B7280] mt-2 leading-[1.45]">
                Links directly to your public Linkos page URL with no extra redirect.
              </p>
              <HairlineAccent
                figure="hub"
                surface="muted"
                showReadout
                caption="Counter QR routing"
                label="Interactive QR routing hub"
                className="mt-4 rounded-xl border border-[#E5E5EA] p-3"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
};
