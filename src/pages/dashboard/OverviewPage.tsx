import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  FileText,
  Eye,
  Link2,
  TrendingUp,
  Plus,
  Crown,
  LayoutTemplate,
  BarChart3,
  QrCode,
  ArrowRight,
  ChevronRight,
  Share2,
  UserPen,
} from 'lucide-react';
import { Profile } from '../../types';
import { ShareModal } from '../../components/profile/ShareModal';
import { StorageService } from '../../lib/storage';
import { buildPagesFromProfile } from './pagesData';
import useSWR from 'swr';
import { fetchMyWebsites, summarize } from '../../lib/websites';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';

export const OverviewPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null; setProfile: (p: Profile | null) => void }>();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [liveStats, setLiveStats] = useState<{ views: string; clicks: string } | null>(null);

  const pages = buildPagesFromProfile(profile);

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

  const ownerName = profile?.business_name
    ? profile.business_name.split(' ').slice(0, 2).join(' ')
    : 'My Business';
  const ownerEmail = profile?.email || '';
  const isPro = profile?.plan === 'pro' || profile?.plan === 'business';

  const stats: { icon: React.ElementType; value: string; label: string; color: IosIconColor }[] = [
    { icon: FileText, value: String(pages.length), label: 'Pages', color: 'blue' },
    { icon: Eye, value: liveStats?.views ?? pages[0]?.views ?? '0', label: 'Total Views', color: 'orange' },
    { icon: Link2, value: liveStats?.clicks ?? pages[0]?.clicks ?? '0', label: 'Link Clicks', color: 'purple' },
    { icon: TrendingUp, value: liveStats ? liveStats.views : '—', label: 'This Month', color: 'green' },
  ];

  const quickActions: { icon: React.ElementType; label: string; to: string; color: IosIconColor }[] = [
    { icon: Plus, label: 'New Page', to: '/dashboard/websites/new', color: 'blue' },
    { icon: LayoutTemplate, label: 'Templates', to: '/dashboard/templates', color: 'purple' },
    { icon: BarChart3, label: 'Analytics', to: '/dashboard/analytics', color: 'orange' },
    { icon: QrCode, label: 'My QR Code', to: '/dashboard/qr', color: 'teal' },
  ];

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Welcome card */}
      <section className="rounded-2xl bg-white border border-[#E5E5EA] p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={`${ownerName} profile photo`}
                className="w-14 h-14 rounded-full object-cover border border-[#E5E5EA] shrink-0"
              />
            ) : (
              <img
                src="/images/default-avatar.png"
                alt="Default avatar"
                className="w-14 h-14 rounded-full object-cover border border-[#E5E5EA] shrink-0"
              />
            )}
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Workspace overview</p>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#111827] flex items-center gap-2">
                {ownerName}
                <span className="w-4 h-4 rounded-full bg-[#007AFF] flex items-center justify-center shrink-0" aria-label="Verified">
                  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-none stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5 5 9l4.5-6" /></svg>
                </span>
                <Link
                  to="/dashboard/profile"
                  aria-label="Edit profile"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                >
                  <UserPen className="w-4 h-4" />
                </Link>
              </h1>
              <p className="text-[13px] text-[#6B7280]">{ownerEmail}</p>
            </div>
          </div>
          {isPro && (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#D97706] shrink-0">
              <Crown className="w-4 h-4" /> {profile?.plan === 'business' ? 'Business Plan' : 'Pro Plan'}
            </span>
          )}
        </div>
        <p className="mt-3.5 text-[14px] text-[#3C3C43] leading-[1.45]">
          Manage your business pages, track performance and grow faster with LinkOS.
        </p>
      </section>

      {/* Stats row */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(({ icon, value, label, color }) => (
          <div key={label} className="rounded-2xl bg-white border border-[#E5E5EA] p-3.5 flex flex-col items-center text-center gap-2">
            <IosIcon icon={icon} color={color} size="row" />
            <span className="text-[18px] font-bold leading-none text-[#111827] tabular-nums">{value}</span>
            <span className="text-[12px] font-medium text-[#6B7280] leading-tight">{label}</span>
          </div>
        ))}
      </section>

      {/* Create Website — primary action */}
      <Link
        to="/dashboard/websites/new"
        className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold transition-colors"
      >
        <Plus className="w-5 h-5 text-white" />
        Create Website
      </Link>

      {/* My Websites */}
      <MyWebsitesSection />

      {/* Upgrade banner */}
      {!isPro && (
        <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IosIcon icon={Crown} color="orange" size="feature" />
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Upgrade to Pro</p>
              <p className="text-[13px] text-[#6B7280] leading-[1.45]">Get advanced analytics, custom domain, more templates and more.</p>
            </div>
          </div>
          <Link
            to="/dashboard/settings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF9500] hover:bg-[#e68600] text-white px-4 py-2 text-[14px] font-semibold shrink-0 transition-colors"
          >
            Upgrade <ArrowRight className="w-4 h-4 text-white" />
          </Link>
        </section>
      )}

      {/* Quick Actions */}
      <section>
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(({ icon, label, to, color }) => (
            <Link
              key={label}
              to={to}
              className="rounded-2xl bg-white border border-[#E5E5EA] p-3.5 flex flex-col items-center gap-2 text-center hover:border-[#007AFF]/50 transition-colors"
            >
              <IosIcon icon={icon} color={color} size="feature" />
              <span className="text-[13px] font-medium text-[#1C1C1E] leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Explore Templates */}
      <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex items-center justify-between gap-4 overflow-hidden">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <IosIcon icon={LayoutTemplate} color="purple" size="row" />
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Explore Templates</p>
          </div>
          <p className="mt-2 text-[13px] text-[#6B7280] leading-[1.45]">Choose from 50+ professional templates for your business.</p>
          <Link
            to="/dashboard/templates"
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold text-white transition-colors"
          >
            Browse <ArrowRight className="w-4 h-4 text-white" />
          </Link>
        </div>
        <div className="hidden sm:flex items-center gap-2 shrink-0 -rotate-3">
          <img src="/images/cafe/cover.webp" alt="" className="w-16 h-20 rounded-xl object-cover border border-[#E5E5EA]" />
          <img src="/images/cards/salon.webp" alt="" className="w-16 h-20 rounded-xl object-cover border border-[#E5E5EA] rotate-6 translate-y-2" />
        </div>
      </section>

      {profile && (
        <button type="button" onClick={() => setIsShareOpen(true)} className="sr-only">
          <Share2 /> Share page
        </button>
      )}
      {profile && (
        <ShareModal profile={profile} isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
      )}
    </div>
  );
};

