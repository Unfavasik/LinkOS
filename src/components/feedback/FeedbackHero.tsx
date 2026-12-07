import React from 'react';
import { Heart, Lightbulb, MessageSquareHeart, Users } from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { LinkosBrand } from '../common/LinkOsLogo';

const STATS: Array<{ icon: React.ElementType; color: IosIconColor; label: string; value: string }> = [
  { icon: Lightbulb, color: 'orange', label: 'Ideas Implemented', value: '120+' },
  { icon: Users, color: 'blue', label: 'Active Contributors', value: '1.2K+' },
  { icon: Heart, color: 'red', label: 'Average Rating', value: '4.8/5' },
];

export const FeedbackHero: React.FC = () => {
  return (
    <section className="bg-white border-b border-[#E5E5EA]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-9 grid md:grid-cols-[minmax(0,1fr)_320px] gap-8 items-center">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Product Feedback</p>

          <h1 className="mt-2 text-[28px] sm:text-[32px] leading-[1.15] font-bold tracking-[-0.02em] text-[#111827] text-balance">
            Your Feedback Makes <LinkosBrand tone="dark" /> Better
          </h1>

          <p className="mt-2.5 max-w-lg text-[15px] leading-[1.45] text-[#3C3C43]">
            Tell us what works well, what needs improvement, or suggest a feature for upcoming releases.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 max-w-xl">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB] px-3 py-3 sm:px-4 sm:flex sm:items-center sm:gap-3"
              >
                <div className="hidden sm:block">
                  <IosIcon icon={s.icon} color={s.color} size="row" />
                </div>
                <div>
                  <span className="block text-[17px] sm:text-[18px] font-bold text-[#111827] leading-tight tabular-nums">{s.value}</span>
                  <span className="block mt-0.5 text-[12px] text-[#6B7280] leading-tight">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden md:flex items-center gap-3.5 rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]/70 p-5" aria-hidden="true">
          <IosIcon icon={MessageSquareHeart} color="orange" size="feature" />
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Direct to product team</p>
            <p className="mt-1 text-[13px] leading-[1.45] text-[#6B7280]">
              Every feature idea and bug report is read directly by the Linkos builders.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
