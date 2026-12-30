import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  ArrowLeft,
  AtSign,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  Crown,
  Eye,
  ExternalLink,
  Globe2,
  LayoutGrid,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Store,
  Unlock,
  Users as UsersIcon,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { getCachedAdmin } from '../../lib/adminAuth';
import { can } from '../../lib/adminPermissions';
import { getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import {
  computeAccountHeroStatus,
  computeBusinessModerationSummary,
  countSuspendedWebsites,
  getAdminPlanVisualTheme,
  normalizeAdminPlanId,
} from '../../lib/suspension';
import {
  extractSignupOnboardingFromRow,
  type ResolvedSignupOnboarding,
} from '../../lib/signupOnboarding';
import { AdminSuspendDrawer, type SuspendDrawerBusiness } from '../../components/admin/AdminSuspendDrawer';
import {
  PageHeader,
  Badge,
  SearchInput,
  EmptyState,
  LoadingRows,
  ErrorState,
  PANEL,
  TH,
  TD,
  fmtDate,
  initials,
} from './AdminShared';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

/* ---------- shared fetchers ---------- */

export interface ProfileRow {
  id: string;
  user_id: string;
  business_name: string | null;
  username: string | null;
  email: string | null;
  category: string | null;
  city: string | null;
  plan: string | null;
  verified: boolean | null;
  is_published: boolean | null;
  is_suspended: boolean | null;
  created_at: string;
  updated_at: string | null;
  logo_url: string | null;
  avatar_url: string | null;
}

interface UserAccountRow {
  user_id: string;
  profile_id: string | null;
  business_name: string | null;
  email: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  role: string | null;
  plan: string | null;
  city: string | null;
  is_published: boolean;
  is_suspended: boolean;
  created_at: string;
  updated_at?: string | null;
}

interface WebsiteRow {
  id: string;
  owner_id: string;
  template_id: string;
  name: string;
  slug: string;
  status: 'draft' | 'live';
  is_suspended: boolean;
  content: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

interface UserDetailData {
  account: UserAccountRow;
  profile: {
    id: string;
    business_name: string | null;
    username: string | null;
    phone: string | null;
    email: string | null;
    city: string | null;
    category: string | null;
    theme_mode: 'light' | 'dark' | null;
    plan: string | null;
    is_published: boolean | null;
    is_suspended: boolean | null;
    updated_at: string | null;
  } | null;
  websites: Array<
    Pick<WebsiteRow, 'id' | 'owner_id' | 'name' | 'slug' | 'status' | 'is_suspended' | 'template_id' | 'created_at' | 'updated_at'> & {
      views: number;
    }
  >;
  websiteCount: number;
  liveWebsiteCount: number;
  draftWebsiteCount: number;
  totalViews: number;
  lastActivityAt: string | null;
  onboarding: ResolvedSignupOnboarding;
}

const PROFILE_COLS =
  'id, user_id, business_name, username, email, category, city, plan, verified, is_published, is_suspended, created_at, updated_at, logo_url, avatar_url';

async function fetchProfiles(): Promise<ProfileRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLS)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []) as ProfileRow[];
}

async function fetchUserAccounts(): Promise<UserAccountRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const [{ data: accounts, error: accountError }, { data: profiles, error: profileError }] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('user_id, email, username, display_name, avatar_url, phone, role, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('profiles')
      .select('id, user_id, business_name, username, plan, city, avatar_url, is_published, is_suspended, updated_at')
      .order('updated_at', { ascending: false })
      .limit(500),
  ]);
  if (accountError) throw accountError;
  if (profileError) throw profileError;

  const profileByUser = new Map<
    string,
    {
      id: string;
      business_name: string | null;
      username: string | null;
      plan: string | null;
      city: string | null;
      avatar_url: string | null;
      is_published: boolean;
      is_suspended: boolean;
    }
  >();

  for (const p of profiles ?? []) {
    const uid = String(p.user_id);
    if (profileByUser.has(uid)) continue;
    profileByUser.set(uid, {
      id: String(p.id),
      business_name: p.business_name ?? null,
      username: p.username ?? null,
      plan: p.plan ?? null,
      city: p.city ?? null,
      avatar_url: p.avatar_url ?? null,
      is_published: Boolean(p.is_published),
      is_suspended: Boolean(p.is_suspended),
    });
  }

  return (accounts ?? []).map((account) => {
    const prof = profileByUser.get(String(account.user_id));
    return {
      user_id: String(account.user_id),
      profile_id: prof?.id ?? null,
      business_name: prof?.business_name ?? null,
      email: account.email ?? null,
      username: account.username || prof?.username || null,
      display_name: account.display_name ?? null,
      avatar_url: account.avatar_url || prof?.avatar_url || null,
      phone: account.phone ?? null,
      role: account.role ?? null,
      plan: prof?.plan ?? 'free',
      city: prof?.city ?? null,
      is_published: prof?.is_published ?? false,
      is_suspended: prof?.is_suspended ?? false,
      created_at: String(account.created_at),
      updated_at: account.updated_at ?? null,
    };
  });
}

