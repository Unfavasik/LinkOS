import React from 'react';
import { Heart, MessageSquareText, ShieldCheck, Zap } from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';

const CHIPS: { icon: React.ElementType; color: IosIconColor; title: string; desc: string }[] = [
  { icon: Zap, color: 'orange', title: 'Fast Response', desc: 'Usually within 1–6 hours' },
  { icon: ShieldCheck, color: 'green', title: 'Reliable Support', desc: 'Real people, real solutions' },
  { icon: Heart, color: 'red', title: 'Here for You', desc: 'Your success matters' },
];

/**
 * Native Apple iOS light hero for the Contact Support page.
 */
export const SupportHero: React.FC = () => {
  return (
    <section className="bg-white border-b border-[#E5E5EA]" aria-label="Contact support">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-9 grid md:grid-cols-[minmax(0,1fr)_360px] gap-8 items-center">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Support Center
          </p>
          <h1 className="mt-2 text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
            Contact <span className="text-[#007AFF]">Support</span>
          </h1>
          <p className="mt-2.5 max-w-md text-[15px] leading-[1.45] text-[#3C3C43]">
            We&apos;re here to help. Get in touch with our team and we&apos;ll make sure you get the support you need.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {CHIPS.map((chip) => (
              <div
                key={chip.title}
                className="flex items-center gap-3 rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB] px-3.5 py-3"
              >
                <IosIcon icon={chip.icon} color={chip.color} size="row" />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-tight">{chip.title}</span>
                  <span className="block text-[12px] text-[#6B7280] leading-tight mt-0.5">{chip.desc}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Support card accent */}
        <div className="hidden md:flex items-center gap-4 rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]/70 p-4" aria-hidden="true">
          <img
            src="/images/support-helper.png"
            alt=""
            draggable={false}
            className="w-24 h-24 rounded-2xl object-cover object-top border border-[#E5E5EA] shrink-0"
          />
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-xl bg-white border border-[#E5E5EA] px-3 py-1.5">
              <IosIcon icon={MessageSquareText} color="blue" size="compact" />
              <span className="text-[13px] font-semibold text-[#1C1C1E]">Real people, real support</span>
            </div>
            <p className="mt-2.5 text-[13px] leading-[1.45] text-[#6B7280]">
              Submit a ticket below and track every reply right from your Linkos account.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
