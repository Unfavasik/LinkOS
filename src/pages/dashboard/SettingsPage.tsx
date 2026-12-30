import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Crown,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  Folder,
  Gauge,
  Globe,
  HardDrive,
  Headset,
  Info,
  KeyRound,
  Laptop,
  LayoutGrid,
  LifeBuoy,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquareText,
  Monitor,
  Moon,
  Palette,
  PieChart,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  AtSign,
  X,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Switch } from '@astryxdesign/core/Switch';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAppTheme } from '../../lib/appTheme';
import {
  TIMEZONE_OPTIONS,
  clearLocalUiCache,
  formatTimeWithPreference,
  getDetectedTimeZone,
  resolveEffectiveTimeZone,
  useAppPreferences,
  type AppCurrency,
  type AppTimeFormat,
} from '../../lib/appPreferences';
import { triggerHaptic } from '../../lib/haptics';
import {
  summarizeNotificationStatus,
  useNotificationSettings,
} from '../../lib/notificationSettings';
import {
  buildAccountExportData,
  computeSecurityStatus,
  getPasswordStrength,
  parseDeviceSessionLabel,
  validatePasswordChange,
} from '../../lib/securityOverview';
import { playPublishSuccessSound } from '../../lib/successSound';
import { showUndoToast } from '../../lib/undoStore';
import { TwoFactorSettingsCard } from '../../components/auth/TwoFactorSettingsCard';
import { PasskeySettingsCard } from '../../components/auth/PasskeySettingsCard';
import { ConfirmDialog } from '../../components/ui/Modal';
import { DeleteAccountSheet } from '../../components/common/DeleteAccountSheet';
import { StorageService } from '../../lib/storage';
import { resolveAvatarUrl } from '../../lib/avatars';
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
  submitAccountDeletionRequest,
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
        className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
      />
    </>
  );

  if (to) {
    return (
      <Link to={to} onClick={() => triggerHaptic('selection')} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        triggerHaptic('selection');
        onClick?.();
      }}
      className={cls}
    >
      {content}
    </button>
  );
};

const SettingsGroup: React.FC<{ title?: string; footer?: string; children: React.ReactNode }> = ({
  title,
  footer,
  children,
}) => (
  <section className="space-y-1.5">
    {title && (
      <h2 className="px-4 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
        {title}
      </h2>
    )}
    <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
      {children}
    </div>
    {footer && (
      <p className="px-4 text-[12px] leading-[1.4] text-[#646b78] dark:text-[#8e8e93]">
        {footer}
      </p>
    )}
  </section>
);

interface SettingsToggleRowProps {
  icon: React.ReactNode;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  testId?: string;
}

