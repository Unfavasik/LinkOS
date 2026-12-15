import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MoreVertical,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Edit3,
  Scissors,
  QrCode,
  Eye,
  Link2,
  CalendarDays,
  TrendingUp,
  Globe,
  Instagram,
  Search,
  MessageCircle,
  MoreHorizontal,
  ChevronDown,
} from 'lucide-react';
import { Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { buildPagesFromProfile } from './pagesData';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { useSmartBack } from '../../hooks/useSmartBack';

const CHART_POINTS = [180, 320, 420, 640, 780, 1248, 1080, 1420];
const CHART_DAYS = ['Sep 13', 'Sep 14', 'Sep 15', 'Sep 16', 'Sep 17', 'Sep 18', 'Sep 19'];
const TOOLTIP_INDEX = 5;

const REFERRERS: { icon: React.ElementType; iconColor: IosIconColor; label: string; pct: number; barColor: string }[] = [
  { icon: Globe, iconColor: 'teal', label: 'Direct', pct: 52, barColor: 'bg-[#007AFF]' },
  { icon: Instagram, iconColor: 'purple', label: 'Instagram', pct: 18, barColor: 'bg-[#AF52DE]' },
  { icon: Search, iconColor: 'green', label: 'Google Search', pct: 14, barColor: 'bg-[#34C759]' },
  { icon: MessageCircle, iconColor: 'green', label: 'WhatsApp', pct: 9, barColor: 'bg-[#34C759]' },
  { icon: MoreHorizontal, iconColor: 'gray', label: 'Other', pct: 7, barColor: 'bg-[#8E8E93]' },
];

const ACTIVITY: { icon: React.ElementType; color: IosIconColor; title: string; sub: string; time: string }[] = [
  { icon: Eye, color: 'blue', title: 'New page view', sub: 'from West Bengal, India', time: '2 min ago' },
  { icon: Link2, color: 'purple', title: 'Link clicked (Menu)', sub: 'from Instagram', time: '5 min ago' },
  { icon: CalendarDays, color: 'green', title: 'New booking', sub: 'Table for 2 · Sep 20', time: '12 min ago' },
  { icon: Share2, color: 'teal', title: 'Page shared', sub: 'via WhatsApp', time: '28 min ago' },
];

export const PageDetailPage: React.FC = () => {
  const { pageId } = useParams<{ pageId: string }>();
  const { profile } = useOutletContext<{ profile: Profile | null; setProfile: (p: Profile | null) => void }>();
  const navigate = useNavigate();
  const goBack = useSmartBack('/dashboard');
  const [copied, setCopied] = useState(false);
  const [range, setRange] = useState('Last 7 Days');
  const [liveStats, setLiveStats] = useState<{ views: string; clicks: string } | null>(null);

  const pages = useMemo(() => buildPagesFromProfile(profile), [profile]);
  const page = useMemo(
    () => pages.find((p) => p.id === pageId || p.link.endsWith(`/${pageId}`)) ?? pages[0],
    [pages, pageId],
  );

  useEffect(() => {
    let mounted = true;
    if (!profile) {
      setLiveStats(null);
      return;
    }
    StorageService.getAnalytics(profile.id)
      .then((a) => {
        if (!mounted) return;
        const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));
        setLiveStats({ views: fmt(a.totalViews), clicks: fmt(a.linkClicks) });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [profile]);

  const pageSlug = page.link.replace(/^(https?:\/\/)?[^/]+\//i, '');
  const handleCopy = () => {
    navigator.clipboard.writeText(`https://${page.link}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const max = Math.max(...CHART_POINTS) * 1.1;
  const pts = CHART_POINTS.map((v, i) => [
    10 + (i * 300) / (CHART_POINTS.length - 1),
    130 - (v / max) * 115,
  ]);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},130 L${pts[0][0].toFixed(1)},130 Z`;
  const [tipX, tipY] = pts[TOOLTIP_INDEX];

  const perfStats: { icon: React.ElementType; value: string; label: string; color: IosIconColor }[] = [
    { icon: Eye, value: liveStats?.views ?? page.views, label: 'Views', color: 'blue' },
    { icon: Link2, value: liveStats?.clicks ?? page.clicks, label: 'Clicks', color: 'green' },
    { icon: CalendarDays, value: '12', label: 'Bookings', color: 'purple' },
    { icon: TrendingUp, value: '+68%', label: 'Growth', color: 'orange' },
  ];

  const actions: { icon: React.ElementType; color: IosIconColor; label: string; to: string }[] = [
    { icon: Edit3, color: 'blue', label: 'Edit Page', to: '/dashboard/editor' },
    { icon: Scissors, color: 'purple', label: 'Customize', to: '/dashboard/editor' },
    { icon: QrCode, color: 'teal', label: 'QR Code', to: '/dashboard/qr' },
    { icon: MoreVertical, color: 'gray', label: 'More', to: '/dashboard/settings' },
  ];

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => goBack()}
            aria-label="Go back"
            className="p-2 rounded-full bg-white border border-[#E5E5EA] hover:bg-[#F2F2F7] text-[#1C1C1E] shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[26px] font-bold tracking-[-0.02em] truncate text-[#111827]">{page.name}</h1>
          <span className="text-[12px] font-semibold text-[#248A3D] shrink-0">
            · {page.status}
          </span>
        </div>
        <button type="button" aria-label="Page options" className="p-2 rounded-full hover:bg-white text-[#6B7280] shrink-0">
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs — iOS segmented control */}
      <nav className="flex gap-1 rounded-xl bg-white border border-[#E5E5EA] p-1">
        {[
          { label: 'Overview', active: true },
          { label: 'Edit', to: '/dashboard/editor' },
          { label: 'Analytics', to: '/dashboard/analytics' },
          { label: 'Settings', to: '/dashboard/settings' },
        ].map((t) =>
          t.active ? (
            <span key={t.label} className="flex-1 text-center py-2 rounded-lg bg-[#007AFF] text-[14px] font-semibold text-white">
              {t.label}
            </span>
          ) : (
            <Link key={t.label} to={t.to!} className="flex-1 text-center py-2 rounded-lg text-[14px] font-medium text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors">
              {t.label}
            </Link>
          ),
        )}
      </nav>

      {/* Page summary card */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex items-center gap-4">
          {page.cover?.trim() ? (
            <img src={page.cover.trim()} alt={`${page.name} cover`} className="w-20 h-20 rounded-xl object-cover border border-[#E5E5EA] shrink-0" />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-[#007AFF]/10 border border-[#E5E5EA] shrink-0 flex items-center justify-center text-[15px] font-bold text-[#007AFF]">
              {page.name.charAt(0)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold tracking-[-0.01em] truncate text-[#1C1C1E]">{page.name}</p>
            <p className="text-[13px] text-[#6B7280]">{page.category}</p>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-1 text-[13px] text-[#007AFF] font-medium inline-flex items-center gap-1.5 hover:underline"
            >
              {page.link}
              {copied ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <div className="mt-3 flex items-center gap-2">
              <a
                href={`/${pageSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 h-9 text-[13px] font-semibold text-white transition-colors"
              >
                View Page <ExternalLink className="w-3.5 h-3.5 text-white" />
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-3.5 h-9 text-[13px] font-medium text-[#1C1C1E] transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Action grid */}
      <ScrollReveal direction="left" distance={26} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <section className="grid grid-cols-4 gap-2.5">
          {actions.map(({ icon, color, label, to }) => (
            <Link
              key={label}
              to={to}
              className="rounded-2xl bg-white border border-[#E5E5EA] p-3 flex flex-col items-center gap-2 text-center hover:border-[#007AFF]/50 transition-colors"
            >
              <IosIcon icon={icon} color={color} size="row" />
              <span className="text-[12px] font-medium text-[#1C1C1E]">{label}</span>
            </Link>
          ))}
        </section>
      </ScrollReveal>

      {/* Performance */}
      <ScrollReveal direction="down" distance={30} delay={0.08} amount={0.08} margin="0px 0px 0px 0px">
        <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Performance</h2>
          <button
            type="button"
            onClick={() => setRange(range === 'Last 7 Days' ? 'Last 30 Days' : 'Last 7 Days')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-white px-3 h-8 text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F9F9FB] transition-colors"
          >
            {range} <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {perfStats.map(({ icon, value, label, color }) => (
            <div key={label} className="rounded-2xl bg-white border border-[#E5E5EA] p-3 flex flex-col items-center text-center gap-1.5">
              <IosIcon icon={icon} color={color} size="compact" />
              <span className="text-[16px] font-bold leading-none text-[#111827] tabular-nums">{value}</span>
              <span className="text-[11px] font-medium text-[#6B7280]">{label}</span>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="mt-3 rounded-2xl bg-white border border-[#E5E5EA] p-4">
          <div className="relative">
            <svg viewBox="0 0 320 140" className="w-full h-36" role="img" aria-label="Views over the last 7 days">
              <defs>
                <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#007AFF" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#007AFF" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="10" x2="310" y1={15 + i * 32} y2={15 + i * 32} stroke="#E5E5EA" />
              ))}
              <path d={area} fill="url(#chartFill)" />
              <path d={line} fill="none" stroke="#007AFF" strokeWidth="2.5" strokeLinecap="round" />
              <line x1={tipX} x2={tipX} y1={tipY} y2="130" stroke="#C7C7CC" strokeDasharray="3 3" />
              <circle cx={tipX} cy={tipY} r="4.5" fill="#007AFF" stroke="#fff" strokeWidth="2" />
            </svg>
            <div
              className="absolute -translate-x-1/2 -translate-y-full rounded-lg bg-[#1C1C1E] px-2.5 py-1.5 text-center"
              style={{ left: `${(tipX / 320) * 100}%`, top: `${(tipY / 140) * 100}%`, marginTop: '-8px' }}
            >
              <p className="text-[11px] font-semibold text-white leading-none tabular-nums">1,248 Views</p>
              <p className="text-[10px] text-[#AEAEB2] mt-0.5">Sep 17, 2026</p>
            </div>
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-[#6B7280] px-1">
            {CHART_DAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
        </div>
        </section>
      </ScrollReveal>

      {/* Top Referrers */}
      <ScrollReveal direction="left" distance={30} amount={0.1} margin="0px 0px 0px 0px">
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Top Referrers</h2>
            <Link to="/dashboard/analytics" className="text-[13px] font-semibold text-[#007AFF]">View All</Link>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E5EA] p-4 space-y-3">
            {REFERRERS.map(({ icon, iconColor, label, pct, barColor }) => (
              <div key={label} className="flex items-center gap-3">
                <IosIcon icon={icon} color={iconColor} size="compact" />
                <span className="text-[13px] font-medium text-[#1C1C1E] w-24 shrink-0">{label}</span>
                <span className="text-[13px] font-semibold text-[#111827] w-9 text-right shrink-0 tabular-nums">{pct}%</span>
                <div className="flex-1 h-1.5 rounded-full bg-[#F2F2F7] overflow-hidden">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Recent Activity */}
      <ScrollReveal direction="right" distance={30} amount={0.1} margin="0px 0px 0px 0px">
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Recent Activity</h2>
            <Link to="/dashboard/analytics" className="text-[13px] font-semibold text-[#007AFF]">View All</Link>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E5EA] divide-y divide-[#E5E5EA]">
            {ACTIVITY.map(({ icon, color, title, sub, time }) => (
              <div key={title} className="flex items-center gap-3 p-3.5">
                <IosIcon icon={icon} color={color} size="row" />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-[#1C1C1E]">{title}</p>
                  <p className="text-[12px] text-[#6B7280] truncate">{sub}</p>
                </div>
                <span className="text-[12px] text-[#8E8E93] shrink-0 tabular-nums">{time}</span>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
};
