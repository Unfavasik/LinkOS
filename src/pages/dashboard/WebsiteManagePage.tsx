import React, { useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft, ExternalLink, Eye, Globe, LayoutTemplate, Loader2, Settings,
  Share2, Trash2, BarChart3, Palette, FileText, Search as SeoIcon, Copy, Check, Lock,
} from 'lucide-react';
import useSWR from 'swr';
import {
  fetchWebsite, updateWebsite, setWebsiteStatus, deleteWebsite, websiteUrl,
} from '../../lib/websites';
import { getTemplateById } from '../../data/templates';
import { StorageService } from '../../lib/storage';
import { WebsitePreviewModal } from '../../components/dashboard/WebsitePreviewModal';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanLimitError, usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock, PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import type { Profile } from '../../types';

const SECTIONS: { id: 'overview' | 'content' | 'design' | 'analytics' | 'seo' | 'settings'; label: string; icon: React.ElementType; color: IosIconColor }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutTemplate, color: 'blue' },
  { id: 'content', label: 'Content', icon: FileText, color: 'blue' },
  { id: 'design', label: 'Appearance', icon: Palette, color: 'purple' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, color: 'orange' },
  { id: 'seo', label: 'SEO', icon: SeoIcon, color: 'green' },
  { id: 'settings', label: 'Settings', icon: Settings, color: 'gray' },
];

type SectionId = (typeof SECTIONS)[number]['id'];