const MyWebsitesSection: React.FC = () => {
  const { data: sites } = useSWR('my-websites', fetchMyWebsites, { fallbackData: [] });
  const list = (sites ?? []).map(summarize);

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">My Websites</h2>
        <Link to="/dashboard/websites" className="text-[14px] font-medium text-[#007AFF] inline-flex items-center gap-1">
          View All <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-5 text-center">
          <p className="text-[15px] font-semibold text-[#1C1C1E]">Your websites will appear here</p>
          <p className="mt-1 text-[14px] text-[#6B7280]">Create your first website using one of our ready-made templates.</p>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6]"
            >
              <Plus className="w-4 h-4 text-white" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] font-medium text-[#1C1C1E] hover:bg-[#E5E5EA]/70"
            >
              Browse Templates
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden divide-y divide-[#E5E5EA]">
          {list.slice(0, 4).map((site) => (
            <Link
              key={site.id}
              to={`/dashboard/websites/${site.id}`}
              className="flex items-center gap-3 p-3.5 hover:bg-[#F9F9FB] transition-colors"
            >
              <img src={site.cover} alt={`${site.name} preview`} className="w-12 h-12 rounded-xl object-cover border border-[#E5E5EA]" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-[#1C1C1E] truncate">{site.name}</span>
                  <span
                    className={`text-[12px] font-medium shrink-0 ${
                      site.status === 'live' ? 'text-[#248A3D]' : 'text-[#C96900]'
                    }`}
                  >
                    {site.status === 'live' ? 'Live' : 'Draft'}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-[#6B7280] truncate">
                  {site.template_name} · <span className="font-mono text-[#007AFF]">linkos.app/{site.slug}</span>
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
};
