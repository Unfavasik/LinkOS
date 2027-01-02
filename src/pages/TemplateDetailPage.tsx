import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Smartphone,
  Tablet,
  Monitor,
  ArrowRight,
  ShieldCheck,
  Wand2,
  Palette,
  Gauge,
  Search,
  RefreshCw,
  Maximize2,
  Rocket,
} from 'lucide-react';
import { TEMPLATES, getTemplateById, PageTemplate } from '../data/templates';
import { coverFor } from '../data/templateCovers';
import { useTemplateOverrides, mergeTemplate, isProTemplate, templatePromoBadge, sortTemplatesByAdminOrder } from '../lib/templateService';
import { ProCornerRibbon, PromoTagBadge } from '../components/templates/TemplateBadges';
import { ProPaywallModal } from '../components/templates/ProPaywallModal';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { StorageService } from '../lib/storage';
import { authDrawer } from '../lib/authDrawerStore';
import { formatAccountHandle } from '../lib/accountUsername';
import { fetchSavedTemplates, toggleSavedTemplate, type SavedTemplate } from '../lib/savedTemplates';
import { iosToast } from '../lib/iosToastStore';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { Profile } from '../types';
import useSWR from 'swr';
import {
  hasAuthenticatedTemplateUser,
  templateSetupPath,
} from '../lib/templateAuth';
import { usePlanEntitlements } from '../lib/planLimits';
import { fetchMyWebsites, findWebsiteByTemplate } from '../lib/websites';
import { displaySlugUrl } from '../lib/siteConfig';

const FEATURES: Array<{ icon: React.ElementType; color: IosIconColor; label: string }> = [
  { icon: Smartphone, color: 'blue', label: 'Fully Responsive' },
  { icon: Wand2, color: 'purple', label: 'Easy to Customize' },
  { icon: Palette, color: 'indigo', label: 'Clean Typography' },
  { icon: Gauge, color: 'orange', label: 'Fast Loading' },
  { icon: Search, color: 'green', label: 'SEO Structured' },
  { icon: RefreshCw, color: 'teal', label: 'Free Updates' },
];

type Device = 'mobile' | 'tablet' | 'desktop';

const DEVICE_WIDTHS: Record<Device, string> = {
  mobile: 'w-full max-w-[320px] sm:w-[340px] md:w-[360px]',
  tablet: 'w-full max-w-[540px] md:w-[640px]',
  desktop: 'w-full max-w-4xl',
};