export const WebsiteManagePage: React.FC = () => {
  const { websiteId = '' } = useParams<{ websiteId: string }>();
  const navigate = useNavigate();
  const outletCtx = useOutletContext<{ profile: Profile | null } | null>();
  const { entitlements } = usePlanEntitlements(
    outletCtx?.profile?.plan || StorageService.getActiveUser()?.plan
  );
  const [section, setSection] = useState<SectionId>('overview');
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const { data: site, mutate } = useSWR(['website', websiteId], () => fetchWebsite(websiteId));

  React.useEffect(() => {
    if (site) {
      setName(site.name);
      setSlug(site.slug);
    }
  }, [site?.id, site?.name, site?.slug]);

  if (!site) {
    return (
      <div className="p-8 text-center text-[14px] text-[#8E8E93]">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#007AFF]" />
        Loading website…
      </div>
    );
  }

  const tpl = getTemplateById(site.template_id);
  const url = websiteUrl(site);
  const isLive = site.status === 'live';

  const publish = async () => {
    setPublishing(true);
    await setWebsiteStatus(site.id, isLive ? 'draft' : 'live');
    setPublishing(false);
    mutate();
  };

  const copyUrl = () => {
    navigator.clipboard?.writeText(`https://${url}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    setSettingsError(null);
    try {
      await updateWebsite(site.id, {
        name: name.trim() || site.name,
        slug: entitlements.canUseCustomDomain ? (slug.trim() || site.slug) : site.slug,
      });
      mutate();
    } catch (err) {
      setSettingsError(
        err instanceof PlanLimitError
          ? err.message
          : 'Could not save website settings. Please try again.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const isSectionLocked = (id: SectionId) =>
    (id === 'analytics' && !entitlements.canUseAnalytics) ||
    (id === 'design' && !entitlements.canUseAdvancedCustomization);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto rounded-2xl bg-[#F2F2F7]">
      <button
        type="button"
        onClick={() => navigate('/dashboard/websites')}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] hover:text-[#0066D6]"
      >
        <ArrowLeft className="w-4 h-4" />
        My Websites
      </button>

      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="mt-3 rounded-2xl border border-[#E5E5EA] bg-white p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <IosIcon icon={Globe} color="teal" size="feature" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-[#111827] truncate">{site.name}</h1>
                  <span
                    className={`text-[12px] font-semibold shrink-0 ${
                      isLive ? 'text-[#34C759]' : 'text-[#FF9500]'
                    }`}
                  >
                    {isLive ? 'Live' : 'Draft'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={copyUrl}
                  className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[13px] text-[#007AFF] hover:underline"
                >
                  linkos.app/{site.slug}
                  {copied ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <p className="mt-2 text-[13px] text-[#6B7280]">{tpl?.name || 'Custom'} template</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7]"
            >
              <Eye className="w-4 h-4 text-[#007AFF]" />
              Preview
            </button>
            {isLive && (
              <a
                href={`/site/${site.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7]"
              >
                <ExternalLink className="w-4 h-4 text-[#30B0C7]" />
                Visit Website
              </a>
            )}
            <button
              type="button"
              onClick={publish}
              disabled={publishing}
              className={`inline-flex items-center gap-1.5 px-4 h-10 rounded-xl text-[14px] font-semibold text-white disabled:opacity-60 ${
                isLive ? 'bg-[#FF3B30] hover:bg-[#e0332a]' : 'bg-[#34C759] hover:bg-[#2db14e]'
              }`}
            >
              {publishing && <Loader2 className="w-4 h-4 animate-spin text-white" />}
              <Globe className="w-4 h-4 text-white" />
              {isLive ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        </div>
        </div>
      </ScrollReveal>

      {/* Section nav */}
      <ScrollReveal direction="left" distance={26} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {SECTIONS.map((s) => {
          const locked = isSectionLocked(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 h-10 rounded-xl text-[14px] font-medium transition-colors ${
                section === s.id
                  ? 'bg-[#007AFF] text-white font-semibold'
                  : 'border border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]'
              }`}
            >
              {section === s.id ? (
                <s.icon className="w-4 h-4 text-white" />
              ) : (
                <IosIcon icon={s.icon} color={s.color} size="compact" />
              )}
              {s.label}
              {locked && (
                <Lock
                  className={`w-3.5 h-3.5 ${section === s.id ? 'text-white/85' : 'text-[#8E8E93]'}`}
                  aria-label="Locked on current plan"
                />
              )}
            </button>
          );
        })}
        </div>
      </ScrollReveal>

      {/* Overview */}
      {section === 'overview' && <WebsiteOverview siteId={site.id} onOpenAnalytics={() => setSection('analytics')} onOpenSettings={() => setSection('settings')} />}

      {/* Content → editor */}
      {section === 'content' && (
        <ScrollReveal key={section} direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center">
            <div className="flex justify-center mb-3">
              <IosIcon icon={FileText} color="blue" size="feature" />
            </div>
            <p className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              Edit your website content
            </p>
            <p className="mt-1 text-[14px] text-[#6B7280] max-w-sm mx-auto leading-[1.45]">
              Business name, hero, about, services, products, gallery, contact and hours.
            </p>
            <Link
              to={`/dashboard/websites/${site.id}/edit`}
              className="mt-4 inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6]"
            >
              <Palette className="w-4 h-4 text-white" />
              Open Editor
            </Link>
          </div>
        </ScrollReveal>
      )}

      {/* Design → editor or Pro lock */}
      {section === 'design' && (
        <ScrollReveal key={section} direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="mt-4">
            {entitlements.canUseAdvancedCustomization ? (
              <div className="rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center">
                <div className="flex justify-center mb-3">
                  <IosIcon icon={Palette} color="purple" size="feature" />
                </div>
                <p className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Customize appearance
                </p>
                <p className="mt-1 text-[14px] text-[#6B7280] max-w-sm mx-auto leading-[1.45]">
                  Theme, colors, fonts and button styles — with a live preview.
                </p>
                <Link
                  to={`/dashboard/websites/${site.id}/edit`}
                  className="mt-4 inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6]"
                >
                  <Palette className="w-4 h-4 text-white" />
                  Open Editor
                </Link>
              </div>
            ) : (
              <PlanFeatureLock
                title="Unlock Advanced Appearance Customization"
                description="Custom color palettes, light/dark modes, button shapes, and typography controls are included on the Pro plan."
                requiredPlan="pro"
                currentPlan={entitlements.planId}
                highlights={['Light & Dark Mode', 'Custom Brand Colors', 'Button Styles', 'Typography Presets']}
              />
            )}
          </div>
        </ScrollReveal>
      )}

      {/* Analytics */}
      {section === 'analytics' && (
        entitlements.canUseAnalytics ? (
          <WebsiteAnalytics websiteId={site.id} />
        ) : (
          <div className="mt-4">
            <PlanFeatureLock
              title="Unlock Website Analytics"
              description="Upgrade to Starter or Pro to track website views, unique visitors, WhatsApp clicks, and product interest."
              requiredPlan="starter"
              currentPlan={entitlements.planId}
              highlights={['Total Views', 'Unique Visitors', 'WhatsApp & Call Clicks', 'Product Clicks']}
            />
          </div>
        )
      )}

      {/* SEO */}
      {section === 'seo' && (
        <ScrollReveal key="seo" direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-5">
            <div className="flex items-center gap-3">
              <IosIcon icon={SeoIcon} color="green" size="row" />
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">SEO Preview</h2>
            </div>
            <div className="mt-3 rounded-xl border border-[#E5E5EA] p-3.5">
              <p className="text-[15px] font-medium text-[#007AFF] truncate">{site.content?.business_name || site.name} — linkos.app/{site.slug}</p>
              <p className="mt-0.5 text-[13px] text-[#34C759]">https://linkos.app/{site.slug}</p>
              <p className="mt-1 text-[14px] text-[#3C3C43]">{site.content?.description || site.content?.bio || 'No description set yet.'}</p>
            </div>
            <p className="mt-3 text-[13px] text-[#6B7280]">
              Title and description come from your business name and description — edit them in the Content editor.
            </p>
          </div>
        </ScrollReveal>
      )}

      {/* Settings */}
      {section === 'settings' && (
        <ScrollReveal key="settings" direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-[#E5E5EA] bg-white p-5">
            <div className="flex items-center gap-3 mb-3">
              <IosIcon icon={Settings} color="gray" size="row" />
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Website Settings</h2>
            </div>
            <label htmlFor="ws-name" className="mt-3 block text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">
              Name
            </label>
            <input
              id="ws-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full h-11 rounded-xl border border-[#E5E5EA] px-3.5 text-[14px] text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 focus:border-[#007AFF]"
            />
            <div className="mt-3 flex items-center justify-between">
              <label htmlFor="ws-slug" className="block text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">
                URL Slug
              </label>
              {!entitlements.canUseCustomDomain && (
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF9500]">
                  <Lock className="w-3 h-3" />
                  Starter+ required
                </span>
              )}
            </div>
            <div className={`mt-1.5 flex items-center h-11 rounded-xl border border-[#E5E5EA] px-3.5 ${!entitlements.canUseCustomDomain ? 'bg-[#F2F2F7] opacity-75' : ''}`}>
              <span className="font-mono text-[13px] text-[#8E8E93]">linkos.app/</span>
              <input
                id="ws-slug"
                value={slug}
                disabled={!entitlements.canUseCustomDomain}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                className="flex-1 font-mono text-[14px] text-[#1C1C1E] focus:outline-none bg-transparent disabled:cursor-not-allowed"
              />
            </div>
            {!entitlements.canUseCustomDomain && (
              <div className="mt-3">
                <PlanLimitBanner
                  compact
                  title="Custom URL slugs require Starter"
                  description="Upgrade to Starter or Pro to edit your linkos.app/yourname address."
                  currentPlan={entitlements.planId}
                  requiredPlan="starter"
                />
              </div>
            )}
            {settingsError && (
              <p className="mt-3 text-[13px] font-medium text-[#FF3B30]">{settingsError}</p>
            )}
            <button
              type="button"
              onClick={saveSettings}
              disabled={savingSettings}
              className="mt-4 inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] disabled:opacity-60"
            >
              {savingSettings && <Loader2 className="w-4 h-4 animate-spin text-white" />}
              Save Settings
            </button>
          </div>
          <div className="rounded-2xl border border-[#FF3B30]/30 bg-white p-5">
            <div className="flex items-center gap-3">
              <IosIcon icon={Trash2} color="red" size="row" />
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#FF3B30]">Danger Zone</h2>
                <p className="text-[13px] text-[#6B7280]">Deleting a website removes its content permanently.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (window.confirm(`Delete "${site.name}"? This cannot be undone.`)) {
                  await deleteWebsite(site.id);
                  navigate('/dashboard/websites');
                }
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#FF3B30] text-[14px] font-semibold text-white hover:bg-[#e0332a]"
            >
              <Trash2 className="w-4 h-4 text-white" />
              Delete Website
            </button>
          </div>
          </div>
        </ScrollReveal>
      )}
      {previewOpen && <WebsitePreviewModal websiteId={site.id} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
};

const WebsiteOverview: React.FC<{
  siteId: string;
  onOpenAnalytics: () => void;
  onOpenSettings: () => void;
}> = ({ siteId, onOpenAnalytics, onOpenSettings }) => {
  const { data } = useSWR(['website-analytics', siteId], () => StorageService.getAnalyticsSummary(siteId));
  const cards: { label: string; value: number; icon: React.ElementType; color: IosIconColor }[] = [
    { label: 'Total Visitors', value: data?.unique_visitors ?? 0, icon: Globe, color: 'teal' },
    { label: 'Website Views', value: data?.total_views ?? 0, icon: Eye, color: 'blue' },
    { label: 'WhatsApp Clicks', value: data?.whatsapp_clicks ?? 0, icon: Share2, color: 'green' },
    { label: 'Call Clicks', value: data?.call_clicks ?? 0, icon: BarChart3, color: 'orange' },
  ];
  return (
    <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((k, idx) => (
        <ScrollReveal
          key={k.label}
          direction="down"
          distance={26}
          delay={idx * 0.05}
          amount={0.1}
          margin="0px 0px 0px 0px"
        >
          <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{k.label}</p>
              <IosIcon icon={k.icon} color={k.color} size="compact" />
            </div>
            <p className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
              {k.value.toLocaleString()}
            </p>
          </div>
        </ScrollReveal>
      ))}
      <ScrollReveal direction="down" distance={28} delay={0.1} amount={0.05} margin="0px 0px 0px 0px" className="col-span-2 lg:col-span-4">
        <div className="rounded-2xl border border-[#E5E5EA] bg-white p-5">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Quick Actions</h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <Link
              to={`/dashboard/websites/${siteId}/edit`}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              <FileText className="w-4 h-4 text-white" />
              Edit Content &amp; Design
            </Link>
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="inline-flex items-center gap-2 px-3.5 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <IosIcon icon={BarChart3} color="orange" size="compact" />
              View Analytics
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-3.5 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <IosIcon icon={Settings} color="gray" size="compact" />
              Settings
            </button>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
};

const WebsiteAnalytics: React.FC<{ websiteId: string }> = ({ websiteId }) => {
  const { data } = useSWR(['website-analytics', websiteId], () => StorageService.getAnalyticsSummary(websiteId));
  const cards: { label: string; value: number; icon: React.ElementType; color: IosIconColor }[] = [
    { label: 'Total Views', value: data?.total_views ?? 0, icon: Eye, color: 'blue' },
    { label: 'Unique Visitors', value: data?.unique_visitors ?? 0, icon: Globe, color: 'teal' },
    { label: 'WhatsApp Clicks', value: data?.whatsapp_clicks ?? 0, icon: Share2, color: 'green' },
    { label: 'Call Clicks', value: data?.call_clicks ?? 0, icon: BarChart3, color: 'orange' },
    { label: 'Product Views', value: data?.product_clicks ?? 0, icon: LayoutTemplate, color: 'purple' },
    { label: 'Link Clicks', value: data?.link_clicks ?? 0, icon: ExternalLink, color: 'indigo' },
  ];
  return (
    <div className="mt-4 grid grid-cols-2 lg:grid-cols-3 gap-3">
      {cards.map((k, idx) => (
        <ScrollReveal
          key={k.label}
          direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
          distance={26}
          delay={(idx % 3) * 0.05}
          amount={0.1}
          margin="0px 0px 0px 0px"
        >
          <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{k.label}</p>
              <IosIcon icon={k.icon} color={k.color} size="compact" />
            </div>
            <p className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
              {k.value.toLocaleString()}
            </p>
          </div>
        </ScrollReveal>
      ))}
    </div>
  );
};
