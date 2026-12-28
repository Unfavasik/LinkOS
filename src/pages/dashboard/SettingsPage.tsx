import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  Folder,
  Globe,
  Headset,
  KeyRound,
  LifeBuoy,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquareHeart,
  Palette,
  PieChart,
  RotateCcw,
  Save,
  Scale,
  Settings,
  ShoppingBag,
  Trash2,
  AtSign,
  X,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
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
import { PlanLifecycleBanner } from '../../components/dashboard/PlanLifecycleBanner';
import { PlanLimitError, nextUpgradeTier, shouldShowLinkosBranding, usePlanEntitlements } from '../../lib/planLimits';
import { formatPlanStatusSummary, summarizePlanWebsiteUsage } from '../../lib/planLifecycle';
import { PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { getAppHost, getConfiguredPlatformHost } from '../../lib/siteConfig';
import { iosToast } from '../../lib/iosToastStore';
import { planDrawer } from '../../lib/planDrawerStore';
import { useSmartBack } from '../../hooks/useSmartBack';
import {
  DELETION_GRACE_DAYS,
  getDeletionCountdown,
  getMyAccountDeletionRequest,
  type AccountDeletionRequest,
} from '../../lib/accountDeletion';

type SettingsSection = 'all' | 'security' | 'billing' | 'domains' | 'preferences';

const VALID_SECTIONS: ReadonlySet<SettingsSection> = new Set([
  'all',
  'security',
  'billing',
  'domains',
  'preferences',
]);

function resolveSettingsSection(tabParam: string | null, hash: string): SettingsSection {
  const fromQuery = (tabParam || '').trim().toLowerCase() as SettingsSection;
  if (VALID_SECTIONS.has(fromQuery)) return fromQuery;
  const fromHash = hash.replace(/^#/, '').trim().toLowerCase() as SettingsSection;
  if (VALID_SECTIONS.has(fromHash)) return fromHash;
  return 'all';
}

const SECTION_TITLES: Record<Exclude<SettingsSection, 'all'>, string> = {
  security: 'Security',
  billing: 'Billing',
  domains: 'Domains & URL',
  preferences: 'General',
};

interface WebsiteDomainRow {
  id: string;
  website_id: string;
  domain: string;
  verified: boolean;
  status: string;
}

const PetalIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" aria-hidden="true">
    <circle cx="12" cy="7.2" r="3.4" fill="#FF453A" />
    <circle cx="16.4" cy="10.2" r="3.4" fill="#FF9F0A" />
    <circle cx="14.7" cy="15.4" r="3.4" fill="#30D158" />
    <circle cx="9.3" cy="15.4" r="3.4" fill="#0A84FF" />
    <circle cx="7.6" cy="10.2" r="3.4" fill="#BF5AF2" />
    <circle cx="12" cy="12" r="2.1" fill="#FFD60A" />
  </svg>
);

const RowIcon: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => (
  <span
    className={`w-[28px] h-[28px] rounded-[8px] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] ${bg}`}
    aria-hidden="true"
  >
    {children}
  </span>
);

interface SettingsRowProps {
  icon: React.ReactNode;
  label: string;
  value?: string | number;
  to?: string;
  onClick?: () => void;
  danger?: boolean;
}

const SettingsRow: React.FC<SettingsRowProps> = ({ icon, label, value, to, onClick, danger }) => {
  const cls =
    'group relative flex items-center gap-3 w-full px-4 py-[13px] text-left transition-colors duration-150 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] active:bg-[#eff1f5] dark:active:bg-white/[0.07] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b8cf2]/50 last:[&>.d21-row-sep]:hidden';
  const content = (
    <>
      {icon}
      <span
        className={`flex-1 min-w-0 truncate text-[15px] font-medium tracking-[-0.012em] ${
          danger ? 'text-[#FF3B30] dark:text-[#FF453A]' : 'text-[#17181c] dark:text-[#f4f4f5]'
        }`}
      >
        {label}
      </span>
      {value !== undefined && (
        <span className="text-[14px] font-normal text-[#646b78] dark:text-[#8e8e93] tabular-nums shrink-0">
          {value}
        </span>
      )}
      {!danger && (
        <ChevronRight
          className="w-[16px] h-[16px] text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform shrink-0"
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}
      <span
        aria-hidden="true"
        className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[56px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
      />
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  );
};

const SettingsGroup: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-1.5">
    {title && (
      <h2 className="px-4 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
        {title}
      </h2>
    )}
    <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
      {children}
    </div>
  </section>
);

export const SettingsPage: React.FC = () => {
  const { profile, setProfile } = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const goBack = useSmartBack('/dashboard');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = useMemo(
    () => resolveSettingsSection(searchParams.get('tab'), location.hash),
    [searchParams, location.hash],
  );

  const handleSelectSection = (next: SettingsSection) => {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'all') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', next);
    }
    setSearchParams(nextParams, { replace: false });
  };

  const { entitlements, lifecycle } = usePlanEntitlements(profile);
  const { preference: themePref, setTheme: setAppThemePref } = useAppTheme();
  const { data: myWebsites = [] } = useSWR('my-websites', fetchMyWebsites);
  const websiteUsage = summarizePlanWebsiteUsage(myWebsites, entitlements.websiteLimit);

  const activeEmail = profile?.email || StorageService.getActiveUser()?.email || '';
  const displayName =
    profile?.business_name?.trim() || profile?.username?.trim() || activeEmail.split('@')[0] || 'My Account';
  const avatarSrc = profile?.avatar_url?.trim() || '/images/default-avatar.png';
  const websiteCountLabel = `${myWebsites.length} ${myWebsites.length === 1 ? 'website' : 'websites'}`;
  const themeLabel =
    themePref === 'light' ? 'Light' : themePref === 'dark' ? 'Dark' : 'System';

  const [signOutOpen, setSignOutOpen] = useState(false);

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

  const handleConfirmSignOut = () => {
    setSignOutOpen(false);
    StorageService.logout();
    navigate('/');
  };

  const cardSurfaceCls =
    'd21-settings-card bg-white dark:bg-[#141416] rounded-[18px]';

  const headerTitle =
    activeSection === 'all' ? 'Settings' : SECTION_TITLES[activeSection];

  const handleHeaderAction = () => {
    if (activeSection !== 'all') {
      handleSelectSection('all');
      return;
    }
    goBack();
  };

  return (
    <div className="max-w-[540px] mx-auto px-4 lg:px-0 pb-12 pt-3 lg:pt-2 space-y-5">
      <ConfirmDialog
        isOpen={resetDemoOpen}
        onClose={() => setResetDemoOpen(false)}
        onConfirm={confirmResetDemo}
        title="Reset Demo Data"
        description="Reset to standard demo data? This will restore Urban Brew Café initial demo state."
        confirmLabel="Reset Demo"
        variant="danger"
      />
      <ConfirmDialog
        isOpen={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        onConfirm={handleConfirmSignOut}
        title="Sign Out"
        description="Sign out of your Linkos account on this device? You can sign back in anytime."
        confirmLabel="Sign Out"
        variant="danger"
      />

      {/* Top Bar — 21st.dev / iOS Settings sheet header on mobile & clean General Sans title on desktop */}
      <div className="relative flex items-center justify-center min-h-[42px] lg:justify-start lg:gap-3">
        <button
          type="button"
          onClick={handleHeaderAction}
          aria-label={activeSection === 'all' ? 'Close settings' : 'Back to settings'}
          className={`absolute left-0 lg:static w-9 h-9 rounded-full bg-white dark:bg-[#1c1c1e] d21-settings-card hover:bg-[#f7f8fa] dark:hover:bg-white/[0.1] active:scale-95 flex items-center justify-center text-[#17181c] dark:text-[#f4f4f5] transition-[background-color,transform] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50 ${
            activeSection === 'all' ? 'lg:hidden' : ''
          }`}
        >
          {activeSection === 'all' ? (
            <X className="w-[17px] h-[17px]" strokeWidth={1.9} aria-hidden="true" />
          ) : (
            <ChevronLeft className="w-[19px] h-[19px]" strokeWidth={2} aria-hidden="true" />
          )}
        </button>
        <h1 className="d21-display text-[17px] lg:text-[26px] font-semibold tracking-[-0.025em] text-[#17181c] dark:text-white leading-none">
          {headerTitle}
        </h1>
      </div>

      {/* OVERVIEW — Exact 21st.dev / iOS Grouped Settings layout */}
      {activeSection === 'all' && (
        <div className="space-y-5">
          {/* Top Profile Summary Card */}
          <Link
            to="/dashboard/profile"
            className="d21-settings-card group flex items-center gap-3.5 rounded-[18px] bg-white dark:bg-[#141416] px-4 py-3 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.04] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
          >
            <img
              src={avatarSrc}
              alt={displayName}
              className="w-11 h-11 rounded-full object-cover ring-1 ring-[#101524]/[0.08] dark:ring-white/[0.12] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="d21-display text-[15.5px] font-semibold tracking-[-0.02em] text-[#17181c] dark:text-white truncate leading-tight">
                {displayName}
              </p>
              <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5 leading-tight tabular-nums">
                {websiteCountLabel}
              </p>
            </div>
            <ChevronRight
              className="w-[16px] h-[16px] text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform shrink-0"
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </Link>

          {/* Group 1: Account */}
          <SettingsGroup title="Account">
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#F5B700]">
                  <KeyRound className="w-[16px] h-[16px] text-white" strokeWidth={2.2} />
                </RowIcon>
              }
              label="Security"
              onClick={() => handleSelectSection('security')}
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#6E56CF]">
                  <CreditCard className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Billing"
              value={entitlements.planName}
              onClick={() => handleSelectSection('billing')}
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#0A84FF]">
                  <PieChart className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Usage & Analytics"
              to="/dashboard/analytics"
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#D946EF]">
                  <ShoppingBag className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Orders"
              to="/dashboard/orders"
            />
          </SettingsGroup>

          {/* Group 2: Projects / Websites */}
          <SettingsGroup title="Websites">
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#0A84FF]">
                  <Globe className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Domains & Page URL"
              onClick={() => handleSelectSection('domains')}
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#30D158]">
                  <Folder className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="My Websites"
              value={myWebsites.length}
              to="/dashboard/websites"
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-white border border-black/[0.08] dark:border-white/[0.12]">
                  <PetalIcon />
                </RowIcon>
              }
              label="Templates"
              to="/templates"
            />
          </SettingsGroup>

          {/* Group 3: App */}
          <SettingsGroup title="App">
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#8E8E93]">
                  <Settings className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="General"
              onClick={() => handleSelectSection('preferences')}
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#38BDF8]">
                  <Palette className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Appearance"
              value={themeLabel}
              onClick={() => handleSelectSection('preferences')}
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#FF5E57]">
                  <Bell className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Notifications"
              to="/dashboard/notifications"
            />
          </SettingsGroup>

          {/* Group 4: Support & Help */}
          <SettingsGroup title="Support">
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#30D158]">
                  <Headset className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Contact Support"
              to="/help/contact"
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#06B6D4]">
                  <BookOpen className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Help Center"
              to="/help"
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#6366F1]">
                  <LifeBuoy className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Support Tickets"
              to="/help/tickets"
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#FF9F0A]">
                  <MessageSquareHeart className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Feedback"
              to="/help/feedback"
            />
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#636366]">
                  <Scale className="w-[16px] h-[16px] text-white" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Legal & Policies"
              to="/legal"
            />
          </SettingsGroup>

          {/* Group 5: Sign Out */}
          <SettingsGroup>
            <SettingsRow
              icon={
                <RowIcon bg="bg-[#FF3B30]/12 dark:bg-[#FF453A]/15">
                  <LogOut className="w-[16px] h-[16px] text-[#FF3B30] dark:text-[#FF453A]" strokeWidth={2.1} />
                </RowIcon>
              }
              label="Sign out"
              danger
              onClick={() => setSignOutOpen(true)}
            />
          </SettingsGroup>
        </div>
      )}

      {/* SUB-VIEW: Plan & Billing */}
      {activeSection === 'billing' && (
        <section id="billing" className="space-y-4">
          <PlanLifecycleBanner
            lifecycle={lifecycle}
            entitlements={entitlements}
            liveWebsiteCount={websiteUsage.liveCount}
            pausedWebsiteCount={websiteUsage.planPausedCount}
            totalWebsiteCount={websiteUsage.totalCount}
          />

          <div className={`${cardSurfaceCls} p-5 space-y-4`}>
            <div className="flex items-start gap-3.5">
              <IosIcon icon={Crown} color={entitlements.planId === 'pro' ? 'orange' : 'blue'} size="row" />
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#8E8E93] tabular-nums">
                  Active subscription · {formatPlanStatusSummary(lifecycle)}
                </p>
                <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#111827] dark:text-white mt-0.5">
                  <LinkosBrand /> {entitlements.planName} Plan
                </h2>
                <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#8E8E93] tabular-nums leading-relaxed">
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
                className="w-full inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-[#0A84FF] hover:bg-[#007AFF] text-white text-[14.5px] font-semibold transition-colors"
              >
                View Plans
                <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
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
                className="w-full inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-[#0A84FF] hover:bg-[#007AFF] text-white text-[14.5px] font-semibold transition-colors cursor-pointer"
              >
                Upgrade Plan
                <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* SUB-VIEW: Primary Page & Domains */}
      {activeSection === 'domains' && (
        <section id="domains" className="space-y-4">
          {/* Primary Page URL Slug */}
          <div className={`${cardSurfaceCls} p-5 space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <IosIcon icon={AtSign} color="blue" size="row" />
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#111827] dark:text-white">
                    Primary Page URL Slug
                  </h2>
                  <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5">
                    Sets your public page address ({getAppHost()}/slug). Your{' '}
                    <Link to="/dashboard/profile" className="text-[#0A84FF] hover:underline font-medium">
                      Account Handle
                    </Link>{' '}
                    is managed separately.
                  </p>
                </div>
              </div>
              {!entitlements.canUseCustomDomain && (
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF9500] shrink-0">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Starter+
                </span>
              )}
            </div>

            {!entitlements.canUseCustomDomain && (
              <PlanLimitBanner
                compact
                title="Custom page URL slug requires Starter"
                description={`Upgrade to Starter or Pro to claim and customize your ${getAppHost()}/yourname address.`}
                currentPlan={entitlements.planId}
                requiredPlan="starter"
              />
            )}

            <div className="space-y-2.5">
              <div
                className={`flex rounded-xl border overflow-hidden transition-colors ${
                  !entitlements.canUseCustomDomain
                    ? 'border-black/[0.08] dark:border-white/[0.08] opacity-70 bg-[#F2F2F7] dark:bg-white/[0.04]'
                    : usernameStatus === 'taken'
                      ? 'bg-white dark:bg-[#1C1C1F] border-[#FF3B30]'
                      : usernameStatus === 'free'
                        ? 'bg-white dark:bg-[#1C1C1F] border-[#34C759]/60'
                        : 'bg-white dark:bg-[#1C1C1F] border-black/[0.1] dark:border-white/[0.12] focus-within:border-[#0A84FF]'
                }`}
              >
                <span className="inline-flex items-center px-3 bg-[#F2F2F7] dark:bg-white/[0.05] text-[#6B7280] dark:text-[#8E8E93] text-[12.5px] font-mono border-r border-black/[0.08] dark:border-white/[0.08]">
                  {getAppHost()}/
                </span>
                <input
                  type="text"
                  aria-label="Primary page URL slug"
                  value={username}
                  disabled={!entitlements.canUseCustomDomain || savingUsername}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2.5 text-[14px] font-mono font-medium text-[#111827] dark:text-white outline-hidden bg-transparent disabled:cursor-not-allowed"
                />
              </div>

              <div className="flex items-center justify-between text-[13px] min-h-[20px]">
                <div>
                  {usernameStatus === 'checking' && (
                    <span className="text-[#8E8E93] inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      Checking availability…
                    </span>
                  )}
                  {usernameStatus === 'free' && (
                    <span className="text-[#34C759] font-medium flex items-center gap-1">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Available
                    </span>
                  )}
                  {usernameStatus === 'taken' && (
                    <span className="text-[#FF3B30] font-medium flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      Already taken
                    </span>
                  )}
                  {usernameStatus === 'short' && (
                    <span className="text-[#FF9500] font-medium flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      Minimum 4 characters required
                    </span>
                  )}
                </div>
                {saveSuccess && (
                  <span className="text-[#34C759] font-semibold flex items-center gap-1">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Updated
                  </span>
                )}
              </div>

              {usernameStatus === 'taken' && usernameSuggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] text-[#6B7280] dark:text-[#8E8E93]">Available:</span>
                  {usernameSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleUsernameChange(s)}
                      className="px-2.5 py-1 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-[#F2F2F7] dark:bg-white/[0.06] font-mono text-[12px] font-medium text-[#111827] dark:text-white cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {saveError && <p className="text-[13px] font-medium text-[#FF3B30]">{saveError}</p>}

              <Button
                variant="primary"
                size="md"
                label={savingUsername ? 'Updating…' : 'Update Page URL'}
                icon={savingUsername ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                isDisabled={!entitlements.canUseCustomDomain || usernameStatus !== 'free' || savingUsername}
                onClick={handleSaveUsername}
              />
            </div>
          </div>

          {/* Show Linkos Branding */}
          <div className={`${cardSurfaceCls} p-5 space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <IosIcon
                  icon={isBrandingShown ? Eye : EyeOff}
                  color={entitlements.canRemoveBranding ? 'orange' : 'gray'}
                  size="row"
                />
                <div>
                  <h2 className="text-[15.5px] font-semibold text-[#111827] dark:text-white">
                    Show Linkos Branding
                  </h2>
                  <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5">
                    {!entitlements.canRemoveBranding
                      ? 'Upgrade to Starter or Pro to hide “Powered by Linkos”.'
                      : isBrandingShown
                        ? 'Currently shown at the bottom of your website.'
                        : 'Currently hidden on your website.'}
                  </p>
                  {brandingError && (
                    <p className="mt-1 text-[12.5px] font-medium text-[#FF3B30]">{brandingError}</p>
                  )}
                </div>
              </div>
              {entitlements.canRemoveBranding ? (
                <div className="flex items-center gap-2 shrink-0">
                  {brandingSaved && (
                    <span className="text-[12px] font-semibold text-[#34C759] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" /> Saved
                    </span>
                  )}
                  <SegmentedControl
                    value={isBrandingShown ? 'show' : 'hide'}
                    onChange={(val) => void handleToggleBranding(val === 'show')}
                    label="Show or hide Linkos branding"
                    size="sm"
                    isDisabled={brandingSaving}
                  >
                    <SegmentedControlItem value="show" label="Show" />
                    <SegmentedControlItem value="hide" label="Hide" />
                  </SegmentedControl>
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
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-9 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-[#F2F2F7] dark:bg-white/[0.08] text-[13px] font-semibold text-[#0A84FF] cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Upgrade to Hide
                </button>
              )}
            </div>
          </div>

          {/* Custom Domain */}
          <div className={`${cardSurfaceCls} p-5 space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <IosIcon icon={Globe} color="teal" size="row" />
                <div>
                  <h2 className="text-[16px] font-semibold text-[#111827] dark:text-white">
                    Custom Domain
                  </h2>
                  <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5">
                    Connect your own .com, .in, or .store domain with automatic SSL.
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-semibold text-[#FF9500] shrink-0">Pro</span>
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

            <div className="space-y-3">
              {entitlements.canUseExternalDomain && myWebsites.length > 1 && (
                <select
                  aria-label="Select website for custom domain"
                  value={selectedWebsiteId}
                  onChange={(e) => {
                    setSelectedWebsiteId(e.target.value);
                    setDomainError(null);
                    setDomainNotice(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#111827] dark:text-white border border-black/[0.1] dark:border-white/[0.12] rounded-xl bg-white dark:bg-[#1C1C1F] outline-hidden"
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
                aria-label="Custom domain name"
                value={customDomain}
                disabled={!entitlements.canUseExternalDomain || domainSaving}
                onChange={(e) => {
                  setCustomDomain(e.target.value);
                  setDomainError(null);
                }}
                placeholder="yourbusiness.com"
                className="w-full px-3.5 py-2.5 text-[14px] text-[#111827] dark:text-white border border-black/[0.1] dark:border-white/[0.12] rounded-xl outline-hidden bg-white dark:bg-[#1C1C1F] disabled:opacity-60 disabled:cursor-not-allowed"
              />

              {existingDomainRow && (
                <p className="text-[12.5px] text-[#6B7280] dark:text-[#8E8E93]">
                  Current:{' '}
                  <span className="font-mono font-medium text-[#111827] dark:text-white">{existingDomainRow.domain}</span>{' '}
                  ·{' '}
                  <span className={existingDomainRow.verified ? 'text-[#34C759] font-semibold' : 'text-[#FF9500] font-semibold'}>
                    {existingDomainRow.verified ? 'Verified' : existingDomainRow.status || 'Pending verification'}
                  </span>
                </p>
              )}

              <div className="p-3.5 bg-[#F2F2F7] dark:bg-white/[0.04] rounded-xl border border-black/[0.06] dark:border-white/[0.08] text-[12.5px] space-y-1">
                <div className="text-[#6B7280] dark:text-[#8E8E93] font-medium">DNS CNAME Record</div>
                <div className="flex justify-between gap-2 text-[#111827] dark:text-[#E4E4E7] font-mono">
                  <span>@ / www</span>
                  <span className="truncate">{getConfiguredPlatformHost()}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  isDisabled={domainSaving}
                  label={
                    !entitlements.canUseExternalDomain
                      ? 'Unlock Custom Domain'
                      : domainSaving
                        ? 'Saving…'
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
                      className="h-10 px-3.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F2F2F7] dark:bg-white/[0.08] text-[13px] font-semibold text-[#111827] dark:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <Button
                      variant="destructive"
                      size="md"
                      isDisabled={domainSaving}
                      label={domainSaving ? 'Removing…' : 'Confirm Disconnect'}
                      icon={domainSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      onClick={handleDisconnectDomain}
                    />
                  </div>
                )}
              </div>

              {domainError && <p className="text-[13px] font-medium text-[#FF3B30]">{domainError}</p>}
              {domainNotice && <p className="text-[13px] font-medium text-[#0A84FF]">{domainNotice}</p>}
            </div>

            <div className="hidden sm:block pt-1">
              <HairlineAccent
                figure="router"
                surface="muted"
                caption="Edge DNS routing"
                label="Custom domain edge router"
                className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] p-3"
              />
            </div>
          </div>
        </section>
      )}

      {/* SUB-VIEW: Security */}
      {activeSection === 'security' && (
        <section id="security" className="space-y-4">
          <div className={`${cardSurfaceCls} p-5 space-y-4`}>
            <div className="flex items-start gap-3">
              <IosIcon icon={Mail} color="blue" size="row" />
              <div className="min-w-0">
                <h2 className="text-[15.5px] font-semibold text-[#111827] dark:text-white">
                  Account Credentials
                </h2>
                <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5 truncate">
                  Signed in as{' '}
                  <span className="font-mono font-medium text-[#111827] dark:text-white">
                    {activeEmail || 'your account'}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/reset-password"
                className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-[#F2F2F7] dark:bg-white/[0.08] hover:bg-black/[0.06] dark:hover:bg-white/[0.14] text-[13.5px] font-semibold text-[#111827] dark:text-white transition-colors"
              >
                <KeyRound className="w-4 h-4 text-[#0A84FF]" aria-hidden="true" />
                <span>Reset Password</span>
              </Link>
              <button
                type="button"
                onClick={() => setSignOutOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-[#F2F2F7] dark:bg-white/[0.08] hover:bg-[#FF3B30]/10 hover:border-[#FF3B30]/35 hover:text-[#FF3B30] text-[13.5px] font-semibold text-[#111827] dark:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          <TwoFactorSettingsCard />

          <div className={`${cardSurfaceCls} !border-[#FF3B30]/30 dark:!border-[#FF453A]/35 p-5 space-y-4`}>
            <div className="flex items-start gap-3">
              <IosIcon icon={Trash2} color="red" size="row" />
              <div>
                <h2 className="text-[15.5px] font-semibold text-[#111827] dark:text-white">
                  Delete Account Permanently
                </h2>
                <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5 leading-relaxed">
                  Apply to permanently remove your account, websites, products, and all stored data within {DELETION_GRACE_DAYS} days.
                </p>
                {deletionCountdown && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#FF3B30] tabular-nums">
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
              className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-full bg-[#FF3B30] hover:bg-[#E02E24] text-white text-[14.5px] font-semibold transition-colors"
            >
              <Trash2 className="w-4 h-4 text-white" aria-hidden="true" />
              <span>{deletionReq ? 'Manage Deletion Request' : 'Delete Account'}</span>
            </Link>
          </div>
        </section>
      )}

      {/* SUB-VIEW: General & Appearance */}
      {activeSection === 'preferences' && (
        <section id="preferences" className="space-y-4">
          <div className={`${cardSurfaceCls} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div className="flex items-start gap-3">
              <IosIcon icon={Palette} color="indigo" size="row" />
              <div>
                <h2 className="text-[15.5px] font-semibold text-[#111827] dark:text-white">
                  Appearance
                </h2>
                <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5">
                  Choose Light, Dark, or follow your device system theme.
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <SegmentedControl
                value={themePref}
                onChange={(val) => setAppThemePref(val as AppThemePreference)}
                label="App appearance theme"
                size="sm"
              >
                <SegmentedControlItem value="light" label="Light" />
                <SegmentedControlItem value="dark" label="Dark" />
                <SegmentedControlItem value="system" label="System" />
              </SegmentedControl>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className={`${cardSurfaceCls} !border-[#FF3B30]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
              <div className="flex items-center gap-3">
                <IosIcon icon={RotateCcw} color="red" size="row" />
                <div>
                  <h2 className="text-[15.5px] font-semibold text-[#111827] dark:text-white">
                    Reset Demo Data
                  </h2>
                  <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93] mt-0.5">
                    Restore sample products, reviews, and test leads.
                  </p>
                </div>
              </div>
              <Button
                variant="destructive"
                size="md"
                label="Reset Demo"
                icon={<RotateCcw className="w-4 h-4" />}
                onClick={handleResetDemo}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
};
