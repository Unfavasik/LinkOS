import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Search, Globe, Lock, Crown } from 'lucide-react';
import useSWR from 'swr';
import { ALL_TEMPLATES, TEMPLATE_CATEGORIES, type PageTemplate } from '../../data/templates';
import { THEME_PALETTES } from '../../lib/theme';
import { fetchMyWebsites, isSlugAvailable, slugify, suggestSlugs } from '../../lib/websites';
import { StorageService } from '../../lib/storage';
import { isProTemplate, mergeTemplate, useTemplateOverrides } from '../../lib/templateService';
import type { Profile } from '../../types';
import { TemplateApplyWizard } from '../../components/templates/TemplateApplyWizard';
import { ProPaywallModal } from '../../components/templates/ProPaywallModal';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { nextUpgradeTier, usePlanEntitlements } from '../../lib/planLimits';

export const CreateWebsitePage: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [wizardTemplate, setWizardTemplate] = useState<PageTemplate | null>(null);
  const [paywallTemplate, setPaywallTemplate] = useState<PageTemplate | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const { data: overrides } = useTemplateOverrides();
  const { data: existingSites = [] } = useSWR('my-websites', fetchMyWebsites);
  const { entitlements } = usePlanEntitlements(userProfile?.plan);

  useEffect(() => {
    StorageService.getCurrentUserProfile()
      .then(setUserProfile)
      .catch(() => {})
      .finally(() => setProfileLoaded(true));
  }, []);

  const atWebsiteLimit =
    entitlements.websiteLimit !== null && existingSites.length >= entitlements.websiteLimit;
  const upgradeTarget = nextUpgradeTier(entitlements.planId) || 'pro';

  const slugPreview = useMemo(() => slugify(name.trim() || 'my-website'), [name]);
  const [slugTaken, setSlugTaken] = useState(false);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    const clean = name.trim();
    if (!clean) {
      setSlugTaken(false);
      setSuggestions([]);
      setCheckingSlug(false);
      return;
    }
    setCheckingSlug(true);
    const timer = window.setTimeout(async () => {
      const taken = !(await isSlugAvailable(slugPreview));
      setSlugTaken(taken);
      setSuggestions(taken ? await suggestSlugs(clean) : []);
      setCheckingSlug(false);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [name, slugPreview]);

  const mergedTemplates = useMemo(
    () => ALL_TEMPLATES.map((t) => mergeTemplate(t, overrides?.[t.id])),
    [overrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedTemplates.filter(
      (t) =>
        (category === 'All' || t.category === category) &&
        (!q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)),
    );
  }, [mergedTemplates, query, category]);

  const create = () => {
    if (!selected || atWebsiteLimit) return;
    const picked = mergedTemplates.find((t) => t.id === selected) ?? null;
    if (!picked) return;
    if (isProTemplate(picked) && !entitlements.canUsePremiumTemplates) {
      setPaywallTemplate(picked);
      return;
    }
    setError(null);
    setWizardTemplate(picked);
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto rounded-2xl bg-[#F2F2F7]">
      <button
        type="button"
        onClick={() => navigate('/dashboard/websites')}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] hover:text-[#0066D6]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Websites
      </button>

      <ScrollReveal direction="down" distance={26} amount={0.1} margin="0px 0px 0px 0px">
        <div className="mt-3 flex items-center gap-3.5">
          <IosIcon icon={Globe} color="teal" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              Create New Website
            </h1>
            <p className="mt-0.5 text-[14px] text-[#6B7280] leading-[1.45]">
              Pick a template to create your own editable copy. The original template is never modified.
            </p>
          </div>
        </div>
      </ScrollReveal>

      {profileLoaded && atWebsiteLimit ? (
        <div className="mt-6">
          <PlanFeatureLock
            title={`You’ve reached your ${entitlements.planName} plan website limit`}
            description={`Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'} (${existingSites.length}/${entitlements.websiteLimit} used). Delete an existing site or upgrade to create more websites.`}
            currentPlan={entitlements.planId}
            requiredPlan={upgradeTarget}
            highlights={['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing']}
          />
        </div>
      ) : (
      <>
      <ScrollReveal direction="left" distance={30} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5">
        <label htmlFor="website-name" className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">
          Website Name
        </label>
        <input
          id="website-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. My Cafe, Anant Seat Covers, My Portfolio"
          className="mt-2 w-full h-11 rounded-xl border border-[#E5E5EA] px-3.5 text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF]"
        />
        <p className="mt-2 text-[13px] text-[#6B7280]">
          Your URL will be <span className="font-mono text-[#1C1C1E]">linkos.app/{slugPreview}</span>
          {checkingSlug && <span className="ml-2 text-[#8E8E93]">checking…</span>}
        </p>
        {slugTaken && !checkingSlug && (
          <div className="mt-3 rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/10 p-3.5">
            <p className="text-[13px] font-semibold text-[#1C1C1E]">
              linkos.app/{slugPreview} is already taken
            </p>
            <p className="mt-0.5 text-[13px] text-[#3C3C43]">Tap a suggestion to use it:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setName(s)}
                  className="rounded-lg border border-[#E5E5EA] bg-white px-3 py-1 font-mono text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                >
                  {s}
                </button>
              ))}
              {suggestions.length === 0 && (
                <span className="text-[13px] text-[#6B7280]">Loading suggestions…</span>
              )}
            </div>
            <p className="mt-2 text-[12px] text-[#6B7280]">
              You can still create — a free suffix will be added automatically.
            </p>
          </div>
        )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="right" distance={28} delay={0.07} amount={0.1} margin="0px 0px 0px 0px">
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates"
            aria-label="Search templates"
            className="w-full h-10 rounded-xl border border-[#E5E5EA] bg-white pl-10 pr-3 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF]"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['All', ...TEMPLATE_CATEGORIES.map((c) => c)].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 px-3.5 h-9 rounded-xl text-[13px] font-semibold transition-colors ${
                category === cat
                  ? 'bg-[#007AFF] text-white'
                  : 'border border-[#E5E5EA] bg-white text-[#3C3C43] hover:bg-[#F2F2F7]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        </div>
      </ScrollReveal>

      {error && <p className="mt-4 text-[13px] font-semibold text-[#FF3B30]">{error}</p>}

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((t, idx) => {
          const isSelected = selected === t.id;
          const isPremiumLocked = isProTemplate(t) && !entitlements.canUsePremiumTemplates;
          return (
            <ScrollReveal
              key={t.id}
              direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
              distance={32}
              delay={(idx % 3) * 0.05}
              amount={0.08}
              margin="0px 0px 0px 0px"
            >
              <button
                type="button"
                onClick={() => {
                  if (isPremiumLocked) {
                    setPaywallTemplate(t);
                    return;
                  }
                  setSelected(isSelected ? null : t.id);
                }}
                className={`relative w-full text-left rounded-2xl border-2 overflow-hidden bg-white transition-colors ${
                  isSelected
                    ? 'border-[#007AFF] shadow-md'
                    : isPremiumLocked
                    ? 'border-[#E5E5EA] opacity-90 hover:border-[#FF9500]/60'
                    : 'border-[#E5E5EA] hover:border-[#C7C7CC]'
                }`}
              >
                {isSelected && (
                  <span className="absolute top-3 right-3 z-10 w-6 h-6 rounded-full bg-[#007AFF] text-white flex items-center justify-center">
                    <Check className="w-4 h-4" />
                  </span>
                )}
                {isProTemplate(t) && (
                  <span
                    className={`absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-white ${
                      isPremiumLocked ? 'bg-[#1C1C1E]/85' : 'bg-[#FF9500]'
                    }`}
                  >
                    {isPremiumLocked ? <Lock className="w-3 h-3" /> : <Crown className="w-3 h-3" />}
                    {isPremiumLocked ? 'Starter / Pro' : 'Premium'}
                  </span>
                )}
                <div className="h-32 overflow-hidden" style={{ background: THEME_PALETTES[t.theme]?.bg || '#f4f4f5' }}>
                  <img src={t.cover_url || '/images/cafe/cover.webp'} alt={`${t.name} template`} className="w-full h-full object-cover" />
                </div>
                <div className="p-3.5">
                  <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{t.name}</p>
                  <p className="mt-0.5 text-[13px] text-[#6B7280]">
                    {t.category} template{isPremiumLocked ? ' · Locked on Free plan' : ''}
                  </p>
                </div>
              </button>
            </ScrollReveal>
          );
        })}
      </div>

      {selected && (
        <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-[#E5E5EA] bg-white p-3.5 shadow-lg">
          <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">
            {mergedTemplates.find((t) => t.id === selected)?.name} selected
          </p>
          <button
            type="button"
            onClick={create}
            className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors shrink-0"
          >
            Create Website
          </button>
        </div>
      )}
      </>
      )}

      {wizardTemplate && profileLoaded && (
        <TemplateApplyWizard
          template={wizardTemplate}
          existingProfile={userProfile}
          websiteMode
          initialSlug={slugPreview}
          onWebsitePublished={(site) => {
            setWizardTemplate(null);
            navigate(`/dashboard/websites/${site.id}`);
          }}
          onClose={() => setWizardTemplate(null)}
          onPublished={() => setWizardTemplate(null)}
        />
      )}

      {paywallTemplate && (
        <ProPaywallModal
          templateName={paywallTemplate.name}
          templateId={paywallTemplate.id}
          onClose={() => setPaywallTemplate(null)}
        />
      )}
    </div>
  );
};
