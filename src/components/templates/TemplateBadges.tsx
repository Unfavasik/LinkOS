import React from 'react';
import { Award, Crown, Flame, Lock, Sparkles, Star, TrendingUp } from 'lucide-react';

interface ProCornerRibbonProps {
  /** 'md' for standard showcase cards, 'sm' for compact 2-column cards. */
  size?: 'sm' | 'md';
  /** Shows a darker metallic lock+PRO ribbon when gated on Free plans. */
  locked?: boolean;
  /** Optional custom primary text (defaults to "PRO"). */
  label?: string;
  /** Optional micro sublabel on medium cards (defaults to "PREMIUM"). */
  sublabel?: string;
  /** Match parent card top-right border radius. */
  roundedClass?: string;
}

/**
 * Top-right diagonal corner ribbon for Pro / Premium templates,
 * styled to mirror the Pricing plan card's corner discount ribbon.
 */
export const ProCornerRibbon: React.FC<ProCornerRibbonProps> = ({
  size = 'md',
  locked = false,
  label = 'PRO',
  sublabel = 'PREMIUM',
  roundedClass = 'rounded-tr-2xl',
}) => {
  const ribbonClass = locked ? 'ios-pro-corner-ribbon--locked' : 'ios-pro-corner-ribbon';

  if (size === 'sm') {
    return (
      <div
        aria-label={locked ? 'Pro template (plan upgrade required)' : 'Pro template'}
        className={`pointer-events-none absolute top-0 right-0 z-20 h-[78px] w-[78px] overflow-hidden ${roundedClass}`}
      >
        <div
          className={`${ribbonClass} absolute top-[15px] -right-[26px] flex h-[22px] w-[104px] rotate-45 items-center justify-center gap-1 text-center`}
        >
          {locked ? (
            <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
          ) : (
            <Crown className="w-2.5 h-2.5 shrink-0 fill-current" aria-hidden="true" />
          )}
          <span className="text-[9.5px] font-extrabold uppercase tracking-[0.11em] leading-none">
            {label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={locked ? 'Pro template (plan upgrade required)' : 'Pro template'}
      className={`pointer-events-none absolute top-0 right-0 z-20 h-[106px] w-[106px] overflow-hidden ${roundedClass}`}
    >
      <div
        className={`${ribbonClass} absolute top-[20px] -right-[34px] flex h-[32px] w-[140px] rotate-45 flex-col items-center justify-center text-center`}
      >
        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.1em] leading-none">
          {locked ? (
            <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
          ) : (
            <Crown className="w-3 h-3 shrink-0 fill-current" aria-hidden="true" />
          )}
          {label}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[7.5px] font-bold uppercase tracking-[0.16em] opacity-90 leading-none">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

interface PromoTagBadgeProps {
  badge?: string | null;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Refined editorial badge for admin-assigned tags (Bestseller, New, Hot, Popular, Trending).
 */
export const PromoTagBadge: React.FC<PromoTagBadgeProps> = ({
  badge,
  size = 'md',
  className = '',
}) => {
  if (!badge) return null;
  const key = badge.trim().toLowerCase();

  const variant =
    key === 'bestseller'
      ? { cls: 'ios-promo-badge--bestseller', Icon: Award, iconCls: 'text-[#FBBF24]' }
      : key === 'new'
        ? { cls: 'ios-promo-badge--new', Icon: Sparkles, iconCls: 'text-white' }
        : key === 'hot'
          ? { cls: 'ios-promo-badge--hot', Icon: Flame, iconCls: 'text-amber-200 fill-amber-200/80' }
          : key === 'trending'
            ? { cls: 'ios-promo-badge--trending', Icon: TrendingUp, iconCls: 'text-white' }
            : { cls: 'ios-promo-badge--popular', Icon: Star, iconCls: 'text-amber-300 fill-amber-300' };

  const Icon = variant.Icon;
  const sizing =
    size === 'sm'
      ? 'h-[22px] px-2 gap-1 text-[10px] rounded-md'
      : 'h-[26px] px-2.5 gap-1.5 text-[11px] rounded-lg';

  return (
    <span
      className={`ios-promo-badge ${variant.cls} inline-flex items-center font-bold whitespace-nowrap select-none leading-none ${sizing} ${className}`}
    >
      <Icon className={`${size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} shrink-0 ${variant.iconCls}`} aria-hidden="true" />
      <span>{badge}</span>
    </span>
  );
};
