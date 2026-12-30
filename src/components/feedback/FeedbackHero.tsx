import React from 'react';
import { Heart, Lightbulb, MessageSquareHeart, Sparkles, Users } from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { LinkosBrand } from '../common/LinkOsLogo';
import { useAppTheme } from '../../lib/appTheme';

const STATS: Array<{ icon: React.ElementType; color: IosIconColor; label: string; value: string }> = [
  { icon: Lightbulb, color: 'orange', label: 'Ideas Shipped', value: '120+' },
  { icon: Users, color: 'blue', label: 'Contributors', value: '1.2K+' },
  { icon: Heart, color: 'red', label: 'Satisfaction', value: '4.8/5' },
];

export const FeedbackHero: React.FC = () => {
  const { isDark } = useAppTheme();

  return (
    <section className="relative overflow-hidden border-b border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#0D0D10]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 h-64 bg-[radial-gradient(ellipse_65%_70%_at_50%_0%,rgba(0,122,255,0.09),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_70%_at_50%_0%,rgba(10,132,255,0.16),transparent_70%)]"
      />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-9 grid md:grid-cols-[minmax(0,1fr)_320px] gap-8 items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-white/[0.06] px-3 py-1 text-[11.5px] font-semibold tracking-[0.02em] text-[#4B5563] dark:text-[#A1A1AA]">
            <Sparkles className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
            Product Feedback
          </span>

          <h1 className="mt-3 text-[28px] sm:text-[34px] leading-[1.12] font-bold tracking-[-0.028em] text-[#111113] dark:text-white text-balance">
            Your Feedback Makes <LinkosBrand tone={isDark ? 'light' : 'dark'} /> Better
          </h1>

          <p className="mt-2.5 max-w-lg text-[15px] leading-[1.5] text-[#52525B] dark:text-[#A1A1AA]">
            Share what works well, report an issue, or request a feature for upcoming releases.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3 max-w-xl">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-black/[0.07] dark:border-white/[0.09] bg-[#F9F9FB] dark:bg-[#16161A] px-3 py-3 sm:px-4 sm:flex sm:items-center sm:gap-3 transition-colors"
              >
                <div className="hidden sm:block shrink-0">
                  <IosIcon icon={s.icon} color={s.color} size="row" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[17px] sm:text-[18px] font-bold text-[#111113] dark:text-white leading-tight tabular-nums">
                    {s.value}
                  </span>
                  <span className="block mt-0.5 text-[11.5px] sm:text-[12px] text-[#6B7280] dark:text-[#9CA3AF] leading-tight truncate">
                    {s.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="hidden md:flex items-start gap-3.5 rounded-[20px] border border-black/[0.07] dark:border-white/[0.09] bg-[#F9F9FB]/90 dark:bg-[#16161A]/90 p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)]"
          aria-hidden="true"
        >
          <IosIcon icon={MessageSquareHeart} color="orange" size="feature" />
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.015em] text-[#111113] dark:text-white">
              Direct to product team
            </p>
            <p className="mt-1 text-[13px] leading-[1.5] text-[#6B7280] dark:text-[#9CA3AF]">
              Every feature idea and bug report is read directly by the Linkos builders.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
