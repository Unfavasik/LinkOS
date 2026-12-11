import React from 'react';
import { HairlineAccent, type HairlineFigureKey } from '../../components/hairline/HairlineAccent';
import ScrollAnimation from '../../components/ui/scroll-animation';
import { Skeleton } from '../../components/common/Skeleton';

/* Shared Apple iOS + Astryx + Hallmark building blocks for all admin sub-pages */

export const PANEL = 'bg-white border border-[#E5E5EA] rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.03)]';
export const TH =
  'px-4 py-3 text-left text-[12px] font-semibold text-[#6B7280] whitespace-nowrap';
export const TD = 'px-4 py-3 text-[14px] text-[#1C1C1E] align-middle';

const BADGE_TONES: Record<string, string> = {
  green: 'bg-[#34C759]/12 text-[#15803D]',
  red: 'bg-[#FF3B30]/12 text-[#FF3B30]',
  blue: 'bg-[#007AFF]/12 text-[#007AFF]',
  purple: 'bg-[#AF52DE]/12 text-[#AF52DE]',
  amber: 'bg-[#FF9500]/12 text-[#C27000]',
  slate: 'bg-[#F2F2F7] text-[#3C3C43]',
};

export const Badge: React.FC<{ tone?: keyof typeof BADGE_TONES; children: React.ReactNode }> = ({
  tone = 'slate',
  children,
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[12px] font-semibold whitespace-nowrap ${BADGE_TONES[tone]}`}
  >
    {children}
  </span>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <ScrollAnimation
    direction="left"
    distance={36}
    viewport={{ once: false, amount: 0.2, margin: '0px 0px -20px 0px' }}
    className="flex flex-wrap items-end justify-between gap-3 mb-5"
  >
    <div>
      <h1 className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-[14px] text-[#6B7280] leading-[1.45]">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </ScrollAnimation>
);

export const SearchInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label: string;
}> = ({ value, onChange, placeholder, label }) => (
  <div className="relative w-full sm:w-72">
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      className="w-full h-10 px-4 rounded-xl bg-white border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
    />
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  sub?: string;
  figure?: HairlineFigureKey;
}> = ({ title, sub, figure = 'drawer' }) => (
  <ScrollAnimation
    direction="down"
    distance={30}
    viewport={{ once: false, amount: 0.2, margin: '0px 0px -20px 0px' }}
    className="py-12 px-4 text-center flex flex-col items-center"
  >
    <div className="w-36 mb-2">
      <HairlineAccent figure={figure} intensity={0.45} play surface="white" label={title} />
    </div>
    <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{title}</p>
    {sub && <p className="mt-1 text-[14px] text-[#6B7280] max-w-sm">{sub}</p>}
  </ScrollAnimation>
);

export const LoadingRows: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="divide-y divide-[#E5E5EA]" aria-label="Loading" role="status">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Skeleton className="w-9 h-9 rounded-full shrink-0" />
          <div className="space-y-2 flex-1 min-w-0">
            <Skeleton className="h-4 w-44 max-w-[65%] rounded-md" />
            <Skeleton className="h-3 w-60 max-w-[85%] rounded-md" />
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <Skeleton className="h-6 w-16 rounded-lg" />
          <Skeleton className="h-8 w-20 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);

export const ErrorState: React.FC<{ message?: string }> = ({ message }) => (
  <div className="py-12 text-center">
    <p className="text-[15px] font-semibold text-[#FF3B30]">Could not load data</p>
    <p className="mt-1 text-[14px] text-[#6B7280]">{message || 'Please try again in a moment.'}</p>
  </div>
);

export const fmtDate = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const planTone = (plan: string | null | undefined): keyof typeof BADGE_TONES => {
  const p = (plan || 'free').toLowerCase();
  if (p === 'pro') return 'amber';
  if (p === 'starter') return 'blue';
  return 'slate';
};

export const initials = (name: string | null | undefined): string =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';