async function fetchUserDetail(userId: string): Promise<UserDetailData> {
  if (!isSupabaseConfigured || !supabase) throw new Error('Service is temporarily unavailable.');
  const client = supabase;

  const fetchAccountRow = async () => {
    const fullSelect =
      'user_id, email, username, display_name, avatar_url, phone, role, signup_persona, signup_interests, referral_source, onboarding_completed_at, social_links, created_at, updated_at';
    const primary = await client
      .from('user_profiles')
      .select(fullSelect)
      .eq('user_id', userId)
      .maybeSingle();
    if (
      primary.error &&
      /signup_persona|signup_interests|referral_source|onboarding_completed_at|column/i.test(
        primary.error.message || '',
      )
    ) {
      return client
        .from('user_profiles')
        .select('user_id, email, username, display_name, avatar_url, phone, role, social_links, created_at, updated_at')
        .eq('user_id', userId)
        .maybeSingle();
    }
    return primary;
  };

  const [{ data: account, error: accountError }, { data: profile, error: profileError }, { data: websites, error: websitesError }] = await Promise.all([
    fetchAccountRow(),
    supabase.from('profiles').select('id, business_name, username, phone, email, city, category, theme_mode, plan, is_published, is_suspended, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('websites').select('id, owner_id, name, slug, status, is_suspended, template_id, created_at, updated_at').eq('owner_id', userId).order('updated_at', { ascending: false }).limit(100),
  ]);
  if (accountError) throw accountError;
  if (profileError) throw profileError;
  if (websitesError) throw websitesError;
  if (!account) throw new Error('User account was not found.');
  const websiteIds = (websites ?? []).map((site) => String(site.id));
  const analyticsIds = Array.from(
    new Set([...websiteIds, ...(profile?.id ? [String(profile.id)] : [])]),
  );
  const { data: viewStatsData, error: eventsError } = analyticsIds.length
    ? await supabase.rpc('get_website_view_counts', { p_profile_ids: analyticsIds })
    : { data: { counts: {}, latest_event_at: null }, error: null };
  if (eventsError) throw eventsError;
  const viewCountsMap =
    ((viewStatsData as { counts?: Record<string, number> } | null)?.counts ?? {});
  const detailWebsites = (websites ?? []).map((site) => ({
    ...site,
    views: Number(viewCountsMap[String(site.id)] ?? 0),
  }));
  const latestEventAt =
    (viewStatsData as { latest_event_at?: string | null } | null)?.latest_event_at ?? null;
  const latestEvent = latestEventAt ? { created_at: latestEventAt } : undefined;
  const onboarding = extractSignupOnboardingFromRow(
    account as {
      signup_persona?: string | null;
      signup_interests?: string[] | null;
      referral_source?: string | null;
      onboarding_completed_at?: string | null;
      social_links?: Record<string, unknown> | null;
    },
  );
  return {
    account: {
      ...(account as Omit<UserAccountRow, 'profile_id' | 'business_name' | 'plan' | 'city' | 'is_published' | 'is_suspended'>),
      profile_id: profile?.id ? String(profile.id) : null,
      business_name: profile?.business_name ?? null,
      plan: profile?.plan ?? 'free',
      city: profile?.city ?? null,
      is_published: Boolean(profile?.is_published),
      is_suspended: Boolean(profile?.is_suspended),
    },
    profile: (profile ?? null) as UserDetailData['profile'],
    websites: detailWebsites,
    websiteCount: detailWebsites.length,
    liveWebsiteCount: detailWebsites.filter((site) => site.status === 'live').length,
    draftWebsiteCount: detailWebsites.filter((site) => site.status === 'draft').length,
    totalViews: Object.values(viewCountsMap).reduce((sum, n) => sum + Number(n || 0), 0),
    lastActivityAt: latestEvent?.created_at ?? null,
    onboarding,
  };
}

async function fetchWebsites(): Promise<WebsiteRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('websites')
    .select('id, owner_id, template_id, name, slug, status, is_suspended, content, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as WebsiteRow[];
}

/* ---------- Users ---------- */

interface AdminRow {
  id: string;
  email: string | null;
  role: string | null;
  is_active: boolean | null;
  created_at: string;
}

async function fetchAdmins(): Promise<AdminRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.from('admins').select('id, email, role, is_active, created_at');
  if (error) throw error;
  return (data ?? []) as AdminRow[];
}

const UserMetric: React.FC<{
  icon: React.ElementType;
  label: string;
  value: string;
  color: IosIconColor;
  tone?: 'default' | 'danger';
  onClick?: () => void;
}> = ({ icon, label, value, color, tone = 'default', onClick }) => {
  const isDanger = tone === 'danger';
  const surfaceCls = isDanger
    ? 'rounded-2xl bg-[#FFF5F5] border border-[#FF3B30]/40 shadow-[0_2px_10px_rgba(255,59,48,0.10)]'
    : PANEL;
  const labelCls = isDanger ? 'text-[#B91C1C]' : 'text-[#6B7280]';
  const valueCls = isDanger ? 'text-[#D92D20]' : 'text-[#111827]';

  const inner = (
    <>
      <IosIcon icon={icon} color={color} size="row" />
      <div className="min-w-0">
        <p className={`text-[11px] font-semibold uppercase tracking-[0.04em] truncate ${labelCls}`}>{label}</p>
        <p className={`mt-0.5 text-[18px] sm:text-[20px] font-bold tracking-[-0.02em] tabular-nums ${valueCls}`}>
          {value}
        </p>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${surfaceCls} p-3.5 sm:p-4 flex items-center gap-3 text-left transition-colors ${
          isDanger ? 'hover:bg-[#FFEAEA]' : 'hover:bg-[#F9F9FB]'
        }`}
      >
        {inner}
      </button>
    );
  }

  return <div className={`${surfaceCls} p-3.5 sm:p-4 flex items-center gap-3`}>{inner}</div>;
};

const UserDetailRow: React.FC<{
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  color?: IosIconColor;
}> = ({ icon, label, value, color = 'blue' }) => (
  <div className="flex items-center gap-3 border-t border-[#E5E5EA] py-3 first:border-t-0">
    <IosIcon icon={icon} color={color} size="row" />
    <span className="w-28 shrink-0 text-[12px] font-medium text-[#6B7280]">{label}</span>
    <span className="min-w-0 break-words text-[13px] font-semibold text-[#1C1C1E]">{value || 'Not available'}</span>
  </div>
);

const PlanBadgeWithIcon: React.FC<{ plan: string | null | undefined }> = ({ plan }) => {
  const theme = getAdminPlanVisualTheme(plan);
  const pillCls =
    theme.planId === 'pro'
      ? 'bg-white/95 text-[#B45309] ring-1 ring-[#F59E0B]/45 shadow-[0_1px_2px_rgba(180,83,9,0.08)]'
      : theme.planId === 'starter'
      ? 'bg-white/95 text-[#0066D6] ring-1 ring-[#007AFF]/35 shadow-[0_1px_2px_rgba(0,122,255,0.08)]'
      : 'bg-[#F2F2F7] text-[#3C3C43]';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[12px] font-semibold whitespace-nowrap ${pillCls}`}
    >
      {theme.planId === 'pro' && <Crown className="w-3 h-3 text-[#D97706]" />}
      {theme.planId === 'starter' && <Sparkles className="w-3 h-3 text-[#007AFF]" />}
      {theme.label}
    </span>
  );
};