const SettingsToggleRow: React.FC<SettingsToggleRowProps> = ({
  icon,
  label,
  description,
  checked,
  onChange,
  disabled = false,
  testId,
}) => (
  <div
    data-testid={testId}
    className="relative flex items-center gap-3 px-4 py-[11px] last:[&>.d21-row-sep]:hidden"
  >
    {icon}
    <div className="flex-1 min-w-0">
      <div className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] leading-snug">
        {label}
      </div>
      {description && (
        <div className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] leading-snug mt-0.5">
          {description}
        </div>
      )}
    </div>
    <div className="shrink-0 d21-ios-switch">
      <Switch
        label={label}
        isLabelHidden
        value={checked}
        isDisabled={disabled}
        onChange={(next) => {
          triggerHaptic('selection');
          onChange(next);
        }}
        size="md"
      />
    </div>
    <span
      aria-hidden="true"
      className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
    />
  </div>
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
  const { preference: themePref, resolved: resolvedTheme, setTheme: setAppThemePref } = useAppTheme();
  const { preferences: appPrefs, updatePreferences: updateAppPrefs, resetPreferences: resetAppPrefs } = useAppPreferences();
  const { settings: notifSettings } = useNotificationSettings();
  const detectedTimeZone = useMemo(() => getDetectedTimeZone(), []);
  const effectiveTimeZone = useMemo(
    () => resolveEffectiveTimeZone(appPrefs.timeZone),
    [appPrefs.timeZone],
  );
  const notifStatusSummary = useMemo(
    () => summarizeNotificationStatus(notifSettings),
    [notifSettings],
  );
  const { data: myWebsites = [] } = useSWR('my-websites', fetchMyWebsites);
  const websiteUsage = summarizePlanWebsiteUsage(myWebsites, entitlements.websiteLimit);

  const activeEmail = profile?.email || StorageService.getActiveUser()?.email || '';
  const displayName =
    profile?.business_name?.trim() || profile?.username?.trim() || activeEmail.split('@')[0] || 'My Account';
  const avatarSrc = resolveAvatarUrl(
    profile?.avatar_url,
    profile?.user_id || activeEmail || profile?.username || displayName,
  );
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
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteSheetError, setDeleteSheetError] = useState<string | null>(null);
  const [brandingSaving, setBrandingSaving] = useState(false);
  const [brandingSaved, setBrandingSaved] = useState(false);
  const [brandingError, setBrandingError] = useState<string | null>(null);

  // Security & Session state
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [authMeta, setAuthMeta] = useState<{
    emailVerified: boolean;
    lastSignInAt: string | null;
    providers: string[];
    hasSession: boolean;
  }>({
    emailVerified: Boolean(activeEmail),
    lastSignInAt: null,
    providers: ['email'],
    hasSession: false,
  });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [resetEmailSending, setResetEmailSending] = useState(false);
  const [signingOutOthers, setSigningOutOthers] = useState(false);
  const [exportingData, setExportingData] = useState(false);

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

  useEffect(() => {
    if (activeSection !== 'security') return;
    let alive = true;
    async function loadSecurityMeta() {
      if (!isSupabaseConfigured || !supabase) return;
      try {
        const [{ data: userData }, { data: factorData }] = await Promise.all([
          supabase.auth.getUser(),
          supabase.auth.mfa.listFactors(),
        ]);
        if (!alive) return;
        const user = userData.user;
        if (user) {
          const providers = Array.isArray(user.app_metadata?.providers)
            ? (user.app_metadata.providers as string[])
            : [typeof user.app_metadata?.provider === 'string' ? user.app_metadata.provider : 'email'];
          setAuthMeta({
            emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
            lastSignInAt: user.last_sign_in_at ?? null,
            providers: providers.length > 0 ? providers : ['email'],
            hasSession: true,
          });
        }
        const verifiedTotp = (factorData?.totp ?? []).filter((f) => f.status === 'verified');
        setMfaEnabled(verifiedTotp.length > 0);
      } catch {
        // Keep local fallback values when session metadata isn't reachable
      }
    }
    void loadSecurityMeta();
    return () => {
      alive = false;
    };
  }, [activeSection]);

  const deletionCountdown = deletionReq
    ? getDeletionCountdown(deletionReq.scheduled_purge_at)
    : null;

  const deviceLabel = useMemo(
    () => (typeof navigator !== 'undefined' ? parseDeviceSessionLabel(navigator.userAgent) : 'Current Browser'),
    [],
  );

  const securityStatus = useMemo(
    () =>
      computeSecurityStatus({
        emailVerified: authMeta.emailVerified,
        mfaEnabled,
        hasPasswordProvider: authMeta.providers.includes('email'),
        deletionPending: Boolean(deletionReq),
      }),
    [authMeta.emailVerified, authMeta.providers, deletionReq, mfaEnabled],
  );

  const passwordStrength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    const check = validatePasswordChange(newPassword, confirmPassword);
    if (!check.ok) {
      setPasswordError(check.error);
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setPasswordError('Password updates require an active live authentication session.');
      return;
    }
    setPasswordSaving(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        setPasswordError('Sign in again or use “Send Reset Email” to change your password.');
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      setPasswordOpen(false);
      iosToast.success('Password Updated', 'Your account password has been changed.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update password right now.';
      setPasswordError(msg);
      iosToast.error('Password Update Failed', msg);
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!activeEmail) {
      navigate('/reset-password');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      navigate('/reset-password');
      return;
    }
    setResetEmailSending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(activeEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      iosToast.success('Reset Link Sent', `Check ${activeEmail} for your password reset link.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send reset email.';
      iosToast.error('Reset Email Error', msg);
    } finally {
      setResetEmailSending(false);
    }
  };

  const handleSignOutOtherDevices = async () => {
    if (signingOutOthers) return;
    setSigningOutOthers(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          const { error } = await supabase.auth.signOut({ scope: 'others' });
          if (error) throw error;
        }
      }
      iosToast.success('Other Devices Signed Out', 'All other active sessions were closed.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not close other sessions.';
      iosToast.error('Session Error', msg);
    } finally {
      setSigningOutOthers(false);
    }
  };

  const handleExportAccountData = () => {
    if (exportingData) return;
    setExportingData(true);
    try {
      const payload = buildAccountExportData({
        email: activeEmail,
        profile,
        websites: myWebsites,
        preferences: appPrefs,
      });
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `linkos-account-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      iosToast.saved('Account Data Exported', 'Your JSON export download has started.');
    } catch {
      iosToast.error('Export Failed', 'Could not prepare your account data download.');
    } finally {
      setExportingData(false);
    }
  };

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
              icon={<IosIcon icon={KeyRound} color="yellow" size="row" />}
              label="Security"
              onClick={() => handleSelectSection('security')}
            />
            <SettingsRow
              icon={<IosIcon icon={CreditCard} color="indigo" size="row" />}
              label="Billing"
              value={entitlements.planName}
              onClick={() => handleSelectSection('billing')}
            />
            <SettingsRow
              icon={<IosIcon icon={PieChart} color="blue" size="row" />}
              label="Usage & Analytics"
              to="/dashboard/analytics"
            />
            <SettingsRow
              icon={<IosIcon icon={ShoppingBag} color="pink" size="row" />}
              label="Orders"
              to="/dashboard/orders"
            />
          </SettingsGroup>

          {/* Group 2: Projects / Websites */}
          <SettingsGroup title="Websites">
            <SettingsRow
              icon={<IosIcon icon={Globe} color="blue" size="row" />}
              label="Domains & Page URL"
              onClick={() => handleSelectSection('domains')}
            />
            <SettingsRow
              icon={<IosIcon icon={Folder} color="green" size="row" />}
              label="My Websites"
              value={myWebsites.length}
              to="/dashboard/websites"
            />
            <SettingsRow
              icon={<IosIcon icon={LayoutGrid} color="purple" size="row" />}
              label="Templates"
              to="/templates"
            />
          </SettingsGroup>

          {/* Group 3: App */}
          <SettingsGroup title="App">
            <SettingsRow
              icon={<IosIcon icon={Settings} color="gray" size="row" />}
              label="General"
              onClick={() => handleSelectSection('preferences')}
            />
            <SettingsRow
              icon={<IosIcon icon={Palette} color="teal" size="row" />}
              label="Appearance"
              value={themeLabel}
              onClick={() => handleSelectSection('preferences')}
            />
            <SettingsRow
              icon={<IosIcon icon={Bell} color="red" size="row" />}
              label="Notifications"
              value={notifStatusSummary}
              to="/dashboard/notifications?tab=settings"
            />
          </SettingsGroup>

          {/* Group 4: Support & Help */}
          <SettingsGroup title="Support">
            <SettingsRow
              icon={<IosIcon icon={Headset} color="green" size="row" />}
              label="Contact Support"
              to="/help/contact"
            />
            <SettingsRow
              icon={<IosIcon icon={BookOpen} color="teal" size="row" />}
              label="Help Center"
              to="/help"
            />
            <SettingsRow
              icon={<IosIcon icon={LifeBuoy} color="indigo" size="row" />}
              label="Support Tickets"
              to="/help/tickets"
            />
            <SettingsRow
              icon={<IosIcon icon={MessageSquareText} color="orange" size="row" />}
              label="Feedback"
              to="/help/feedback"
            />
            <SettingsRow
              icon={<IosIcon icon={Scale} color="gray" size="row" />}
              label="Legal & Policies"
              to="/legal"
            />
          </SettingsGroup>

          {/* Group 5: Sign Out */}
          <SettingsGroup>
            <SettingsRow
              icon={<IosIcon icon={LogOut} color="red" size="row" />}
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
                className="d21-btn-primary w-full inline-flex items-center justify-center gap-1.5 h-11 rounded-full text-white text-[14.5px] font-semibold"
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
                className="d21-btn-primary w-full inline-flex items-center justify-center gap-1.5 h-11 rounded-full text-white text-[14.5px] font-semibold cursor-pointer"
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
        <section id="security" className="space-y-5">
          {/* Security Health Posture Card */}
          <div className={`${cardSurfaceCls} p-4 sm:p-5 space-y-3.5`}>
            <div className="flex items-start gap-3">
              <IosIcon
                icon={securityStatus.tier === 'strong' ? ShieldCheck : ShieldAlert}
                color={
                  securityStatus.tier === 'strong'
                    ? 'green'
                    : securityStatus.tier === 'good'
                      ? 'blue'
                      : 'orange'
                }
                size="row"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="d21-display text-[15.5px] font-semibold tracking-[-0.018em] text-[#17181c] dark:text-white truncate">
                    {securityStatus.headline}
                  </h2>
                  <span
                    className={`text-[12.5px] font-semibold tabular-nums shrink-0 ${
                      securityStatus.tier === 'strong'
                        ? 'text-[#248A3D] dark:text-[#30D158]'
                        : securityStatus.tier === 'good'
                          ? 'text-[#007AFF] dark:text-[#0A84FF]'
                          : 'text-[#C93400] dark:text-[#FF9F0A]'
                    }`}
                  >
                    {securityStatus.score}%
                  </span>
                </div>
                <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.4]">
                  {securityStatus.subtitle}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#e5e8ed] dark:bg-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  securityStatus.tier === 'strong'
                    ? 'bg-[#34C759] dark:bg-[#30D158]'
                    : securityStatus.tier === 'good'
                      ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                      : 'bg-[#FF9500]'
                }`}
                style={{ width: `${securityStatus.score}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {securityStatus.checks.map((item) => (
                <span
                  key={item.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium ${
                    item.passed
                      ? 'bg-[#34C759]/12 text-[#248A3D] dark:text-[#30D158]'
                      : 'bg-[#e5e8ed]/75 dark:bg-white/[0.07] text-[#646b78] dark:text-[#8e8e93]'
                  }`}
                >
                  {item.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Group 1: Sign-In & Credentials */}
          <SettingsGroup title="Sign-In & Credentials">
            <div className="relative flex items-center gap-3 px-4 py-[13px]">
              <IosIcon icon={Mail} color="blue" size="row" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
                    Account Email
                  </span>
                  {authMeta.emailVerified && (
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]">
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] font-mono text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5">
                  {activeEmail || 'Not set'}
                </p>
              </div>
              {activeEmail && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(activeEmail);
                    setCopiedEmail(true);
                    iosToast.copied('Email Copied', activeEmail);
                    window.setTimeout(() => setCopiedEmail(false), 1600);
                  }}
                  aria-label="Copy account email"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#646b78] dark:text-[#8e8e93] hover:bg-[#f2f4f7] dark:hover:bg-white/[0.08] hover:text-[#17181c] dark:hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  {copiedEmail ? (
                    <Check className="w-4 h-4 text-[#34C759]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              )}
              <span
                aria-hidden="true"
                className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={passwordOpen}
                data-testid="security-password-toggle"
                onClick={() => {
                  setPasswordOpen((prev) => !prev);
                  setPasswordError(null);
                }}
                className="group relative flex items-center gap-3 w-full px-4 py-[13px] text-left transition-colors duration-150 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] active:bg-[#eff1f5] dark:active:bg-white/[0.07] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b8cf2]/50"
              >
                <IosIcon icon={KeyRound} color="yellow" size="row" />
                <span className="flex-1 min-w-0 truncate text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
                  Password
                </span>
                <span className="text-[13.5px] font-normal text-[#646b78] dark:text-[#8e8e93] shrink-0">
                  {passwordOpen ? 'Close' : 'Change'}
                </span>
                <ChevronRight
                  className={`w-[16px] h-[16px] text-[#9aa1ad] dark:text-[#52525b] transition-transform shrink-0 ${
                    passwordOpen ? 'rotate-90' : 'group-hover:translate-x-0.5'
                  }`}
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </button>

              {passwordOpen && (
                <form
                  onSubmit={handleUpdatePassword}
                  className="px-4 pb-4 pt-1 space-y-3 border-t border-[#e5e8ed] dark:border-white/[0.07] bg-[#f8f9fb]/70 dark:bg-white/[0.02]"
                >
                  <div className="space-y-1.5 pt-2">
                    <label
                      htmlFor="sec-new-password"
                      className="block text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93]"
                    >
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        id="sec-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setPasswordError(null);
                        }}
                        placeholder="At least 8 chars with letters & numbers"
                        className="w-full h-10 pl-3 pr-10 rounded-xl border border-[#d8dde6] dark:border-white/[0.12] bg-white dark:bg-[#1c1c1f] text-[14px] text-[#17181c] dark:text-white outline-none focus:border-[#007AFF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#646b78] dark:text-[#8e8e93] p-1 cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {newPassword.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <div className="grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={`h-1 rounded-full transition-colors ${
                                passwordStrength.score >= step
                                  ? passwordStrength.score >= 3
                                    ? 'bg-[#34C759]'
                                    : passwordStrength.score === 2
                                      ? 'bg-[#FF9500]'
                                      : 'bg-[#FF3B30]'
                                  : 'bg-[#e5e8ed] dark:bg-white/[0.1]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-[11.5px] text-[#646b78] dark:text-[#8e8e93]">
                          Strength: <span className="font-medium text-[#17181c] dark:text-white">{passwordStrength.label}</span>
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="sec-confirm-password"
                      className="block text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93]"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="sec-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setPasswordError(null);
                      }}
                      placeholder="Repeat new password"
                      className="w-full h-10 px-3 rounded-xl border border-[#d8dde6] dark:border-white/[0.12] bg-white dark:bg-[#1c1c1f] text-[14px] text-[#17181c] dark:text-white outline-none focus:border-[#007AFF]"
                    />
                  </div>

                  {passwordError && (
                    <p className="text-[12.5px] font-medium text-[#FF3B30]">{passwordError}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      label={passwordSaving ? 'Updating…' : 'Update Password'}
                      isDisabled={passwordSaving}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      label={resetEmailSending ? 'Sending…' : 'Email Reset Link'}
                      isDisabled={resetEmailSending}
                      onClick={handleSendResetEmail}
                    />
                  </div>
                </form>
              )}

              <span
                aria-hidden="true"
                className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </div>

            <div className="relative flex items-center gap-3 px-4 py-[13px]">
              <IosIcon icon={Fingerprint} color="teal" size="row" />
              <span className="flex-1 min-w-0 truncate text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
                Sign-In Methods
              </span>
              <span className="text-[13.5px] font-normal text-[#646b78] dark:text-[#8e8e93] capitalize truncate max-w-[170px]">
                {authMeta.providers
                  .map((p) => (p === 'email' ? 'Email & Password' : p))
                  .join(', ')}
              </span>
            </div>
          </SettingsGroup>

          {/* Group 2: Two-Factor Authentication */}
          <section className="space-y-1.5">
            <h2 className="px-4 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
              Two-Factor Authentication
            </h2>
            <TwoFactorSettingsCard onStatusChange={setMfaEnabled} />
            <PasskeySettingsCard />
          </section>

          {/* Group 3: Sessions & Device Activity */}
          <SettingsGroup
            title="Sessions & Activity"
            footer="Sign out other devices if you recently used Linkos on a shared computer or phone."
          >
            <div className="relative flex items-center gap-3 px-4 py-[13px]">
              <IosIcon icon={Laptop} color="indigo" size="row" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] truncate">
                    {deviceLabel}
                  </span>
                  <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] shrink-0">
                    Active
                  </span>
                </div>
                <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 tabular-nums">
                  {authMeta.lastSignInAt
                    ? `Last sign-in at ${formatTimeWithPreference(new Date(authMeta.lastSignInAt), appPrefs.timeFormat)}`
                    : 'Current browser session'}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </div>

            <SettingsRow
              icon={<IosIcon icon={LogOut} color="orange" size="row" />}
              label={signingOutOthers ? 'Closing Other Sessions…' : 'Sign Out Other Devices'}
              value={signingOutOthers ? 'Working' : undefined}
              onClick={handleSignOutOtherDevices}
            />
            <SettingsRow
              icon={<IosIcon icon={LogOut} color="red" size="row" />}
              label="Sign Out This Device"
              danger
              onClick={() => setSignOutOpen(true)}
            />
          </SettingsGroup>

          {/* Group 4: Privacy & Account Data */}
          <SettingsGroup title="Privacy & Data">
            <SettingsRow
              icon={<IosIcon icon={Download} color="green" size="row" />}
              label="Download My Data"
              value={exportingData ? 'Preparing…' : 'JSON'}
              onClick={handleExportAccountData}
            />
            <SettingsRow
              icon={<IosIcon icon={Shield} color="gray" size="row" />}
              label="Privacy Policy"
              to="/legal?policy=privacy"
            />
          </SettingsGroup>

          {/* Group 5: Danger Zone */}
          <section className="space-y-1.5">
            <h2 className="px-4 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
              Danger Zone
            </h2>
            <div className={`${cardSurfaceCls} !ring-1 !ring-[#FF3B30]/25 dark:!ring-[#FF453A]/30 p-4 sm:p-5 space-y-4`}>
              <div className="flex items-start gap-3">
                <IosIcon icon={Trash2} color="red" size="row" />
                <div>
                  <h3 className="text-[15.5px] font-semibold text-[#17181c] dark:text-white">
                    Delete Account Permanently
                  </h3>
                  <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-relaxed">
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
              {deletionReq ? (
                <Link
                  to="/dashboard/delete-account"
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-full bg-[#d9363e] hover:bg-[#c52d35] dark:bg-[#d9464b] dark:hover:bg-[#c43a3f] text-white text-[14.5px] font-semibold transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-white" aria-hidden="true" />
                  <span>Manage Deletion Request</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteSheetError(null);
                    setDeleteSheetOpen(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-full bg-[#d9363e] hover:bg-[#c52d35] dark:bg-[#d9464b] dark:hover:bg-[#c43a3f] text-white text-[14.5px] font-semibold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-white" aria-hidden="true" />
                  <span>Delete account</span>
                </button>
              )}
            </div>
          </section>

          <DeleteAccountSheet
            open={deleteSheetOpen}
            onClose={() => {
              if (!deletingAccount) setDeleteSheetOpen(false);
            }}
            confirmValue={activeEmail || 'DELETE'}
            submitting={deletingAccount}
            error={deleteSheetError}
            onConfirm={async () => {
              setDeleteSheetError(null);
              setDeletingAccount(true);
              try {
                const req = await submitAccountDeletionRequest({
                  reason: 'Requested from account settings',
                });
                setDeletionReq(req);
                setDeleteSheetOpen(false);
                iosToast.success(
                  `Deletion scheduled. Data will be removed within ${DELETION_GRACE_DAYS} days.`,
                );
              } catch (err) {
                setDeleteSheetError(
                  err instanceof Error ? err.message : 'Unable to submit deletion request.',
                );
              } finally {
                setDeletingAccount(false);
              }
            }}
          />
        </section>
      )}

      {/* SUB-VIEW: General & Appearance */}
      {activeSection === 'preferences' && (
        <section id="preferences" className="space-y-5">
          {/* Appearance Card */}
          <SettingsGroup title="Appearance">
            <div className="flex items-start gap-3 px-5 pt-4 pb-3.5">
              <IosIcon icon={Palette} color="teal" size="row" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="d21-display text-[15.5px] font-semibold tracking-[-0.018em] text-[#17181c] dark:text-white">
                    Theme
                  </h3>
                  <span className="text-[12.5px] font-medium text-[#646b78] dark:text-[#8e8e93] tabular-nums">
                    {themeLabel}
                  </span>
                </div>
                <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.4]">
                  Choose Light, Dark, or match your device automatically.
                </p>
              </div>
            </div>

            {/* Interactive Apple iOS-style theme preview cards */}
            <div
              role="group"
              aria-label="App appearance theme"
              className="grid grid-cols-3 gap-2.5 sm:gap-3 px-4 sm:px-5 pb-4"
            >
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map(({ id, label, icon: OptionIcon }) => {
                const isSelected = themePref === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    data-testid={`appearance-option-${id}`}
                    onClick={(e) => setAppThemePref(id, e)}
                    className="group relative flex flex-col items-center gap-2.5 rounded-[14px] p-1 text-center cursor-pointer active:scale-[0.97] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/60"
                  >
                    {/* Mini device screen preview */}
                    <span
                      className={`relative block w-full aspect-[4/3] rounded-[12px] overflow-hidden border transition-all duration-200 ${
                        isSelected
                          ? 'border-[#007AFF]/60 ring-2 ring-[#007AFF] ring-offset-2 ring-offset-white dark:ring-offset-[#141416]'
                          : 'border-[#e5e8ed] dark:border-white/[0.1] group-hover:border-[#cbd1dc] dark:group-hover:border-white/[0.2]'
                      }`}
                      aria-hidden="true"
                    >
                      {id === 'light' && (
                        <span className="linkos-keep-light absolute inset-0 bg-[#f2f4f7] p-2 flex flex-col gap-1.5">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-[#ff5f57]" />
                            <span className="w-2 h-2 rounded-full bg-[#febc2e]" />
                            <span className="w-2 h-2 rounded-full bg-[#28c840]" />
                          </span>
                          <span className="linkos-keep-light flex-1 rounded-[7px] bg-white shadow-[0_1px_2px_rgba(16,21,36,0.06)] p-1.5 flex flex-col justify-between">
                            <span className="space-y-1">
                              <span className="block h-1.5 w-3/4 rounded-full bg-[#17181c]/75" />
                              <span className="block h-1 w-1/2 rounded-full bg-[#8e95a2]/60" />
                            </span>
                            <span className="block h-2 w-2/5 rounded-full bg-[#007AFF]" />
                          </span>
                        </span>
                      )}
                      {id === 'dark' && (
                        <span className="absolute inset-0 bg-[#070709] p-2 flex flex-col gap-1.5">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-[#ff5f57]/90" />
                            <span className="w-2 h-2 rounded-full bg-[#febc2e]/90" />
                            <span className="w-2 h-2 rounded-full bg-[#28c840]/90" />
                          </span>
                          <span className="flex-1 rounded-[7px] bg-[#1c1c1f] ring-1 ring-white/[0.08] p-1.5 flex flex-col justify-between">
                            <span className="space-y-1">
                              <span className="block h-1.5 w-3/4 rounded-full bg-white/80" />
                              <span className="block h-1 w-1/2 rounded-full bg-white/30" />
                            </span>
                            <span className="block h-2 w-2/5 rounded-full bg-[#0A84FF]" />
                          </span>
                        </span>
                      )}
                      {id === 'system' && (
                        <span className="absolute inset-0 flex">
                          <span className="linkos-keep-light relative w-1/2 h-full bg-[#f2f4f7] p-2 pr-0 flex flex-col gap-1.5 overflow-hidden">
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-[#ff5f57]" />
                              <span className="w-2 h-2 rounded-full bg-[#febc2e]" />
                            </span>
                            <span className="linkos-keep-light flex-1 rounded-l-[7px] bg-white shadow-[0_1px_2px_rgba(16,21,36,0.06)] p-1.5 pr-0 flex flex-col justify-between">
                              <span className="space-y-1">
                                <span className="block h-1.5 w-full rounded-l-full bg-[#17181c]/75" />
                                <span className="block h-1 w-4/5 rounded-l-full bg-[#8e95a2]/60" />
                              </span>
                              <span className="block h-2 w-4/5 rounded-l-full bg-[#007AFF]" />
                            </span>
                          </span>
                          <span className="relative w-1/2 h-full bg-[#070709] p-2 pl-0 flex flex-col gap-1.5 overflow-hidden">
                            <span className="flex items-center justify-end gap-1">
                              <span className="w-2 h-2 rounded-full bg-[#28c840]/90" />
                            </span>
                            <span className="flex-1 rounded-r-[7px] bg-[#1c1c1f] ring-1 ring-white/[0.08] p-1.5 pl-0 flex flex-col justify-between">
                              <span className="space-y-1">
                                <span className="block h-1.5 w-4/5 rounded-r-full bg-white/80" />
                                <span className="block h-1 w-1/2 rounded-r-full bg-white/30" />
                              </span>
                              <span className="block h-2 w-1/2 rounded-r-full bg-[#0A84FF]" />
                            </span>
                          </span>
                          <span className="absolute inset-y-0 left-1/2 -translate-x-px w-px bg-black/10 dark:bg-white/15" />
                        </span>
                      )}

                      {isSelected && (
                        <motion.span
                          layoutId="appearance-active-ring"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="pointer-events-none absolute inset-0 rounded-[11px]"
                        />
                      )}
                    </span>

                    {/* Label + animated iOS radio check */}
                    <span className="flex flex-col items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[13.5px] font-medium tracking-[-0.01em] transition-colors ${
                          isSelected
                            ? 'text-[#17181c] dark:text-white'
                            : 'text-[#646b78] dark:text-[#8e8e93] group-hover:text-[#17181c] dark:group-hover:text-white'
                        }`}
                      >
                        <OptionIcon className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                        {label}
                      </span>
                      <span
                        className={`w-[18px] h-[18px] rounded-full flex items-center justify-center transition-colors duration-200 ${
                          isSelected
                            ? 'bg-[#007AFF] text-white shadow-[0_2px_6px_-1px_rgba(0,122,255,0.5)]'
                            : 'border-[1.5px] border-[#cfd4dd] dark:border-white/[0.22]'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="appearance-check-dot"
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                            className="flex items-center justify-center"
                          >
                            <Check className="w-[11px] h-[11px]" strokeWidth={3} />
                          </motion.span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subtle status footer */}
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-[#e5e8ed] dark:border-white/[0.07] bg-[#f8f9fb]/70 dark:bg-white/[0.02]">
              <span className="inline-flex items-center gap-2 text-[12.5px] text-[#646b78] dark:text-[#8e8e93]">
                {resolvedTheme === 'dark' ? (
                  <Moon className="w-3.5 h-3.5 text-[#0A84FF]" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#FF9500]" strokeWidth={2} aria-hidden="true" />
                )}
                <span>
                  {themePref === 'system'
                    ? `Following device theme · Currently ${resolvedTheme === 'dark' ? 'Dark' : 'Light'}`
                    : `Always using ${resolvedTheme === 'dark' ? 'Dark' : 'Light'} mode`}
                </span>
              </span>
            </div>
          </SettingsGroup>

          {/* Display & Motion */}
          <SettingsGroup
            title="Display & Motion"
            footer="Theme ink animation plays a radial sweep when switching between Light and Dark."
          >
            <SettingsToggleRow
              icon={<IosIcon icon={Sparkles} color="blue" size="row" />}
              label="Theme Ink Animation"
              description="Animate light/dark mode transitions"
              checked={appPrefs.themeAnimation}
              testId="pref-theme-animation"
              onChange={(checked) =>
                updateAppPrefs(
                  checked
                    ? { themeAnimation: true, reduceMotion: false }
                    : { themeAnimation: false },
                )
              }
            />
            <SettingsToggleRow
              icon={<IosIcon icon={Gauge} color="indigo" size="row" />}
              label="Reduce Motion"
              description="Minimize screen transitions and animations"
              checked={appPrefs.reduceMotion}
              testId="pref-reduce-motion"
              onChange={(checked) =>
                updateAppPrefs(
                  checked
                    ? { reduceMotion: true, themeAnimation: false }
                    : { reduceMotion: false },
                )
              }
            />
            <SettingsToggleRow
              icon={<IosIcon icon={Volume2} color="pink" size="row" />}
              label="Sounds & Animations"
              description="Play celebration chime and animations (turning off disables all sounds & animations)"
              checked={appPrefs.soundEffects}
              testId="pref-sound-effects"
              onChange={(checked) => {
                updateAppPrefs(
                  checked
                    ? { soundEffects: true, reduceMotion: false, themeAnimation: true }
                    : { soundEffects: false, reduceMotion: true, themeAnimation: false },
                );
                if (checked) playPublishSuccessSound({ force: true });
              }}
            />
          </SettingsGroup>

          {/* Gestures & Alerts */}
          <SettingsGroup title="Gestures & Alerts">
            <SettingsToggleRow
              icon={<IosIcon icon={RefreshCw} color="teal" size="row" />}
              label="Pull to Refresh"
              description="Swipe down anywhere to reload latest data"
              checked={appPrefs.pullToRefresh}
              testId="pref-pull-to-refresh"
              onChange={(checked) => updateAppPrefs({ pullToRefresh: checked })}
            />
            <SettingsToggleRow
              icon={<IosIcon icon={Smartphone} color="purple" size="row" />}
              label="Haptic Feedback"
              description="Subtle vibration on supported mobile devices"
              checked={appPrefs.haptics}
              testId="pref-haptics"
              onChange={(checked) => {
                updateAppPrefs({ haptics: checked });
                if (checked) {
                  triggerHaptic('success', { force: true });
                }
              }}
            />
            <SettingsToggleRow
              icon={<IosIcon icon={Bell} color="blue" size="row" />}
              label="Status Banners"
              description="Show confirmation toasts after actions"
              checked={appPrefs.toastAlerts}
              testId="pref-toast-alerts"
              onChange={(checked) => {
                updateAppPrefs({ toastAlerts: checked });
                if (checked) {
                  iosToast.info('Status Banners Enabled', 'Action confirmations are now visible.');
                }
              }}
            />
          </SettingsGroup>

          {/* Region & Format */}
          <SettingsGroup title="Region & Format">
            <div className="relative flex items-center justify-between gap-2.5 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <IosIcon icon={Coins} color="green" size="row" />
                <div className="min-w-0">
                  <div className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] truncate">
                    Default Currency
                  </div>
                  <div className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] truncate">
                    Items & pricing
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                <SegmentedControl
                  value={appPrefs.defaultCurrency}
                  onChange={(val) => {
                    triggerHaptic('selection');
                    updateAppPrefs({ defaultCurrency: val as AppCurrency });
                  }}
                  label="Default currency"
                  size="sm"
                >
                  <SegmentedControlItem value="INR" label="₹" />
                  <SegmentedControlItem value="USD" label="$" />
                  <SegmentedControlItem value="EUR" label="€" />
                  <SegmentedControlItem value="GBP" label="£" />
                </SegmentedControl>
              </div>
              <span
                aria-hidden="true"
                className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <IosIcon icon={Clock} color="orange" size="row" />
                <div className="min-w-0">
                  <div className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
                    Time Format
                  </div>
                  <div
                    data-testid="pref-time-preview"
                    className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] tabular-nums"
                  >
                    Preview: {formatTimeWithPreference(new Date(), appPrefs.timeFormat, appPrefs.timeZone)} · {effectiveTimeZone}
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                <SegmentedControl
                  value={appPrefs.timeFormat}
                  onChange={(val) => {
                    triggerHaptic('selection');
                    updateAppPrefs({ timeFormat: val as AppTimeFormat });
                  }}
                  label="Time format"
                  size="sm"
                >
                  <SegmentedControlItem value="12h" label="12h" />
                  <SegmentedControlItem value="24h" label="24h" />
                </SegmentedControl>
              </div>
              <span
                aria-hidden="true"
                className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </div>

            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <IosIcon icon={Globe} color="teal" size="row" />
                <div className="min-w-0">
                  <label
                    htmlFor="pref-timezone-select"
                    className="block text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]"
                  >
                    Time Zone
                  </label>
                  <div className="text-[12px] text-[#646b78] dark:text-[#8e8e93] truncate">
                    {appPrefs.timeZone === 'auto' ? `Device · ${detectedTimeZone}` : appPrefs.timeZone}
                  </div>
                </div>
              </div>
              <div className="pl-[52px] sm:pl-0 shrink-0">
                <select
                  id="pref-timezone-select"
                  data-testid="pref-timezone-select"
                  aria-label="Time Zone"
                  value={appPrefs.timeZone}
                  onChange={(e) => {
                    triggerHaptic('selection');
                    updateAppPrefs({ timeZone: e.target.value });
                  }}
                  className="w-full sm:w-[235px] h-9 px-3 rounded-xl border border-[#e5e8ed] dark:border-white/[0.12] bg-[#f7f8fa] dark:bg-[#1c1c1f] text-[13px] font-medium text-[#17181c] dark:text-white outline-hidden focus:border-[#007AFF] cursor-pointer truncate"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.value === 'auto' ? `Auto (${detectedTimeZone})` : tz.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </SettingsGroup>

          {/* Storage, Defaults & About */}
          <SettingsGroup title="System & Storage">
            <SettingsRow
              icon={<IosIcon icon={HardDrive} color="gray" size="row" />}
              label="Clear Local Cache"
              value="Safe"
              onClick={() => {
                const count = clearLocalUiCache();
                iosToast.saved(
                  'Cache Cleared',
                  count > 0
                    ? `Removed ${count} temporary navigation cache ${count === 1 ? 'entry' : 'entries'}.`
                    : 'Temporary UI cache is already clean.',
                );
              }}
            />
            <SettingsRow
              icon={<IosIcon icon={RotateCcw} color="orange" size="row" />}
              label="Reset General Settings"
              onClick={() => {
                const prevSnapshot = { prefs: { ...appPrefs }, theme: themePref };
                resetAppPrefs();
                setAppThemePref('system');
                showUndoToast({
                  title: 'General Settings Reset',
                  description: 'Restored System theme and default General preferences.',
                  snapshot: prevSnapshot,
                  onRestore: (snap) => {
                    updateAppPrefs(snap.prefs);
                    setAppThemePref(snap.theme);
                  },
                });
              }}
            />
            <SettingsRow
              icon={<IosIcon icon={Info} color="blue" size="row" />}
              label="About Linkos"
              value="v2.4"
              to="/about"
            />
          </SettingsGroup>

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
