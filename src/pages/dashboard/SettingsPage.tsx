import React, { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Settings,
  Globe,
  AtSign,
  Check,
  AlertCircle,
  Save,
  RotateCcw,
  Crown,
  Lock,
  ArrowRight,
  Trash2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAppTheme, type AppThemePreference } from '../../lib/appTheme';
import { TwoFactorSettingsCard } from '../../components/auth/TwoFactorSettingsCard';
import { ConfirmDialog } from '../../components/ui/Modal';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { Profile } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { LinkosBrand } from '../../components/common/LinkOsLogo';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanLifecycleBanner } from '../../components/dashboard/PlanLifecycleBanner';
import { PlanLimitError, nextUpgradeTier, shouldShowLinkosBranding, usePlanEntitlements } from '../../lib/planLimits';
import { formatPlanStatusSummary, summarizePlanWebsiteUsage } from '../../lib/planLifecycle';
import { PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { getAppHost, getConfiguredPlatformHost } from '../../lib/siteConfig';
import { iosToast } from '../../lib/iosToastStore';
import { planDrawer } from '../../lib/planDrawerStore';
import {
  DELETION_GRACE_DAYS,
  getDeletionCountdown,
  getMyAccountDeletionRequest,
  type AccountDeletionRequest,
} from '../../lib/accountDeletion';

interface WebsiteDomainRow {
  id: string;
  website_id: string;
  domain: string;
  verified: boolean;
  status: string;
}

export const SettingsPage: React.FC = () => {
  const { profile, setProfile } = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  }>();
  const { entitlements, lifecycle } = usePlanEntitlements(profile);
  const { preference: themePref, setTheme: setAppThemePref } = useAppTheme();
  const { data: myWebsites = [] } = useSWR('my-websites', fetchMyWebsites);
  const websiteUsage = summarizePlanWebsiteUsage(myWebsites, entitlements.websiteLimit);

  const [username, setUsername] = useState(profile?.username || '');
  const [usernameStatus, setUsernameStatus] = useState<'same' | 'short' | 'checking' | 'free' | 'taken'>('same');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [savingUsername, setSavingUsername] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Custom domain (backed by public.website_domains)
  const [selectedWebsiteId, setSelectedWebsiteId] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [existingDomainRow, setExistingDomainRow] = useState<WebsiteDomainRow | null>(null);
  const [domainSaving, setDomainSaving] = useState(false);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [domainNotice, setDomainNotice] = useState<string | null>(null);
  const [confirmDisconnectDomain, setConfirmDisconnectDomain] = useState(false);
  const [deletionReq, setDeletionReq] = useState<AccountDeletionRequest | null>(null);
  const [brandingSaving, setBrandingSaving] = useState(false);
  const [brandingSaved, setBrandingSaved] = useState(false);
  const [brandingError, setBrandingError] = useState<string | null>(null);

  const isBrandingShown = shouldShowLinkosBranding(profile, entitlements);

  useEffect(() => {
    if (!selectedWebsiteId && myWebsites.length > 0) {
      setSelectedWebsiteId(myWebsites[0].id);
    }
  }, [myWebsites, selectedWebsiteId]);

  useEffect(() => {
    setConfirmDisconnectDomain(false);
    let alive = true;
    async function loadDomain() {
      if (!isSupabaseConfigured || !supabase || !selectedWebsiteId || !entitlements.canUseExternalDomain) {
        if (alive) setExistingDomainRow(null);
        return;
      }
      const { data, error } = await supabase
        .from('website_domains')
        .select('id, website_id, domain, verified, status')
        .eq('website_id', selectedWebsiteId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!alive) return;
      if (!error && data) {
        const row = data as WebsiteDomainRow;
        setExistingDomainRow(row);
        setCustomDomain(row.domain || '');
      } else {
        setExistingDomainRow(null);
        setCustomDomain('');
      }
    }
    void loadDomain();
    return () => {
      alive = false;
    };
  }, [selectedWebsiteId, entitlements.canUseExternalDomain]);

  const handleToggleBranding = async (nextShow: boolean) => {
    if (!profile || !entitlements.canRemoveBranding || brandingSaving) return;
    setBrandingSaving(true);
    setBrandingError(null);
    try {
      const updated = await StorageService.saveProfile({
        ...profile,
        show_branding: nextShow,
      });
      setProfile(updated);
      setBrandingSaved(true);
      iosToast.saved('Branding Updated', nextShow ? 'Linkos branding is now visible.' : 'Linkos branding is now hidden.');
      setTimeout(() => setBrandingSaved(false), 2000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update branding preference.';
      setBrandingError(msg);
      iosToast.error('Update Failed', msg);
    } finally {
      setBrandingSaving(false);
    }
  };

  useEffect(() => {
    if (profile?.username) {
      setUsername(profile.username);
    }
  }, [profile?.username]);

  useEffect(() => {
    let alive = true;
    void getMyAccountDeletionRequest()
      .then((req) => {
        if (alive) setDeletionReq(req);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const deletionCountdown = deletionReq
    ? getDeletionCountdown(deletionReq.scheduled_purge_at)
    : null;

  // Debounced live Supabase check whenever the user edits their public page handle
  useEffect(() => {
    if (!entitlements.canUseCustomDomain) {
      setUsernameStatus('same');
      setUsernameSuggestions([]);
      return;
    }
    const clean = username.trim().toLowerCase().replace(/^-+|-+$/g, '');
    const current = (profile?.username || '').trim().toLowerCase();
    if (!clean || clean === current) {
      setUsernameStatus('same');
      setUsernameSuggestions([]);
      return;
    }
    if (clean.length < 4) {
      setUsernameStatus('short');
      setUsernameSuggestions([]);
      return;
    }
    let cancelled = false;
    setUsernameStatus('checking');
    const timer = window.setTimeout(async () => {
      const avail = await StorageService.checkUsernameAvailability(clean, profile?.id);
      if (cancelled) return;
      setUsernameStatus(avail ? 'free' : 'taken');
      if (!avail) {
        const nextSuggestions = await StorageService.suggestAvailableUsernames(clean, profile?.id);
        if (!cancelled) setUsernameSuggestions(nextSuggestions);
      } else {
        setUsernameSuggestions([]);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, profile?.id, profile?.username, entitlements.canUseCustomDomain]);

  const handleUsernameChange = (val: string) => {
    if (!entitlements.canUseCustomDomain) return;
    const clean = val
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .replace(/--+/g, '-')
      .slice(0, 30);
    setUsername(clean);
    setSaveError(null);
  };

  const handleSaveUsername = async () => {
    const clean = username.trim().toLowerCase().replace(/^-+|-+$/g, '');
    if (
      !profile ||
      !clean ||
      savingUsername ||
      usernameStatus !== 'free' ||
      !entitlements.canUseCustomDomain
    ) {
      return;
    }
    setSavingUsername(true);
    setSaveError(null);
    try {
      const updated = await StorageService.saveProfile({ ...profile, username: clean });
      setProfile(updated);
      setUsername(updated.username);
      setUsernameStatus('same');
      setSaveSuccess(true);
      iosToast.saved('Page URL Saved', `Your page address is now /${updated.username}`);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      if (err instanceof PlanLimitError) {
        setSaveError(err.message);
        iosToast.error('Plan Limit', err.message);
      } else if (err instanceof Error && /already taken|at least 4 characters/i.test(err.message)) {
        setUsernameStatus('taken');
        setSaveError(err.message);
        iosToast.error('Username Unavailable', err.message);
      } else {
        const msg = err instanceof Error ? err.message : 'Could not update your page URL. Please try again.';
        setSaveError(msg);
        iosToast.error('Save Failed', msg);
      }
    } finally {
      setSavingUsername(false);
    }
  };

  const handleConnectDomain = async () => {
    if (!entitlements.canUseExternalDomain) {
      planDrawer.openForFeature('external_domain', {
        currentPlan: entitlements.planId,
        source: 'settings-custom-domain',
      });
      return;
    }
    const cleanDomain = customDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!cleanDomain || !cleanDomain.includes('.')) {
      setDomainError('Please enter a valid domain name (for example, yourbusiness.com).');
      return;
    }
    if (!selectedWebsiteId) {
      setDomainError('Create a website first before connecting a custom domain.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setDomainError('Custom domains require a live backend connection.');
      return;
    }
    setDomainSaving(true);
    setDomainError(null);
    setDomainNotice(null);
    try {
      const res = existingDomainRow
        ? await supabase
            .from('website_domains')
            .update({ domain: cleanDomain })
            .eq('id', existingDomainRow.id)
            .select('id, website_id, domain, verified, status')
            .single()
        : await supabase
            .from('website_domains')
            .insert({ website_id: selectedWebsiteId, domain: cleanDomain })
            .select('id, website_id, domain, verified, status')
            .single();
      if (res.error) {
        if (res.error.code === '23505') {
          throw new Error('This domain is already connected to another website.');
        }
        if (res.error.code === 'P0001' && res.error.message) {
          throw new Error(res.error.message);
        }
        throw new Error(res.error.message || 'Could not save custom domain.');
      }
      if (res.data) {
        const saved = res.data as WebsiteDomainRow;
        setExistingDomainRow(saved);
        setCustomDomain(saved.domain);
        setDomainNotice(
          saved.verified
            ? `${saved.domain} is connected and verified.`
            : `${saved.domain} saved. Point your DNS CNAME record to ${getConfiguredPlatformHost()} for verification.`,
        );
        iosToast.saved('Domain Saved', `${saved.domain} (${saved.status || 'pending'})`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not connect custom domain.';
      setDomainError(msg);
      iosToast.error('Domain Error', msg);
    } finally {
      setDomainSaving(false);
    }
  };

  const handleDisconnectDomain = async () => {
    if (!existingDomainRow) return;
    if (!isSupabaseConfigured || !supabase) {
      setDomainError('Custom domains require a live backend connection.');
      return;
    }
    setDomainSaving(true);
    setDomainError(null);
    setDomainNotice(null);
    try {
      const removedDomain = existingDomainRow.domain;
      const res = await supabase
        .from('website_domains')
        .delete()
        .eq('id', existingDomainRow.id);
      if (res.error) {
        throw new Error(res.error.message || 'Could not disconnect custom domain.');
      }
      setExistingDomainRow(null);
      setCustomDomain('');
      setConfirmDisconnectDomain(false);
      setDomainNotice(`${removedDomain} has been disconnected from this website.`);
      iosToast.saved('Domain Disconnected', removedDomain);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not disconnect custom domain.';
      setDomainError(msg);
      iosToast.error('Disconnect Error', msg);
    } finally {
      setDomainSaving(false);
    }
  };

  const [resetDemoOpen, setResetDemoOpen] = useState(false);

  const handleResetDemo = () => {
    if (isSupabaseConfigured) return;
    setResetDemoOpen(true);
  };

  const confirmResetDemo = () => {
    StorageService.resetToDemo();
    window.location.reload();
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <ConfirmDialog
        isOpen={resetDemoOpen}
        onClose={() => setResetDemoOpen(false)}
        onConfirm={confirmResetDemo}
        title="Reset Demo Data"
        description="Reset to standard demo data? This will restore Urban Brew Café initial demo state."
        confirmLabel="Reset Demo"
        variant="danger"
      />
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] flex items-center gap-3.5">
          <IosIcon icon={Settings} color="gray" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              Account &amp; Page Settings
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
              Manage your active plan limits, public username, and custom domain settings.
            </p>
          </div>
        </div>
      </ScrollReveal>

      <PlanLifecycleBanner
        lifecycle={lifecycle}
        entitlements={entitlements}
        liveWebsiteCount={websiteUsage.liveCount}
        pausedWebsiteCount={websiteUsage.planPausedCount}
        totalWebsiteCount={websiteUsage.totalCount}
      />

      {/* 0. Active Plan & Quotas */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <IosIcon icon={Crown} color={entitlements.planId === 'pro' ? 'orange' : 'blue'} size="row" />
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] tabular-nums">
                Active Subscription · {formatPlanStatusSummary(lifecycle)}
              </p>
              <h2 className="text-[18px] font-bold tracking-[-0.01em] text-[#111827]">
                <LinkosBrand /> {entitlements.planName} Plan
              </h2>
              <p className="mt-1 text-[13px] text-[#6B7280] tabular-nums">
                {entitlements.websiteLimit === null
                  ? 'Unlimited websites'
                  : `Up to ${entitlements.websiteLimit} ${entitlements.websiteLimit === 1 ? 'website' : 'websites'}`}
                {websiteUsage.planPausedCount > 0 ? ` (${websiteUsage.liveCount} live · ${websiteUsage.planPausedCount} paused)` : ''}
                {' · '}
                {entitlements.productLimit === null
                  ? 'Unlimited products & services'
                  : `Up to ${entitlements.productLimit} products/services`}{' '}
                · {isBrandingShown ? 'Linkos branding shown' : 'Linkos branding hidden'}
              </p>
            </div>
          </div>
          {entitlements.planId === 'pro' ? (
            <Link
              to="/pricing"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
            >
              View Plans
              <ArrowRight className="w-4 h-4 text-white" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                const nextTier = nextUpgradeTier(entitlements.planId) || 'pro';
                planDrawer.open({
                  title: nextTier === 'starter' ? 'Upgrade Your Plan' : 'Upgrade to Linkos Pro',
                  description:
                    'Compare Starter and Pro right here to unlock more websites, unlimited products, custom domains, and analytics.',
                  currentPlan: entitlements.planId,
                  requiredPlan: nextTier === 'starter' ? 'starter' : 'pro',
                  source: 'settings-subscription-card',
                });
              }}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              Upgrade Plan
              <ArrowRight className="w-4 h-4 text-white" />
            </button>
          )}
        </div>
      </ScrollReveal>

      {/* 0.5 Linkos Branding Visibility */}
      <ScrollReveal direction="down" distance={24} amount={0.1}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <IosIcon
                icon={isBrandingShown ? Eye : EyeOff}
                color={entitlements.canRemoveBranding ? 'orange' : 'gray'}
                size="row"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    Show Linkos Branding
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF9500]">
                    <Crown className="w-3.5 h-3.5" />
                    Starter &amp; Pro
                  </span>
                </div>
                <p className="text-[13px] text-[#6B7280] mt-0.5">
                  {!entitlements.canRemoveBranding
                    ? '“Powered by Linkos” is shown at the bottom of your templates. Upgrade to Starter or Pro to hide it.'
                    : isBrandingShown
                    ? '“Powered by Linkos” is currently shown at the bottom of your website.'
                    : '“Powered by Linkos” is currently hidden on your website.'}
                </p>
                {brandingError && (
                  <p className="mt-1.5 text-[12.5px] font-medium text-[#FF3B30]">{brandingError}</p>
                )}
              </div>
            </div>

            {entitlements.canRemoveBranding ? (
              <div className="flex items-center gap-3 shrink-0">
                {brandingSaved && (
                  <span className="text-[12px] font-semibold text-[#34C759] inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}
                <div
                  role="group"
                  aria-label="Show or hide Linkos branding"
                  className="inline-flex rounded-xl bg-[#F2F2F7] p-1 border border-[#E5E5EA]"
                >
                  <button
                    type="button"
                    disabled={brandingSaving}
                    onClick={() => handleToggleBranding(true)}
                    className={`px-3.5 h-9 rounded-lg text-[13px] font-semibold transition-all ${
                      isBrandingShown
                        ? 'bg-white text-[#1C1C1E] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#1C1C1E]'
                    }`}
                  >
                    Show
                  </button>
                  <button
                    type="button"
                    disabled={brandingSaving}
                    onClick={() => handleToggleBranding(false)}
                    className={`px-3.5 h-9 rounded-lg text-[13px] font-semibold transition-all ${
                      !isBrandingShown
                        ? 'bg-white text-[#1C1C1E] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#1C1C1E]'
                    }`}
                  >
                    Hide
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  planDrawer.openForFeature('remove_branding', {
                    currentPlan: entitlements.planId,
                    source: 'settings-branding',
                  })
                }
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl border border-[#E5E5EA] bg-[#F8F9FB] hover:bg-[#F2F2F7] text-[13px] font-semibold text-[#007AFF] transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Upgrade to Hide
              </button>
            )}
          </div>
        </div>
      </ScrollReveal>

      {/* 1. Username & URL settings */}
      <ScrollReveal direction="left" distance={34} amount={0.12}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <IosIcon icon={AtSign} color="blue" size="row" />
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Public Page URL
                </h2>
                <p className="text-[13px] text-[#6B7280]">
                  Changing your username immediately moves your link. Update printed QR codes accordingly.
                </p>
              </div>
            </div>
            {!entitlements.canUseCustomDomain && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF9500] shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Starter+
              </span>
            )}
          </div>

          {!entitlements.canUseCustomDomain && (
            <PlanLimitBanner
              compact
              title="Custom page URL requires Starter"
              description={`Upgrade to Starter or Pro to claim and customize your ${getAppHost()}/yourname address.`}
              currentPlan={entitlements.planId}
              requiredPlan="starter"
            />
          )}

          <div className="max-w-md">
            <div
              className={`flex rounded-xl border overflow-hidden bg-white transition-colors ${
                !entitlements.canUseCustomDomain
                  ? 'border-[#E5E5EA] opacity-70 bg-[#F2F2F7]'
                  : usernameStatus === 'taken'
                  ? 'border-[#FF3B30] focus-within:ring-2 focus-within:ring-[#FF3B30]/20'
                  : usernameStatus === 'free'
                  ? 'border-[#34C759]/60 focus-within:ring-2 focus-within:ring-[#007AFF]/25'
                  : 'border-[#E5E5EA] focus-within:ring-2 focus-within:ring-[#007AFF]/25 focus-within:border-[#007AFF]'
              }`}
            >
              <span className="inline-flex items-center px-3.5 bg-[#F2F2F7] text-[#6B7280] text-[13px] font-mono border-r border-[#E5E5EA]">
                {getAppHost()}/
              </span>
              <input
                type="text"
                value={username}
                disabled={!entitlements.canUseCustomDomain || savingUsername}
                onChange={(e) => handleUsernameChange(e.target.value)}
                className="flex-1 min-w-0 px-3.5 py-2.5 text-[14px] font-mono font-medium text-[#1C1C1E] outline-hidden bg-transparent disabled:cursor-not-allowed"
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[13px]">
              <div className="min-h-[20px]">
                {usernameStatus === 'checking' && (
                  <span className="text-[#8E8E93] inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Checking availability...
                  </span>
                )}
                {usernameStatus === 'free' && (
                  <span className="text-[#34C759] font-medium flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    Available
                  </span>
                )}
                {usernameStatus === 'taken' && (
                  <span className="text-[#FF3B30] font-medium flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    Already taken
                  </span>
                )}
                {usernameStatus === 'short' && (
                  <span className="text-[#FF9500] font-medium flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    Minimum 4 characters required
                  </span>
                )}
              </div>

              {saveSuccess && (
                <span className="text-[#34C759] font-semibold flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  Updated
                </span>
              )}
            </div>

            {usernameStatus === 'taken' && usernameSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] text-[#6B7280]">Available:</span>
                {usernameSuggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleUsernameChange(s)}
                    className="px-2.5 py-1 rounded-lg border border-[#E5E5EA] bg-[#F8F9FB] hover:bg-[#F2F2F7] font-mono text-[12px] font-medium text-[#1C1C1E] transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {saveError && (
              <p className="mt-2 text-[13px] font-medium text-[#FF3B30]">{saveError}</p>
            )}

            <div className="mt-3">
              <Button
                variant="primary"
                size="md"
                label={savingUsername ? 'Updating...' : 'Update URL'}
                icon={savingUsername ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                isDisabled={
                  !entitlements.canUseCustomDomain ||
                  usernameStatus !== 'free' ||
                  savingUsername
                }
                onClick={handleSaveUsername}
              />
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* 2. Custom Domain (Pro feature) */}
      <ScrollReveal direction="right" distance={34} amount={0.12}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA]">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-6 items-center">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IosIcon icon={Globe} color="teal" size="row" />
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    Custom Domain
                  </h2>
                  <p className="text-[13px] text-[#6B7280]">
                    Connect your own .com, .in, or .store domain with automatic SSL certificates.
                  </p>
                </div>
              </div>
              <span className="text-[13px] font-semibold text-[#FF9500] shrink-0">
                <LinkosBrand /> Pro
              </span>
            </div>

            {!entitlements.canUseExternalDomain && (
              <PlanLimitBanner
                compact
                title="External custom domains require Pro"
                description="Upgrade to the Pro plan to connect your own .com, .in, or .store domain."
                currentPlan={entitlements.planId}
                requiredPlan="pro"
              />
            )}

            <div className="max-w-md space-y-3">
              {entitlements.canUseExternalDomain && myWebsites.length > 1 && (
                <select
                  aria-label="Select website for custom domain"
                  value={selectedWebsiteId}
                  onChange={(e) => {
                    setSelectedWebsiteId(e.target.value);
                    setDomainError(null);
                    setDomainNotice(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl bg-white focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden"
                >
                  {myWebsites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name} (/{site.slug})
                    </option>
                  ))}
                </select>
              )}

              <input
                type="text"
                value={customDomain}
                disabled={!entitlements.canUseExternalDomain || domainSaving}
                onChange={(e) => {
                  setCustomDomain(e.target.value);
                  setDomainError(null);
                }}
                placeholder="yourbusiness.com"
                className="w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white disabled:bg-[#F2F2F7] disabled:opacity-70 disabled:cursor-not-allowed"
              />

              {existingDomainRow && (
                <p className="text-[12.5px] text-[#6B7280]">
                  Current binding:{' '}
                  <span className="font-mono font-medium text-[#1C1C1E]">{existingDomainRow.domain}</span>{' '}
                  ·{' '}
                  <span className={existingDomainRow.verified ? 'text-[#34C759] font-semibold' : 'text-[#FF9500] font-semibold'}>
                    {existingDomainRow.verified ? 'Verified' : existingDomainRow.status || 'Pending verification'}
                  </span>
                </p>
              )}

              <div className="p-3.5 bg-[#F2F2F7] rounded-xl border border-[#E5E5EA] text-[13px] space-y-1.5">
                <div className="text-[#6B7280] font-medium text-[12px]">
                  DNS CNAME Configuration
                </div>
                <div className="flex justify-between text-[13px] text-[#3C3C43] font-mono">
                  <span>Host: @ / www</span>
                  <span>{getConfiguredPlatformHost()}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  size="md"
                  isDisabled={domainSaving}
                  label={
                    !entitlements.canUseExternalDomain
                      ? 'Unlock Custom Domain'
                      : domainSaving
                      ? 'Saving...'
                      : existingDomainRow
                      ? 'Update Custom Domain'
                      : 'Connect Custom Domain'
                  }
                  icon={
                    domainSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : entitlements.canUseExternalDomain ? (
                      <Globe className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )
                  }
                  onClick={handleConnectDomain}
                />

                {existingDomainRow && !confirmDisconnectDomain && (
                  <Button
                    variant="destructive"
                    size="md"
                    isDisabled={domainSaving}
                    label="Disconnect"
                    icon={<Trash2 className="w-4 h-4" />}
                    onClick={() => setConfirmDisconnectDomain(true)}
                  />
                )}

                {existingDomainRow && confirmDisconnectDomain && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={domainSaving}
                      onClick={() => setConfirmDisconnectDomain(false)}
                      className="h-10 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[13px] font-semibold text-[#1C1C1E] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Cancel
                    </button>
                    <Button
                      variant="destructive"
                      size="md"
                      isDisabled={domainSaving}
                      label={domainSaving ? 'Removing...' : 'Confirm Disconnect'}
                      icon={domainSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      onClick={handleDisconnectDomain}
                    />
                  </div>
                )}
              </div>

              {domainError && (
                <p className="text-[13px] font-medium text-[#FF3B30]">{domainError}</p>
              )}

              {domainNotice && (
                <p className="text-[13px] font-medium text-[#007AFF]">
                  {domainNotice}
                </p>
              )}
            </div>
          </div>

          <HairlineAccent
            figure="router"
            surface="muted"
            caption="Edge DNS routing"
            label="Custom domain edge router"
            className="rounded-xl border border-[#E5E5EA] p-3"
          />
        </div>
      </div>
      </ScrollReveal>

      {/* 3. Reset Demo Data (local/offline dev only — never shown against live Supabase) */}
      {!isSupabaseConfigured && (
        <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
          <div className="bg-white p-5 rounded-2xl border border-[#FF3B30]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <IosIcon icon={RotateCcw} color="red" size="row" />
              <div>
                <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Reset Demo Business Data
                </h3>
                <p className="text-[13px] text-[#6B7280] mt-0.5">
                  Restore sample products, reviews, and test leads for Urban Brew Café.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <Button
                variant="destructive"
                size="md"
                label="Reset Demo"
                icon={<RotateCcw className="w-4 h-4" />}
                onClick={handleResetDemo}
              />
            </div>
          </div>
        </ScrollReveal>
      )}

      {/* 3b. Appearance (Light / Dark / System) */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="bg-white dark:bg-[#1C1C1E] p-5 rounded-2xl border border-[#E5E5EA] dark:border-[#2C2C2E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <IosIcon icon={Eye} color="indigo" size="row" />
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-white">
                App Appearance
              </h3>
              <p className="text-[13px] text-[#6B7280] dark:text-[#98989D] mt-0.5">
                Choose Light, Dark, or follow your device system theme.
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-[#F2F2F7] dark:bg-[#2C2C2E] shrink-0">
            {(['light', 'dark', 'system'] as AppThemePreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAppThemePref(opt)}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-medium capitalize transition-colors cursor-pointer ${
                  themePref === opt
                    ? 'bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-white shadow-sm'
                    : 'text-[#6B7280] dark:text-[#98989D] hover:text-[#1C1C1E] dark:hover:text-white'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </ScrollReveal>

      {/* 3c. Two-Factor Authentication (2FA) */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <TwoFactorSettingsCard />
      </ScrollReveal>

      {/* 4. Delete Account (7-Day Permanent Deletion) */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="bg-white p-5 rounded-2xl border border-[#FF3B30]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <IosIcon icon={Trash2} color="red" size="row" />
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Delete Account Permanently
              </h3>
              <p className="text-[13px] text-[#6B7280] mt-0.5 leading-[1.45]">
                Apply to permanently remove your account, websites, products, and all stored data within {DELETION_GRACE_DAYS} days.
              </p>
              {deletionCountdown && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#FF3B30]">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {deletionCountdown.isDue
                      ? 'Scheduled for permanent deletion'
                      : `Deletion scheduled · ${deletionCountdown.daysRemaining}d ${deletionCountdown.hoursRemaining}h remaining (${deletionCountdown.formattedDate})`}
                  </span>
                </p>
              )}
            </div>
          </div>

          <Link
            to="/dashboard/delete-account"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 h-10 rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] text-white text-[14px] font-semibold transition-colors"
          >
            <Trash2 className="w-4 h-4 text-white" />
            <span>{deletionReq ? 'Manage Deletion Request' : 'Delete Account'}</span>
          </Link>
        </div>
      </ScrollReveal>
    </div>
  );
};