const AdminUserDetail: React.FC<{
  userId: string;
  onBack: () => void;
  onChangedGlobal?: () => Promise<void> | void;
}> = ({ userId, onBack, onChangedGlobal }) => {
  const { data, error, mutate } = useSWR(`admin-user-detail:${userId}`, () => fetchUserDetail(userId));
  const [busy, setBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  useSupportModeActive();
  const canModerate = can.suspendBusiness(getEffectiveRole(getCachedAdmin()?.role));

  if (error) {
    return (
      <div>
        <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[14px] font-semibold text-[#007AFF] border border-[#E5E5EA]">
          <ArrowLeft className="h-4 w-4" /> Back to users
        </button>
        <div className={`${PANEL} p-10 text-center`}><ErrorState message={error.message} /></div>
      </div>
    );
  }
  if (!data) {
    return (
      <div>
        <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[14px] font-semibold text-[#007AFF] border border-[#E5E5EA]">
          <ArrowLeft className="h-4 w-4" /> Back to users
        </button>
        <div className={`${PANEL} p-4`}><LoadingRows rows={5} /></div>
      </div>
    );
  }

  const account = data.account;
  const displayName = account.display_name || account.business_name || account.username || 'LinkOS user';
  const avatar = account.avatar_url;
  const isAccountSuspended = Boolean(data.profile?.is_suspended);
  const planTheme = getAdminPlanVisualTheme(data.profile?.plan);
  const accountHeroStatus = computeAccountHeroStatus({ is_suspended: isAccountSuspended });
  const suspendedWebsiteCount = countSuspendedWebsites(data.websites);

  const toggleUserSuspension = async () => {
    if (!supabase || !data.profile?.id) return;
    setBusy(true);
    setActionError(null);
    try {
      const nextSuspended = !isAccountSuspended;
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ is_suspended: nextSuspended })
        .eq('id', data.profile.id);
      if (updateError) throw updateError;
      if (data.websites.length > 0) {
        const { error: sitesError } = await supabase
          .from('websites')
          .update({ is_suspended: nextSuspended })
          .eq('owner_id', account.user_id);
        if (sitesError) throw sitesError;
      }
      await Promise.all([mutate(), Promise.resolve(onChangedGlobal?.())]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update account lock status.');
    } finally {
      setBusy(false);
    }
  };

  const drawerBusiness: SuspendDrawerBusiness = {
    id: data.profile?.id ?? null,
    user_id: account.user_id,
    business_name: data.profile?.business_name || displayName,
    username: data.profile?.username || account.username,
    email: account.email || data.profile?.email || null,
    city: data.profile?.city || null,
    avatar_url: avatar,
    is_published: data.profile?.is_published ?? false,
    is_suspended: isAccountSuspended,
    plan: data.profile?.plan ?? 'free',
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[14px] font-semibold text-[#007AFF] border border-[#E5E5EA] hover:bg-[#F2F2F7] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to users
        </button>

        <Badge tone={account.role === 'user' || !account.role ? 'slate' : 'purple'}>
          {account.role || 'user'}
        </Badge>
      </div>

      {actionError && (
        <div role="alert" className="rounded-2xl border border-[#FF3B30]/35 bg-[#FFF5F5] px-4 py-3 text-[13px] text-[#B91C1C]">
          {actionError}
        </div>
      )}

      {/* Plan-themed Hero Profile Card: Pro = Gold Glass Gradient, Starter = Blue Glass Gradient, Free = Classic White */}
      <section className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 space-y-4 ${planTheme.cardClass}`}>
        {/* Top-right diagonal account status ribbon (matches Pricing plan card discount ribbon) */}
        <div
          aria-label={`Account status: ${accountHeroStatus.label}`}
          className="pointer-events-none absolute top-0 right-0 z-20 h-[120px] w-[120px] overflow-hidden rounded-tr-2xl"
        >
          <div
            className={`${
              accountHeroStatus.tone === 'red' ? 'ios-status-ribbon--suspended' : 'ios-status-ribbon--live'
            } absolute top-[24px] -right-[38px] flex h-[30px] w-[156px] rotate-45 items-center justify-center text-center`}
          >
            <span
              className={`font-extrabold uppercase text-white leading-none ${
                accountHeroStatus.tone === 'red'
                  ? 'text-[10px] tracking-[0.06em]'
                  : 'text-[11.5px] tracking-[0.11em]'
              }`}
            >
              {accountHeroStatus.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3.5 min-w-0 pr-16 sm:pr-20">
          <div
            className={`relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full text-xl font-bold text-white shadow-sm ${planTheme.avatarRingClass}`}
          >
            <span>{initials(displayName)}</span>
            {avatar && <img src={avatar} alt={`${displayName} avatar`} className="absolute inset-0 h-full w-full object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#111827] leading-tight">
                {displayName}
              </h1>
              <PlanBadgeWithIcon plan={data.profile?.plan} />
            </div>
            <p className="mt-1 truncate text-[13px] text-[#4B5563]">
              {account.username ? `@${account.username}` : 'No username set'}
              {data.profile?.business_name && data.profile.business_name !== displayName
                ? ` · ${data.profile.business_name}`
                : ''}
              {data.profile?.category ? ` · ${data.profile.category}` : ''}
              {data.profile?.city ? ` · ${data.profile.city}` : ''}
            </p>
          </div>
        </div>

        {/* Frosted contact info well */}
        <div className="rounded-xl bg-white/80 backdrop-blur-sm border border-black/[0.06] px-3.5 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-[#1C1C1E]">
          <span className="inline-flex items-center gap-2 min-w-0">
            <Mail className="h-4 w-4 text-[#007AFF] shrink-0" />
            <span className="truncate">{account.email || data.profile?.email || 'No email'}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <Phone className="h-4 w-4 text-[#34C759] shrink-0" />
            <span>{account.phone || data.profile?.phone || 'No phone'}</span>
          </span>
        </div>

        {canModerate && data.profile?.id && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <button
              type="button"
              onClick={toggleUserSuspension}
              disabled={busy}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl text-[13px] font-semibold transition-all active:scale-[0.99] disabled:opacity-50 ${
                isAccountSuspended
                  ? 'bg-[#34C759] text-white hover:bg-[#2DB14E] shadow-[0_4px_12px_rgba(52,199,89,0.28)]'
                  : 'bg-[#FFF5F5] border border-[#FF3B30]/30 text-[#D92D20] hover:bg-[#FFE5E5] shadow-[0_1px_2px_rgba(255,59,48,0.08)]'
              }`}
            >
              {isAccountSuspended ? (
                <Unlock className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{busy ? 'Saving...' : isAccountSuspended ? 'Restore Account' : 'Lock Account'}</span>
            </button>
            {isAccountSuspended && (
              <span className="text-[12px] font-medium text-[#B91C1C]">
                Account locked · public access disabled
              </span>
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <UserMetric icon={Globe2} label="Websites" value={data.websiteCount.toLocaleString('en-IN')} color="purple" />
        <UserMetric icon={Eye} label="Total Views" value={data.totalViews.toLocaleString('en-IN')} color="blue" />
        <UserMetric icon={BarChart3} label="Live / Draft" value={`${data.liveWebsiteCount} / ${data.draftWebsiteCount}`} color="green" />
        <UserMetric
          icon={ShieldAlert}
          label="Suspended Sites"
          value={suspendedWebsiteCount.toLocaleString('en-IN')}
          color={suspendedWebsiteCount > 0 ? 'red' : 'gray'}
          tone={suspendedWebsiteCount > 0 ? 'danger' : 'default'}
          onClick={canModerate && data.websites.length > 0 ? () => setDrawerOpen(true) : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-start">
        <div className="space-y-4">
          <section className={`${PANEL} p-4 sm:p-5`}>
            <h2 className="mb-2 text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Account &amp; Plan Details</h2>
            <UserDetailRow icon={UsersIcon} label="Display name" value={displayName} color="blue" />
            <UserDetailRow icon={AtSign} label="Username" value={account.username ? `@${account.username}` : 'Not set'} color="teal" />
            <UserDetailRow icon={Store} label="Business" value={data.profile?.business_name || 'Not created yet'} color="purple" />
            <UserDetailRow icon={Mail} label="Gmail" value={account.email || data.profile?.email || ''} color="indigo" />
            <UserDetailRow icon={Phone} label="Phone" value={account.phone || data.profile?.phone || ''} color="green" />
            <UserDetailRow icon={Crown} label="Plan" value={<PlanBadgeWithIcon plan={data.profile?.plan} />} color="orange" />
            <UserDetailRow icon={Globe2} label="Joined" value={fmtDate(account.created_at)} color="teal" />
            {data.lastActivityAt && <UserDetailRow icon={BarChart3} label="Last activity" value={fmtDate(data.lastActivityAt)} color="blue" />}
          </section>

          <section className={`${PANEL} p-4 sm:p-5`} aria-label="Signup and onboarding details">
            <div className="mb-2">
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Signup &amp; Onboarding
              </h2>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">
                Personalization answers submitted during account creation.
              </p>
            </div>

            {!data.onboarding.hasAnyData ? (
              <div className="mt-2 border-t border-[#E5E5EA] py-5 text-center">
                <p className="text-[13px] font-semibold text-[#1C1C1E]">No onboarding answers saved</p>
                <p className="mt-0.5 text-[12px] text-[#6B7280]">
                  This user signed up before onboarding capture or skipped the personalization step.
                </p>
              </div>
            ) : (
              <div>
                <UserDetailRow
                  icon={Briefcase}
                  label="Describes as"
                  color="purple"
                  value={
                    data.onboarding.personaTitle ? (
                      <div>
                        <span className="block text-[13px] font-semibold text-[#1C1C1E]">
                          {data.onboarding.personaTitle}
                        </span>
                        {data.onboarding.personaSubtitle && (
                          <span className="block text-[12px] font-normal text-[#6B7280]">
                            {data.onboarding.personaSubtitle}
                          </span>
                        )}
                      </div>
                    ) : (
                      'Not specified'
                    )
                  }
                />

                <div className="flex items-start gap-3 border-t border-[#E5E5EA] py-3">
                  <IosIcon icon={LayoutGrid} color="blue" size="row" />
                  <span className="w-28 shrink-0 pt-1 text-[12px] font-medium text-[#6B7280]">Interested in</span>
                  <div className="min-w-0 flex-1">
                    {data.onboarding.interests.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {data.onboarding.interests.map((item) => (
                          <span
                            key={item.id}
                            className="inline-flex items-center rounded-lg border border-[#E5E5EA] bg-[#F2F2F7]/80 px-2.5 py-1 text-[12px] font-semibold text-[#1C1C1E]"
                          >
                            {item.label}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[13px] font-semibold text-[#6B7280]">None selected</span>
                    )}
                  </div>
                </div>

                <UserDetailRow
                  icon={Compass}
                  label="Heard from"
                  color="orange"
                  value={data.onboarding.referralSource || 'Not specified'}
                />

                {data.onboarding.completedAt && (
                  <UserDetailRow
                    icon={CheckCircle2}
                    label="Completed"
                    color="green"
                    value={<span className="tabular-nums">{fmtDate(data.onboarding.completedAt)}</span>}
                  />
                )}
              </div>
            )}
          </section>
        </div>

        <section className={`${PANEL} overflow-hidden`}>
          <div className="border-b border-[#E5E5EA] p-4 sm:px-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Websites Created ({data.websites.length})
              </h2>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">All LinkOS websites owned by this account.</p>
            </div>
            {canModerate && data.websites.length > 0 && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF3B30]/35 bg-[#FFF5F5] px-3 py-1.5 text-[12px] font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/12 transition-colors shrink-0"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Suspend Websites
              </button>
            )}
          </div>
          {data.websites.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-[14px] font-medium text-[#1C1C1E]">No websites created yet</p>
              <p className="mt-1 text-[12px] text-[#6B7280]">Sites created by this user will show up here.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5EA]">
              {data.websites.map((site) => {
                const siteSuspended = Boolean(site.is_suspended || isAccountSuspended);
                return (
                  <div
                    key={site.id}
                    className={`flex flex-wrap items-center justify-between gap-3 p-4 transition-colors ${
                      siteSuspended ? 'bg-[#FFF5F5]' : 'hover:bg-[#F9F9FB]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`truncate text-[14px] font-semibold ${siteSuspended ? 'text-[#B91C1C]' : 'text-[#1C1C1E]'}`}>
                          {site.name || 'Untitled website'}
                        </p>
                        {siteSuspended ? (
                          <Badge tone="red">Suspended</Badge>
                        ) : site.status === 'live' ? (
                          <Badge tone="green">Live</Badge>
                        ) : (
                          <Badge tone="amber">Draft</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[12px] text-[#6B7280]">
                        /{site.slug} · Updated {fmtDate(site.updated_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#007AFF] tabular-nums">
                        <Eye className="h-3.5 w-3.5" /> {site.views.toLocaleString('en-IN')}
                      </span>
                      <a
                        href={`/site/${site.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7]"
                      >
                        Open <ExternalLink className="h-3 w-3 text-[#007AFF]" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <AdminSuspendDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        business={drawerBusiness}
        websites={data.websites.map((w) => ({
          id: w.id,
          owner_id: w.owner_id,
          name: w.name,
          slug: w.slug,
          status: w.status,
          is_suspended: w.is_suspended,
        }))}
        isAdminAccount={Boolean(account.role && account.role !== 'user')}
        onUpdated={async () => {
          await Promise.all([mutate(), Promise.resolve(onChangedGlobal?.())]);
        }}
      />
    </div>
  );
};

export const AdminUsersPage: React.FC = () => {
  const { data: accounts, error, mutate } = useSWR('admin-users', fetchUserAccounts, { refreshInterval: 60_000 });
  const { data: websites, mutate: mutateWebsites } = useSWR('admin-businesses-websites', fetchWebsites, { refreshInterval: 60_000 });
  const { data: admins } = useSWR<AdminRow[]>('admin-admins', fetchAdmins, { refreshInterval: 60_000 });
  const [q, setQ] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | 'pro' | 'starter' | 'free' | 'suspended'>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [suspendUserTargetId, setSuspendUserTargetId] = useState<string | null>(null);
  useSupportModeActive();
  const canModerate = can.suspendBusiness(getEffectiveRole(getCachedAdmin()?.role));

  const adminEmailSet = useMemo(() => {
    return new Set(
      (admins ?? [])
        .filter((a) => a.is_active !== false && a.email)
        .map((a) => a.email!.trim().toLowerCase()),
    );
  }, [admins]);

  const websitesByOwner = useMemo(() => {
    const grouped = new Map<string, WebsiteRow[]>();
    (websites ?? []).forEach((site) => {
      const current = grouped.get(site.owner_id) ?? [];
      current.push(site);
      grouped.set(site.owner_id, current);
    });
    return grouped;
  }, [websites]);

  const rows = useMemo(() => {
    const list = accounts ?? [];
    const needle = q.trim().toLowerCase();
    return list.filter((r) => {
      const planId = normalizeAdminPlanId(r.plan);
      const ownerSites = websitesByOwner.get(r.user_id) ?? [];
      const summary = computeBusinessModerationSummary(r, ownerSites);
      const hasAnySuspension = Boolean(r.is_suspended || summary.suspendedWebsites > 0);
      if (planFilter === 'pro' && planId !== 'pro') return false;
      if (planFilter === 'starter' && planId !== 'starter') return false;
      if (planFilter === 'free' && planId !== 'free') return false;
      if (planFilter === 'suspended' && !hasAnySuspension) return false;
      if (!needle) return true;
      return (
        r.display_name?.toLowerCase().includes(needle) ||
        r.business_name?.toLowerCase().includes(needle) ||
        r.email?.toLowerCase().includes(needle) ||
        r.username?.toLowerCase().includes(needle)
      );
    });
  }, [accounts, q, planFilter, websitesByOwner]);

  const suspendUserTarget = useMemo(
    () => (accounts ?? []).find((u) => u.user_id === suspendUserTargetId) ?? null,
    [accounts, suspendUserTargetId],
  );

  const newThisMonth = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    return (accounts ?? []).filter((p) => p.created_at >= monthStart).length;
  }, [accounts]);
  const paidUsersCount = (accounts ?? []).filter((p) => normalizeAdminPlanId(p.plan) !== 'free').length;

  if (selectedUserId) {
    return (
      <AdminUserDetail
        userId={selectedUserId}
        onBack={() => setSelectedUserId(null)}
        onChangedGlobal={async () => {
          await Promise.all([mutate(), mutateWebsites()]);
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Everyone with a Linkos account — Pro cards in gold, Starter in blue, Free in classic white."
        actions={<SearchInput value={q} onChange={setQ} label="Search users" placeholder="Search name, email..." />}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
        {([
          { label: 'Total Users', value: accounts?.length ?? 0, icon: UsersIcon, color: 'blue' as IosIconColor },
          { label: 'New This Month', value: newThisMonth, icon: ShieldCheck, color: 'green' as IosIconColor },
          { label: 'Pro & Starter', value: paidUsersCount, icon: Crown, color: 'orange' as IosIconColor },
          { label: 'Admins', value: admins?.length ?? 0, icon: ShieldOff, color: 'purple' as IosIconColor },
        ] as const).map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction={idx === 0 ? 'left' : idx === 3 ? 'right' : 'down'}
            distance={24}
            delay={idx * 0.04}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className={`${PANEL} p-4 flex items-center gap-3 h-full`}>
              <IosIcon icon={icon} color={color} size="feature" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">{label}</p>
                <p className="text-[20px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">{value.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Plan Filter Chips */}
      <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'pro', label: 'Pro' },
            { id: 'starter', label: 'Starter' },
            { id: 'free', label: 'Free' },
            { id: 'suspended', label: 'Suspended' },
          ] as const
        ).map((tab) => {
          const active = planFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPlanFilter(tab.id)}
              className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors border ${
                active
                  ? tab.id === 'pro'
                    ? 'bg-[#F59E0B] border-[#F59E0B] text-white'
                    : tab.id === 'starter'
                    ? 'bg-[#007AFF] border-[#007AFF] text-white'
                    : tab.id === 'suspended'
                    ? 'bg-[#FF3B30] border-[#FF3B30] text-white'
                    : 'bg-[#1C1C1E] border-[#1C1C1E] text-white'
                  : 'bg-white border-[#E5E5EA] text-[#3C3C43] hover:bg-[#F2F2F7]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div className={PANEL}><ErrorState /></div>
      ) : !accounts ? (
        <div className={PANEL}><LoadingRows rows={6} /></div>
      ) : rows.length === 0 ? (
        <div className={PANEL}><EmptyState title="No users found" sub={q ? 'Try a different search or filter.' : 'No signups yet.'} /></div>
      ) : (
        <>
          {/* Mobile Plan-Colored User Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
            {rows.map((r) => {
              const ownerSites = websitesByOwner.get(r.user_id) ?? [];
              const summary = computeBusinessModerationSummary(r, ownerSites);
              const planTheme = getAdminPlanVisualTheme(r.plan);
              const isAdminOwner = Boolean(r.email && adminEmailSet.has(r.email.trim().toLowerCase()));
              const hasAnySuspension = Boolean(r.is_suspended || summary.suspendedWebsites > 0);
              return (
                <div key={r.user_id} className={`rounded-2xl p-4 space-y-3 ${planTheme.cardClass}`}>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#007AFF]/12 text-[13px] font-bold text-[#007AFF]">
                        {initials(r.display_name || r.business_name || r.email)}
                        {r.avatar_url && <img src={r.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-[15px] font-semibold text-[#1C1C1E] truncate">
                            {r.display_name || r.business_name || r.username || '—'}
                          </p>
                          {isAdminOwner && <Badge tone="purple">Admin</Badge>}
                        </div>
                        <p className="text-[12px] text-[#6B7280] truncate">{r.email || '—'}</p>
                      </div>
                    </div>
                    <PlanBadgeWithIcon plan={r.plan} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#6B7280]">
                    <div className="flex items-center gap-2">
                      <Badge tone={ownerSites.length > 0 || r.is_suspended ? summary.tone : 'green'}>
                        {ownerSites.length > 0 || r.is_suspended ? summary.label : 'Active'}
                      </Badge>
                      <span className="tabular-nums">{ownerSites.length} site{ownerSites.length === 1 ? '' : 's'}</span>
                    </div>
                    <span className="tabular-nums">{fmtDate(r.created_at)}</span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {canModerate && (
                      <button
                        type="button"
                        onClick={() => setSuspendUserTargetId(r.user_id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-semibold transition-colors ${
                          hasAnySuspension
                            ? 'bg-[#FF3B30] text-white hover:bg-[#e0332a]'
                            : 'border border-[#FF3B30]/35 bg-white text-[#FF3B30] hover:bg-[#FFF5F5]'
                        }`}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {hasAnySuspension ? 'Manage Suspend' : 'Suspend'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedUserId(r.user_id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#007AFF] text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Users Table */}
          <ScrollReveal direction="down" distance={26} amount={0.05} margin="0px 0px 0px 0px" className="hidden md:block">
            <div className={`${PANEL} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px]">
                  <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                    <tr>
                      <th className={TH}>#</th>
                      <th className={TH}>User</th>
                      <th className={TH}>Email</th>
                      <th className={TH}>Plan</th>
                      <th className={TH}>Status</th>
                      <th className={TH}>Joined</th>
                      <th className={TH}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5EA]">
                    {rows.map((r, i) => {
                      const ownerSites = websitesByOwner.get(r.user_id) ?? [];
                      const summary = computeBusinessModerationSummary(r, ownerSites);
                      const planTheme = getAdminPlanVisualTheme(r.plan);
                      const isAdminOwner = Boolean(r.email && adminEmailSet.has(r.email.trim().toLowerCase()));
                      const hasAnySuspension = Boolean(r.is_suspended || summary.suspendedWebsites > 0);
                      return (
                        <tr key={r.user_id} className={`transition-colors ${planTheme.tableRowClass}`}>
                          <td className={`${TD} text-[#6B7280] tabular-nums`}>{i + 1}</td>
                          <td className={TD}>
                            <div className="flex items-center gap-2.5">
                              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#007AFF]/12 text-[12px] font-semibold text-[#007AFF]">
                                {initials(r.display_name || r.business_name || r.email)}
                                {r.avatar_url && <img src={r.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                              </span>
                              <div className="min-w-0 leading-tight">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-[#1C1C1E] truncate">
                                    {r.display_name || r.business_name || r.username || '—'}
                                  </span>
                                  {isAdminOwner && <Badge tone="purple">Admin</Badge>}
                                </div>
                                {ownerSites.length > 0 && (
                                  <span className="text-[11px] text-[#6B7280]">{ownerSites.length} website{ownerSites.length === 1 ? '' : 's'}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className={`${TD} text-[#6B7280]`}>{r.email || '—'}</td>
                          <td className={TD}><PlanBadgeWithIcon plan={r.plan} /></td>
                          <td className={TD}>
                            <Badge tone={ownerSites.length > 0 || r.is_suspended ? summary.tone : 'green'}>
                              {ownerSites.length > 0 || r.is_suspended ? summary.label : 'Active'}
                            </Badge>
                          </td>
                          <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(r.created_at)}</td>
                          <td className={TD}>
                            <div className="flex items-center gap-1.5">
                              {canModerate && (
                                <button
                                  type="button"
                                  onClick={() => setSuspendUserTargetId(r.user_id)}
                                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                                    hasAnySuspension
                                      ? 'bg-[#FF3B30]/12 text-[#FF3B30] hover:bg-[#FF3B30]/20'
                                      : 'border border-[#FF3B30]/30 bg-[#FFF5F5] text-[#FF3B30] hover:bg-[#FF3B30]/12'
                                  }`}
                                >
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  {hasAnySuspension ? 'Manage Suspend' : 'Suspend'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedUserId(r.user_id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-[#007AFF]/10 px-3 py-1.5 text-[12px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/18 whitespace-nowrap"
                              >
                                <Eye className="h-3.5 w-3.5" /> View
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </ScrollReveal>
        </>
      )}

      <AdminSuspendDrawer
        isOpen={Boolean(suspendUserTarget)}
        onClose={() => setSuspendUserTargetId(null)}
        business={
          suspendUserTarget
            ? {
                id: suspendUserTarget.profile_id,
                user_id: suspendUserTarget.user_id,
                business_name: suspendUserTarget.business_name || suspendUserTarget.display_name || suspendUserTarget.username,
                username: suspendUserTarget.username,
                email: suspendUserTarget.email,
                city: suspendUserTarget.city,
                avatar_url: suspendUserTarget.avatar_url,
                is_published: suspendUserTarget.is_published,
                is_suspended: suspendUserTarget.is_suspended,
                plan: suspendUserTarget.plan,
              }
            : null
        }
        websites={suspendUserTarget ? websitesByOwner.get(suspendUserTarget.user_id) ?? [] : []}
        isAdminAccount={Boolean(
          suspendUserTarget?.email && adminEmailSet.has(suspendUserTarget.email.trim().toLowerCase()),
        )}
        onUpdated={async () => {
          await Promise.all([mutate(), mutateWebsites()]);
        }}
      />
    </div>
  );
};

/* ---------- Businesses ---------- */

export const AdminBusinessesPage: React.FC = () => {
  const { data: profiles, error, mutate } = useSWR('admin-businesses-full', fetchProfiles, { refreshInterval: 60_000 });
  const { data: websites, mutate: mutateWebsites } = useSWR('admin-businesses-websites', fetchWebsites, { refreshInterval: 60_000 });
  const { data: admins } = useSWR<AdminRow[]>('admin-admins', fetchAdmins, { refreshInterval: 60_000 });
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'live' | 'draft' | 'suspended' | 'pro' | 'starter'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [suspendTargetId, setSuspendTargetId] = useState<string | null>(null);
  // Support role gets read-only preview access (no suspend/verify actions).
  useSupportModeActive();
  const canModerate = can.suspendBusiness(getEffectiveRole(getCachedAdmin()?.role));

  const adminEmailSet = useMemo(() => {
    return new Set(
      (admins ?? [])
        .filter((a) => a.is_active !== false && a.email)
        .map((a) => a.email!.trim().toLowerCase()),
    );
  }, [admins]);

  const websitesByOwner = useMemo(() => {
    const grouped = new Map<string, WebsiteRow[]>();
    (websites ?? []).forEach((site) => {
      const current = grouped.get(site.owner_id) ?? [];
      current.push(site);
      grouped.set(site.owner_id, current);
    });
    return grouped;
  }, [websites]);

  const stats = useMemo(() => {
    const list = profiles ?? [];
    let live = 0;
    let suspended = 0;
    let paid = 0;
    for (const r of list) {
      const summary = computeBusinessModerationSummary(r, websitesByOwner.get(r.user_id) ?? []);
      if (summary.status === 'live') live += 1;
      if (summary.status === 'suspended' || summary.status === 'partial_suspended') suspended += 1;
      if (normalizeAdminPlanId(r.plan) !== 'free') paid += 1;
    }
    return { total: list.length, live, suspended, paid };
  }, [profiles, websitesByOwner]);

  const rows = useMemo(() => {
    const list = profiles ?? [];
    const needle = q.trim().toLowerCase();
    return list.filter((r) => {
      const ownerSites = websitesByOwner.get(r.user_id) ?? [];
      const summary = computeBusinessModerationSummary(r, ownerSites);
      const planId = normalizeAdminPlanId(r.plan);
      if (filter === 'live' && summary.status !== 'live') return false;
      if (filter === 'draft' && summary.status !== 'draft') return false;
      if (filter === 'suspended' && summary.status !== 'suspended' && summary.status !== 'partial_suspended') return false;
      if (filter === 'pro' && planId !== 'pro') return false;
      if (filter === 'starter' && planId !== 'starter') return false;
      if (!needle) return true;
      return (
        r.business_name?.toLowerCase().includes(needle) ||
        r.category?.toLowerCase().includes(needle) ||
        r.username?.toLowerCase().includes(needle) ||
        r.email?.toLowerCase().includes(needle)
      );
    });
  }, [profiles, q, filter, websitesByOwner]);

  const suspendTarget = useMemo(
    () => (profiles ?? []).find((p) => p.id === suspendTargetId) ?? null,
    [profiles, suspendTargetId],
  );

  const toggleVerify = async (row: ProfileRow) => {
    setBusyId(row.id);
    try {
      const { error: upErr } = await supabase!.from('profiles').update({ verified: !row.verified }).eq('id', row.id);
      if (upErr) throw upErr;
      await mutate();
    } catch (e) {
      console.error('[LinkOS] business verify update failed:', e);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Businesses"
        subtitle="Manage registered businesses, websites, verification, and per-site suspensions."
        actions={<SearchInput value={q} onChange={setQ} label="Search businesses" placeholder="Search business, category..." />}
      />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
        {([
          { label: 'Total Businesses', value: stats.total, icon: Store, color: 'purple' as IosIconColor },
          { label: 'Live Pages', value: stats.live, icon: Globe2, color: 'green' as IosIconColor },
          { label: 'Pro & Starter', value: stats.paid, icon: Crown, color: 'orange' as IosIconColor },
          { label: 'Suspended', value: stats.suspended, icon: ShieldAlert, color: 'red' as IosIconColor },
        ] as const).map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction={idx === 0 ? 'left' : idx === 3 ? 'right' : 'down'}
            distance={24}
            delay={idx * 0.04}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className={`${PANEL} p-4 flex items-center gap-3 h-full`}>
              <IosIcon icon={icon} color={color} size="feature" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">{label}</p>
                <p className="text-[20px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">{value.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'live', label: 'Live' },
            { id: 'draft', label: 'Draft' },
            { id: 'suspended', label: 'Suspended' },
            { id: 'pro', label: 'Pro' },
            { id: 'starter', label: 'Starter' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors border ${
                active
                  ? tab.id === 'suspended'
                    ? 'bg-[#FF3B30] border-[#FF3B30] text-white'
                    : tab.id === 'pro'
                    ? 'bg-[#F59E0B] border-[#F59E0B] text-white'
                    : tab.id === 'starter'
                    ? 'bg-[#007AFF] border-[#007AFF] text-white'
                    : tab.id === 'live'
                    ? 'bg-[#34C759] border-[#34C759] text-white'
                    : 'bg-[#1C1C1E] border-[#1C1C1E] text-white'
                  : 'bg-white border-[#E5E5EA] text-[#3C3C43] hover:bg-[#F2F2F7]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div className={PANEL}><ErrorState /></div>
      ) : !profiles ? (
        <div className={PANEL}><LoadingRows rows={6} /></div>
      ) : rows.length === 0 ? (
        <div className={PANEL}><EmptyState title="No businesses found" sub={q ? 'Try a different search or filter.' : 'No businesses registered yet.'} /></div>
      ) : (
        <>
          {/* Mobile Spacious Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
            {rows.map((r) => {
              const ownerSites = websitesByOwner.get(r.user_id) ?? [];
              const summary = computeBusinessModerationSummary(r, ownerSites);
              const planTheme = getAdminPlanVisualTheme(r.plan);
              const isAdminOwner = Boolean(r.email && adminEmailSet.has(r.email.trim().toLowerCase()));
              const hasAnySuspension = Boolean(r.is_suspended || summary.suspendedWebsites > 0);
              return (
                <div key={r.id} className={`rounded-2xl p-4 space-y-3 ${planTheme.cardClass}`}>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#AF52DE]/12 text-[13px] font-bold text-[#AF52DE]">
                        {initials(r.business_name || r.username || r.email)}
                        {r.avatar_url && <img src={r.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-[15px] text-[#1C1C1E] truncate">{r.business_name || '—'}</p>
                          {isAdminOwner && <Badge tone="purple">Admin</Badge>}
                        </div>
                        <p className="text-[12px] text-[#6B7280] truncate">
                          {r.username ? `@${r.username}` : r.email || '—'}
                          {r.category ? ` · ${r.category}` : ''}
                        </p>
                      </div>
                    </div>
                    <PlanBadgeWithIcon plan={r.plan} />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={summary.tone}>{summary.label}</Badge>
                    <span className="text-[12px] text-[#6B7280] tabular-nums">{fmtDate(r.created_at)}</span>
                  </div>

                  <div className="rounded-xl bg-white/80 border border-[#E5E5EA] p-2.5 space-y-1.5">
                    {ownerSites.length === 0 ? (
                      <p className="text-[12px] text-[#8E8E93]">No websites created</p>
                    ) : (
                      ownerSites.map((site) => {
                        const siteSuspended = Boolean(site.is_suspended || r.is_suspended);
                        return (
                          <div key={site.id} className="flex items-center justify-between gap-2">
                            <a
                              href={`/site/${site.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className={`flex min-w-0 items-center gap-1.5 truncate text-[12px] font-semibold hover:underline ${
                                siteSuspended
                                  ? 'text-[#FF3B30] line-through'
                                  : site.status !== 'live'
                                  ? 'text-[#8E8E93]'
                                  : 'text-[#007AFF]'
                              }`}
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span className="truncate">{site.name || site.slug}</span>
                            </a>
                            {siteSuspended ? (
                              <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#FF3B30]/12 text-[#FF3B30]">
                                {r.is_suspended ? 'User Suspended' : 'Site Suspended'}
                              </span>
                            ) : site.status !== 'live' ? (
                              <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#FF9500]/12 text-[#C27000]">
                                Draft
                              </span>
                            ) : (
                              <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#34C759]/12 text-[#15803D]">
                                Live
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {canModerate && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setSuspendTargetId(r.id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-semibold transition-colors ${
                          hasAnySuspension
                            ? 'bg-[#FF3B30] text-white hover:bg-[#e0332a]'
                            : 'border border-[#FF3B30]/35 bg-white text-[#FF3B30] hover:bg-[#FFF5F5]'
                        }`}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {hasAnySuspension ? 'Manage Suspend' : 'Suspend'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVerify(r)}
                        disabled={busyId === r.id}
                        aria-pressed={!!r.verified}
                        className={`inline-flex items-center justify-center gap-1 h-9 px-3.5 rounded-xl text-[13px] font-semibold disabled:opacity-50 transition-colors ${
                          r.verified
                            ? 'bg-[#007AFF]/12 text-[#007AFF] hover:bg-[#007AFF]/20'
                            : 'border border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]'
                        }`}
                      >
                        {r.verified && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {r.verified ? 'Verified' : 'Verify'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Businesses Table */}
          <ScrollReveal direction="down" distance={26} amount={0.05} margin="0px 0px 0px 0px" className="hidden md:block">
            <div className={`${PANEL} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px]">
                  <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                    <tr>
                      <th className={TH}>#</th>
                      <th className={TH}>Business</th>
                      <th className={TH}>Category</th>
                      <th className={TH}>Plan</th>
                      <th className={TH}>Status</th>
                      <th className={TH}>Websites</th>
                      <th className={TH}>Created</th>
                      <th className={TH}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5EA]">
                    {rows.map((r, i) => {
                      const ownerSites = websitesByOwner.get(r.user_id) ?? [];
                      const summary = computeBusinessModerationSummary(r, ownerSites);
                      const planTheme = getAdminPlanVisualTheme(r.plan);
                      const isAdminOwner = Boolean(r.email && adminEmailSet.has(r.email.trim().toLowerCase()));
                      const hasAnySuspension = Boolean(r.is_suspended || summary.suspendedWebsites > 0);
                      return (
                        <tr key={r.id} className={`transition-colors ${planTheme.tableRowClass}`}>
                          <td className={`${TD} text-[#6B7280] tabular-nums`}>{i + 1}</td>
                          <td className={TD}>
                            <div className="flex items-center gap-2.5">
                              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#AF52DE]/12 text-[12px] font-semibold text-[#AF52DE]">
                                {initials(r.business_name || r.username || r.email)}
                                {r.avatar_url && <img src={r.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                              </span>
                              <div className="leading-tight min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-semibold text-[#1C1C1E] truncate">{r.business_name || '—'}</p>
                                  {isAdminOwner && <Badge tone="purple">Admin</Badge>}
                                </div>
                                <p className="text-[12px] text-[#6B7280] truncate">{r.username ? `@${r.username}` : r.city || r.email || '—'}</p>
                              </div>
                            </div>
                          </td>
                          <td className={`${TD} text-[#3C3C43]`}>{r.category || '—'}</td>
                          <td className={TD}>
                            <PlanBadgeWithIcon plan={r.plan} />
                          </td>
                          <td className={TD}>
                            <Badge tone={summary.tone}>{summary.label}</Badge>
                          </td>
                          <td className={TD}>
                            <div className="max-w-[240px] space-y-1">
                              {ownerSites.length === 0 ? (
                                <span className="text-[12px] text-[#8E8E93]">No websites</span>
                              ) : (
                                ownerSites.map((site) => {
                                  const siteSuspended = Boolean(site.is_suspended || r.is_suspended);
                                  return (
                                    <div key={site.id} className="flex items-center gap-1.5">
                                      <a
                                        href={`/site/${site.slug}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className={`flex min-w-0 items-center gap-1 truncate text-[12px] font-semibold hover:underline ${
                                          siteSuspended
                                            ? 'text-[#FF3B30] line-through'
                                            : site.status !== 'live'
                                            ? 'text-[#8E8E93]'
                                            : 'text-[#007AFF]'
                                        }`}
                                      >
                                        <ExternalLink className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{site.name || site.slug}</span>
                                      </a>
                                      {siteSuspended ? (
                                        <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#FF3B30]/12 text-[#FF3B30]">
                                          {r.is_suspended ? 'User Suspended' : 'Site Suspended'}
                                        </span>
                                      ) : site.status !== 'live' ? (
                                        <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#FF9500]/12 text-[#C27000]">
                                          Draft
                                        </span>
                                      ) : null}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </td>
                          <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(r.created_at)}</td>
                          <td className={TD}>
                            {canModerate && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSuspendTargetId(r.id)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px] font-semibold transition-colors whitespace-nowrap ${
                                    hasAnySuspension
                                      ? 'bg-[#FF3B30]/12 text-[#FF3B30] hover:bg-[#FF3B30]/20'
                                      : 'border border-[#FF3B30]/30 bg-[#FFF5F5] text-[#FF3B30] hover:bg-[#FF3B30]/12'
                                  }`}
                                >
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  {hasAnySuspension ? 'Manage Suspend' : 'Suspend'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleVerify(r)}
                                  disabled={busyId === r.id}
                                  aria-pressed={!!r.verified}
                                  className={`px-2.5 py-1.5 rounded-xl text-[12px] font-semibold disabled:opacity-50 transition-colors whitespace-nowrap ${
                                    r.verified
                                      ? 'bg-[#007AFF]/12 text-[#007AFF] hover:bg-[#007AFF]/20'
                                      : 'border border-[#E5E5EA] bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA]'
                                  }`}
                                >
                                  {r.verified ? 'Verified' : 'Verify'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </ScrollReveal>
        </>
      )}

      <AdminSuspendDrawer
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTargetId(null)}
        business={suspendTarget}
        websites={suspendTarget ? websitesByOwner.get(suspendTarget.user_id) ?? [] : []}
        isAdminAccount={Boolean(
          suspendTarget?.email && adminEmailSet.has(suspendTarget.email.trim().toLowerCase()),
        )}
        onUpdated={async () => {
          await Promise.all([mutate(), mutateWebsites()]);
        }}
      />
    </div>
  );
};

/* ---------- Pages ---------- */

export const AdminPagesPage: React.FC = () => {
  const { data: websites, error } = useSWR('admin-pages', fetchWebsites, { refreshInterval: 60_000 });
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const list = websites ?? [];
    const needle = q.trim().toLowerCase();
    return needle
      ? list.filter((site) => {
          const ownerEmail = typeof site.content?.email === 'string' ? site.content.email : '';
          return [site.name, site.slug, ownerEmail].some((value) => value.toLowerCase().includes(needle));
        })
      : list;
  }, [websites, q]);

  const published = (websites ?? []).filter((site) => site.status === 'live').length;

  return (
    <div>
      <PageHeader
        title="Pages"
        subtitle={`${published} of ${websites?.length ?? 0} websites are published live.`}
        actions={<SearchInput value={q} onChange={setQ} label="Search pages" placeholder="Search website, slug..." />}
      />

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState />
        ) : !websites ? (
          <LoadingRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState title="No websites found" sub={q ? 'Try a different search.' : 'User-created websites will appear here.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>#</th>
                  <th className={TH}>Website</th>
                  <th className={TH}>Owner</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Created</th>
                  <th className={TH}>Updated</th>
                  <th className={TH}>View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {rows.map((site, i) => {
                  const ownerEmail = typeof site.content?.email === 'string' ? site.content.email : null;
                  return (
                    <tr key={site.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                      <td className={`${TD} text-[#6B7280] tabular-nums`}>{i + 1}</td>
                      <td className={`${TD} font-semibold text-[#1C1C1E]`}>
                        <p>{site.name || 'Untitled website'}</p>
                        <p className="text-[12px] font-normal text-[#6B7280]">/{site.slug}</p>
                      </td>
                      <td className={`${TD} text-[#6B7280]`}>{ownerEmail || site.owner_id.slice(0, 8)}</td>
                      <td className={TD}>
                        {site.status === 'live' ? <Badge tone="green">Live</Badge> : <Badge tone="slate">Draft</Badge>}
                      </td>
                      <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(site.created_at)}</td>
                      <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(site.updated_at)}</td>
                      <td className={TD}>
                        {site.status === 'live' ? (
                          <a
                            href={`/site/${site.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#007AFF] hover:underline text-[13px] font-semibold"
                          >
                            Open <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-[13px] text-[#8E8E93]">Draft</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};