export const TemplateDetailPage: React.FC = () => {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const { data: overrides } = useTemplateOverrides();
  const baseTemplate = getTemplateById(templateId || '');
  const template = useMemo(
    () => (baseTemplate ? mergeTemplate(baseTemplate, overrides?.[baseTemplate.id]) : undefined),
    [baseTemplate, overrides]
  );
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [savedRows, setSavedRows] = useState<SavedTemplate[]>([]);
  const [device, setDevice] = useState<Device>('mobile');
  const [existingProfile, setExistingProfile] = useState<Profile | null>(null);
  const { entitlements } = usePlanEntitlements(
    existingProfile?.plan || StorageService.getActiveUser()?.plan
  );

  useEffect(() => {
    StorageService.getCurrentUserProfile()
      .then((p) => setExistingProfile(p))
      .catch(() => setExistingProfile(null));
    const user = StorageService.getActiveUser();
    if (user) {
      fetchSavedTemplates(user.id)
        .then(setSavedRows)
        .catch(() => {});
    }
  }, []);

  const liked = Boolean(template && savedRows.some((row) => row.template_id === template.id));

  const handleToggleSave = async () => {
    if (!template) return;
    const user = StorageService.getActiveUser();
    if (!user) {
      authDrawer.open({ redirectTo: `/templates/detail/${template.id}` });
      return;
    }
    const userName =
      existingProfile?.business_name ||
      formatAccountHandle({
        accountUsername: existingProfile?.account_username || user.username,
        pageUsername: existingProfile?.username,
        fallback: 'Linkos Member',
      });
    try {
      await toggleSavedTemplate(user.id, userName, template.id, template.name);
      setSavedRows(await fetchSavedTemplates(user.id));
    } catch (err) {
      iosToast.error(
        'Could Not Save Template',
        err instanceof Error ? err.message : 'Please try again.',
      );
    }
  };

  const { data: myWebsites = [] } = useSWR('my-websites', fetchMyWebsites);
  const existingTemplateSite = template ? findWebsiteByTemplate(myWebsites, template.id) : undefined;

  const isLockedPremium = Boolean(
    template && isProTemplate(template) && !entitlements.canUsePremiumTemplates
  );

  const handleUseTemplate = useCallback(
    async (targetTemplateId?: string) => {
      const id = targetTemplateId || template?.id;
      if (!id) return;
      if (!(await hasAuthenticatedTemplateUser())) {
        authDrawer.open({ redirectTo: templateSetupPath(id) });
        return;
      }
      if (isLockedPremium && !(existingTemplateSite && existingTemplateSite.template_id === id)) {
        setPaywallOpen(true);
        return;
      }
      navigate(templateSetupPath(id));
    },
    [template?.id, isLockedPremium, existingTemplateSite, navigate]
  );

  // Listen for actions posted from the embedded preview iframe so navigation always happens in the real top app
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'linkos:use-template') {
        void handleUseTemplate(typeof data.templateId === 'string' ? data.templateId : undefined);
      } else if (
        data.type === 'linkos:navigate' &&
        typeof data.path === 'string' &&
        data.path.startsWith('/') &&
        !data.path.startsWith('//') &&
        !data.path.includes('\\')
      ) {
        navigate(data.path);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleUseTemplate, navigate]);

  const { related, relatedIdx } = useMemo(() => {
    if (!template) return { related: [] as PageTemplate[], relatedIdx: 0 };
    const activeAll = sortTemplatesByAdminOrder(
      TEMPLATES
        .filter((t) => overrides?.[t.id]?.is_active !== false)
        .map((t) => mergeTemplate(t, overrides?.[t.id])),
      overrides,
    );
    const same = activeAll.filter((t) => t.id !== template.id && t.category === template.category);
    const rest = activeAll.filter((t) => t.id !== template.id && t.category !== template.category);
    const currentIndex = Math.max(0, activeAll.findIndex((t) => t.id === template.id));
    return {
      related: [...same, ...rest].slice(0, 6),
      relatedIdx: currentIndex,
    };
  }, [template, overrides]);

  if (!template) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-[14px] text-[#6B7280]">Template not found.</p>
        <button
          type="button"
          onClick={() => navigate('/templates')}
          className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
        >
          Browse Templates
        </button>
      </div>
    );
  }

  const cover = template.cover_url || coverFor(template.id, template.category);
  const promoBadge = templatePromoBadge(template);
  const isPro = isProTemplate(template);
  const popular = template.popularity >= 90;

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] overflow-x-clip">
      <SeoHead title={`${template.name} Template — Linkos`} description={template.description} />

      <PublicNavbar />
      <ScrollProgressBar />

      <main className="max-w-2xl md:max-w-6xl mx-auto px-4 pb-28 md:pb-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 py-4 text-[13px] text-[#6B7280] overflow-x-auto [scrollbar-width:none] whitespace-nowrap">
          <Link to="/templates" className="hover:text-[#1C1C1E] transition-colors">Templates</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#C7C7CC]" />
          <span>{template.category}</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#C7C7CC]" />
          <span className="text-[#1C1C1E] font-medium">{template.name}</span>
        </nav>

        {/* Hero */}
        <div className="md:grid md:grid-cols-[1.15fr_1fr] md:gap-8 md:items-start rounded-2xl border border-[#E5E5EA] bg-white p-4 sm:p-6">
          <ScrollReveal direction="left" distance={44}>
            <div className="relative rounded-xl overflow-hidden border border-[#E5E5EA] bg-[#F2F2F7]">
              {cover?.trim() ? (
                <img src={cover.trim()} alt={`${template.name} template cover`} className="w-full h-52 sm:h-64 md:h-[360px] object-cover" />
              ) : (
                <div className="w-full h-52 sm:h-64 md:h-[360px] bg-[#F2F2F7] flex items-center justify-center">
                  <span className="text-4xl font-bold text-[#C7C7CC]">{template.name.charAt(0)}</span>
                </div>
              )}
              {isPro && <ProCornerRibbon roundedClass="rounded-tr-xl" />}
              {(promoBadge || popular) && (
                <div className="absolute top-3 left-3 z-10 pointer-events-none">
                  <PromoTagBadge badge={promoBadge || 'Popular'} />
                </div>
              )}
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" distance={44} delay={0.08} className="mt-4 md:mt-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{template.category} Template</p>
                <h1 className="mt-1 text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-[#111827] text-balance">{template.name}</h1>
              </div>
              <div className="shrink-0 flex items-center gap-1.5 flex-wrap justify-end">
                {(promoBadge || popular) && (
                  <PromoTagBadge badge={promoBadge || 'Popular'} size="sm" />
                )}
              </div>
            </div>

            <p className="text-[14px] md:text-[15px] text-[#3C3C43] leading-[1.45] mt-3 text-pretty">
              {template.description} Built for showcasing your business and taking customer inquiries cleanly on mobile.
            </p>

            {existingTemplateSite && (
              <div className="mt-4 rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/10 px-3.5 py-2.5 text-[13px] text-[#92400E]">
                You already created <span className="font-semibold text-[#111827]">&ldquo;{existingTemplateSite.name}&rdquo;</span> using this template. Delete that website first to create a new one with this template.
              </div>
            )}

            {/* Actions */}
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleUseTemplate()}
                className={`flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-xl text-[15px] font-semibold transition-colors ${
                  existingTemplateSite
                    ? 'bg-[#1C1C1E] hover:bg-black text-white'
                    : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
                }`}
              >
                {existingTemplateSite
                  ? 'Already In Use · Manage / Delete'
                  : isLockedPremium
                  ? 'Unlock Premium Template'
                  : 'Use This Template'}
                <ArrowRight className="w-4 h-4 text-white" />
              </button>
              <button
                type="button"
                onClick={() => void handleToggleSave()}
                aria-label={liked ? 'Remove from favorites' : 'Save to favorites'}
                aria-pressed={liked}
                className={`h-12 w-12 inline-flex items-center justify-center rounded-xl border transition-colors ${liked ? 'border-[#FF3B30]/40 bg-[#FF3B30]/10 text-[#FF3B30]' : 'border-[#E5E5EA] bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA]/70'}`}
              >
                <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Feature grid */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {FEATURES.map(({ icon, color, label }) => (
                <div key={label} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB]">
                  <IosIcon icon={icon} color={color} size="compact" />
                  <span className="text-[13px] font-medium text-[#1C1C1E] truncate">{label}</span>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>

        {/* Preview on Device */}
        <ScrollReveal distance={40} className="mt-8">
          <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <IosIcon icon={ShieldCheck} color="blue" size="compact" />
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Preview on Device</h2>
                  <p className="text-[12px] text-[#6B7280]">Scroll inside the screen to explore the live layout</p>
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7]">
                {([
                  { id: 'mobile', icon: Smartphone },
                  { id: 'tablet', icon: Tablet },
                  { id: 'desktop', icon: Monitor },
                ] as const).map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDevice(id)}
                    aria-label={`Preview on ${id}`}
                    aria-pressed={device === id}
                    className={`p-2 rounded-lg transition-colors ${device === id ? 'bg-white text-[#007AFF] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'}`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mt-5 flex items-center justify-center py-2">
              {related.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate(`/templates/detail/${related[(relatedIdx - 1 + related.length) % related.length].id}`)}
                  aria-label="Previous template"
                  className="hidden sm:inline-flex absolute left-0 z-10 w-10 h-10 items-center justify-center rounded-full bg-[#F2F2F7] border border-[#E5E5EA] text-[#1C1C1E] hover:bg-[#E5E5EA]/70 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              <div className={`${DEVICE_WIDTHS[device]} transition-[max-width,width] duration-200`}>
                <div
                  className={`border-[6px] border-[#1C1C1E] bg-[#1C1C1E] overflow-hidden shadow-md ${
                    device === 'desktop' ? 'rounded-2xl' : 'rounded-[2.25rem]'
                  }`}
                >
                  {/* Clean hardware top speaker pill for mobile/tablet, browser dots for desktop */}
                  {device === 'desktop' ? (
                    <div className="h-7 bg-[#1C1C1E] px-3 flex items-center gap-1.5 border-b border-white/10">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                      <span className="ml-2 text-[11px] font-mono text-white/55 truncate">
                        {displaySlugUrl(template.id)}
                      </span>
                    </div>
                  ) : (
                    <div className="h-5 bg-[#1C1C1E] flex items-center justify-center">
                      <span className="w-16 h-1.5 rounded-full bg-white/20" />
                    </div>
                  )}

                  <div className="h-[520px] md:h-[640px] bg-white">
                    <iframe
                      key={`${template.id}-${device}`}
                      src={`/templates/preview/${template.id}?embed=1`}
                      title={`${template.name} live preview`}
                      className="w-full h-full border-0"
                    />
                  </div>
                </div>
              </div>

              {related.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate(`/templates/detail/${related[(relatedIdx + 1) % related.length].id}`)}
                  aria-label="Next template"
                  className="hidden sm:inline-flex absolute right-0 z-10 w-10 h-10 items-center justify-center rounded-full bg-[#F2F2F7] border border-[#E5E5EA] text-[#1C1C1E] hover:bg-[#E5E5EA]/70 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Clean external actions outside the device frame */}
            <div className="mt-5 pt-4 border-t border-[#E5E5EA] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                {related.length > 0 && (
                  <div className="flex sm:hidden items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/templates/detail/${related[(relatedIdx - 1 + related.length) % related.length].id}`)}
                      aria-label="Previous template"
                      className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[#1C1C1E]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/templates/detail/${related[(relatedIdx + 1) % related.length].id}`)}
                      aria-label="Next template"
                      className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[#1C1C1E]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <Link
                  to={`/templates/preview/${template.id}`}
                  className="inline-flex h-11 items-center justify-center gap-2 px-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] text-[13px] font-semibold transition-colors whitespace-nowrap"
                >
                  <Maximize2 className="w-4 h-4 text-[#007AFF]" />
                  Full Screen Preview
                </Link>
              </div>

              <button
                type="button"
                onClick={() => void handleUseTemplate()}
                className={`h-11 px-5 inline-flex items-center justify-center gap-2 rounded-xl text-white text-[14px] font-semibold transition-colors whitespace-nowrap ${
                  existingTemplateSite
                    ? 'bg-[#1C1C1E] hover:bg-black'
                    : 'bg-[#007AFF] hover:bg-[#0066D6]'
                }`}
              >
                <Rocket className="w-4 h-4 text-white shrink-0" />
                {existingTemplateSite
                  ? 'Already In Use · Manage / Delete'
                  : isLockedPremium
                  ? 'Unlock Premium Template'
                  : 'Use This Template'}
                <ArrowRight className="w-4 h-4 text-white shrink-0" />
              </button>
            </div>
          </section>
        </ScrollReveal>

        {/* Related */}
        <section className="mt-10">
          <ScrollReveal distance={32}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Related Templates</h2>
              <Link to="/templates" className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </ScrollReveal>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {related.slice(0, 6).map((t: PageTemplate, idx: number) => {
              const tCover = t.cover_url || coverFor(t.id, t.category);
              const tPromo = templatePromoBadge(t);
              return (
                <ScrollReveal key={t.id} delay={idx * 0.05} distance={32} amount={0.14} margin="0px 0px 0px 0px">
                  <Link to={`/templates/detail/${t.id}`} className="relative overflow-hidden block group rounded-2xl border border-[#E5E5EA] bg-white p-2 hover:border-[#C7C7CC] transition-colors">
                    {isProTemplate(t) && <ProCornerRibbon size="sm" />}
                    <div className="relative rounded-xl overflow-hidden bg-[#F2F2F7] aspect-[4/3]">
                      {tCover?.trim() ? (
                        <img src={tCover.trim()} alt={`${t.name} template`} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-[#F2F2F7] flex items-center justify-center">
                          <span className="text-xl font-bold text-[#C7C7CC]">{t.name.charAt(0)}</span>
                        </div>
                      )}
                      {tPromo && (
                        <div className="absolute top-1.5 left-1.5 z-10 pointer-events-none">
                          <PromoTagBadge badge={tPromo} size="sm" />
                        </div>
                      )}
                    </div>
                    <p className="text-[13px] font-semibold mt-2 text-[#1C1C1E] truncate px-1">{t.name}</p>
                    <p className="text-[12px] text-[#6B7280] truncate px-1 pb-0.5">{t.category}</p>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
      </main>

      {paywallOpen && (
        <ProPaywallModal
          templateName={template.name}
          templateId={template.id}
          onClose={() => setPaywallOpen(false)}
        />
      )}
      <MobileTabBar active="Templates" />
    </div>
  );
};
