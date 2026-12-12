import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ArrowLeft, BarChart3, Eye, ExternalLink, Globe2, Mail, Moon, Phone, ShieldAlert, ShieldCheck, ShieldOff, Store, Users as UsersIcon } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { getCachedAdmin } from '../../lib/adminAuth';
import { can } from '../../lib/adminPermissions';
import { computeBusinessModerationSummary } from '../../lib/suspension';
import { AdminSuspendDrawer } from '../../components/admin/AdminSuspendDrawer';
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
  planTone,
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
  email: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  role: string | null;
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
    business_name: string | null;
    username: string | null;
    phone: string | null;
    email: string | null;
    theme_mode: 'light' | 'dark' | null;
    plan: string | null;
    is_published: boolean | null;
    is_suspended: boolean | null;
    updated_at: string | null;
  } | null;
  websites: Array<Pick<WebsiteRow, 'id' | 'name' | 'slug' | 'status' | 'is_suspended' | 'template_id' | 'created_at' | 'updated_at'> & { views: number }>;
  websiteCount: number;
  liveWebsiteCount: number;
  draftWebsiteCount: number;
  totalViews: number;
  lastActivityAt: string | null;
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
    supabase.from('profiles').select('user_id, is_suspended').limit(500),
  ]);
  if (accountError) throw accountError;
  if (profileError) throw profileError;
  const suspendedByUser = new Map((profiles ?? []).map((profile) => [String(profile.user_id), Boolean(profile.is_suspended)]));
  return (accounts ?? []).map((account) => ({
    ...(account as Omit<UserAccountRow, 'is_suspended'>),
    is_suspended: suspendedByUser.get(String(account.user_id)) ?? false,
  }));
}

async function fetchUserDetail(userId: string): Promise<UserDetailData> {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase is not configured');
  const [{ data: account, error: accountError }, { data: profile, error: profileError }, { data: websites, error: websitesError }] = await Promise.all([
    supabase.from('user_profiles').select('user_id, email, username, display_name, avatar_url, phone, role, created_at, updated_at').eq('user_id', userId).maybeSingle(),
    supabase.from('profiles').select('business_name, username, phone, email, theme_mode, plan, is_published, is_suspended, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('websites').select('id, name, slug, status, is_suspended, template_id, created_at, updated_at').eq('owner_id', userId).order('updated_at', { ascending: false }).limit(100),
  ]);
  if (accountError) throw accountError;
  if (profileError) throw profileError;
  if (websitesError) throw websitesError;
  if (!account) throw new Error('User account was not found.');
  const websiteIds = (websites ?? []).map((site) => String(site.id));
  const { data: events, error: eventsError } = websiteIds.length
    ? await supabase.from('analytics_events').select('profile_id, event_type, created_at').in('profile_id', websiteIds).limit(10000)
    : { data: [], error: null };
  if (eventsError) throw eventsError;
  const viewEvents = (events ?? []).filter((event) => event.event_type === 'page_view');
  const detailWebsites = (websites ?? []).map((site) => ({
    ...site,
    views: viewEvents.filter((event) => event.profile_id === site.id).length,
  }));
  const latestEvent = [...(events ?? [])].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
  return {
    account: account as UserAccountRow,
    profile: (profile ?? null) as UserDetailData['profile'],
    websites: detailWebsites,
    websiteCount: detailWebsites.length,
    liveWebsiteCount: detailWebsites.filter((site) => site.status === 'live').length,
    draftWebsiteCount: detailWebsites.filter((site) => site.status === 'draft').length,
    totalViews: viewEvents.length,
    lastActivityAt: latestEvent?.created_at ?? null,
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

const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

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

const UserMetric: React.FC<{ icon: React.ElementType; label: string; value: string; tone: string }> = ({ icon: Icon, label, value, tone }) => (
  <div className={`${PANEL} p-3.5 text-center`}>
    <span className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-white ${tone}`}><Icon className="h-[18px] w-[18px]" /></span>
    <p className="mt-2 text-base font-bold text-[#1C1C1E] tabular-nums">{value}</p>
    <p className="mt-0.5 text-[11px] font-medium text-[#6B7280]">{label}</p>
  </div>
);

const UserDetailRow: React.FC<{ icon: React.ElementType; label: string; value: string; tone?: string }> = ({ icon: Icon, label, value, tone = 'bg-[#007AFF]' }) => (
  <div className="flex items-center gap-3 border-t border-[#E5E5EA] py-3 first:border-t-0">
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white ${tone}`}><Icon className="h-[17px] w-[17px]" /></span>
    <span className="w-28 shrink-0 text-[12px] font-medium text-[#6B7280]">{label}</span>
    <span className="min-w-0 break-words text-[13px] font-semibold text-[#1C1C1E]">{value || 'Not available'}</span>
  </div>
);

const AdminUserDetail: React.FC<{ userId: string; onBack: () => void }> = ({ userId, onBack }) => {
  const { data, error, mutate } = useSWR(`admin-user-detail:${userId}`, () => fetchUserDetail(userId));
  const [busy, setBusy] = useState(false);
  if (error) {
    return <div><button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-[#007AFF]"><ArrowLeft className="h-4 w-4" /> Back to users</button><div className={`${PANEL} p-10 text-center`}><ErrorState message={error.message} /></div></div>;
  }
  if (!data) return <div><button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-[#007AFF]"><ArrowLeft className="h-4 w-4" /> Back to users</button><div className={`${PANEL} p-4`}><LoadingRows rows={5} /></div></div>;
  const account = data.account;
  const displayName = account.display_name || account.username || 'LinkOS user';
  const avatar = account.avatar_url;
  const isSuspended = Boolean(data.profile?.is_suspended);
  const toggleUserSuspension = async () => {
    if (!supabase || !data.profile) return;
    setBusy(true);
    try {
      const { error: updateError } = await supabase.from('profiles').update({ is_suspended: !isSuspended }).eq('user_id', userId);
      if (updateError) throw updateError;
      await mutate();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold text-[#007AFF] ring-1 ring-[#E5E5EA]"><ArrowLeft className="h-4 w-4" /> Back to users</button>
        <Badge tone={account.role === 'user' ? 'slate' : 'purple'}>{account.role || 'user'}</Badge>
      </div>
      <section className={`${PANEL} overflow-hidden`}>
        <div className="h-16 bg-gradient-to-r from-[#5856D6] via-[#007AFF] to-[#5AC8FA]" />
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative -mt-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#007AFF] text-2xl font-bold text-white ring-4 ring-white">
            <span>{initials(displayName)}</span>
            {avatar && <img src={avatar} alt={`${displayName} avatar`} className="absolute inset-0 h-full w-full object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] font-bold tracking-[-0.02em] text-[#1C1C1E]">{displayName}</h1>
            <p className="mt-1 truncate text-[13px] text-[#6B7280]">{account.username ? `@${account.username}` : 'No username set'}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#6B7280]">
              <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {account.email || 'No email'}</span>
              <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {account.phone || data.profile?.phone || 'No phone'}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Badge tone={isSuspended ? 'red' : 'green'}>{isSuspended ? 'Suspended' : 'Active'}</Badge>
            {can.suspendBusiness(getCachedAdmin()?.role) && (
              <button type="button" onClick={toggleUserSuspension} disabled={busy} className="rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] px-3 py-1.5 text-[12px] font-semibold text-[#1C1C1E] hover:bg-[#E5E5EA] disabled:opacity-50">
                {isSuspended ? 'Unsuspend user' : 'Suspend user'}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <UserMetric icon={Globe2} label="Websites" value={data.websiteCount.toLocaleString('en-IN')} tone="bg-[#5856D6]" />
        <UserMetric icon={Eye} label="Total views" value={data.totalViews.toLocaleString('en-IN')} tone="bg-[#007AFF]" />
        <UserMetric icon={Moon} label="Night mode" value={data.profile?.theme_mode === 'dark' ? 'On' : 'Off'} tone="bg-[#1C1C1E]" />
        <UserMetric icon={BarChart3} label="Live / draft" value={`${data.liveWebsiteCount} / ${data.draftWebsiteCount}`} tone="bg-[#34C759]" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <section className={`${PANEL} p-4`}>
          <h2 className="mb-2 text-[16px] font-bold text-[#1C1C1E]">User details</h2>
          <UserDetailRow icon={UsersIcon} label="Display name" value={displayName} />
          <UserDetailRow icon={Mail} label="Gmail" value={account.email || data.profile?.email || ''} tone="bg-[#5856D6]" />
          <UserDetailRow icon={Phone} label="Phone number" value={account.phone || data.profile?.phone || ''} tone="bg-[#34C759]" />
          <UserDetailRow icon={ShieldCheck} label="Plan" value={data.profile?.plan || 'Free'} tone="bg-[#FF9500]" />
          <UserDetailRow icon={Globe2} label="Joined" value={fmtDate(account.created_at)} tone="bg-[#AF52DE]" />
          {data.lastActivityAt && <UserDetailRow icon={BarChart3} label="Last activity" value={fmtDate(data.lastActivityAt)} tone="bg-[#30B0C7]" />}
        </section>
        <section className={`${PANEL} overflow-hidden`}>
          <div className="border-b border-[#E5E5EA] p-4"><h2 className="text-[16px] font-bold text-[#1C1C1E]">Websites created</h2><p className="mt-0.5 text-[12px] text-[#6B7280]">All LinkOS websites owned by this user.</p></div>
          {data.websites.length === 0 ? <p className="p-8 text-center text-[13px] text-[#6B7280]">No websites created yet.</p> : <div className="divide-y divide-[#E5E5EA]">{data.websites.map((site) => <div key={site.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5"><div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate text-[13px] font-semibold text-[#1C1C1E]">{site.name || 'Untitled website'}</p>{(site.is_suspended || isSuspended) && <Badge tone="red">Suspended</Badge>}</div><p className="truncate text-[11px] text-[#6B7280]">/{site.slug} · {site.status === 'live' ? 'Live' : 'Draft'} · {fmtDate(site.updated_at)}</p></div><span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#007AFF]"><Eye className="h-3.5 w-3.5" /> {site.views.toLocaleString('en-IN')} views</span></div>)}</div>}
        </section>
      </div>
    </div>
  );
};

export const AdminUsersPage: React.FC = () => {
  const { data: accounts, error, mutate } = useSWR('admin-users', fetchUserAccounts, { refreshInterval: 60_000 });
  const { data: admins } = useSWR<AdminRow[]>('admin-admins', fetchAdmins, { refreshInterval: 60_000 });
  const [q, setQ] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const list = accounts ?? [];
    const needle = q.trim().toLowerCase();
    return needle
      ? list.filter(
          (r) =>
            r.display_name?.toLowerCase().includes(needle) ||
            r.email?.toLowerCase().includes(needle) ||
            r.username?.toLowerCase().includes(needle)
        )
      : list;
  }, [accounts, q]);

  const newThisMonth = (accounts ?? []).filter((p) => p.created_at >= monthStart).length;

  if (selectedUserId) return <AdminUserDetail userId={selectedUserId} onBack={() => setSelectedUserId(null)} />;

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Everyone with a Linkos account, including business owners."
        actions={<SearchInput value={q} onChange={setQ} label="Search users" placeholder="Search name, email..." />}
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-5">
        {([
          { label: 'Total Users', value: accounts?.length ?? 0, icon: UsersIcon, color: 'blue' as IosIconColor },
          { label: 'New This Month', value: newThisMonth, icon: ShieldCheck, color: 'green' as IosIconColor },
          { label: 'Admins', value: admins?.length ?? 0, icon: ShieldOff, color: 'purple' as IosIconColor },
        ] as const).map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'down'}
            distance={28}
            delay={idx * 0.05}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className={`${PANEL} p-4 flex items-center gap-3 h-full`}>
              <IosIcon icon={icon} color={color} size="feature" />
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{label}</p>
                <p className="text-[20px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState />
        ) : !accounts ? (
          <LoadingRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState title="No users found" sub={q ? 'Try a different search.' : 'No signups yet.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>#</th>
                  <th className={TH}>User</th>
                  <th className={TH}>Email</th>
                  <th className={TH}>Plan</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Joined</th>
                  <th className={TH}>Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {rows.map((r, i) => (
                  <tr key={r.user_id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{i + 1}</td>
                    <td className={TD}>
                      <div className="flex items-center gap-2.5">
                        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#007AFF]/12 text-[12px] font-semibold text-[#007AFF]">
                          {initials(r.display_name || r.email)}
                          {r.avatar_url && <img src={r.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                        </span>
                        <span className="font-semibold text-[#1C1C1E]">{r.display_name || r.username || '—'}</span>
                      </div>
                    </td>
                    <td className={`${TD} text-[#6B7280]`}>{r.email || '—'}</td>
                    <td className={TD}><Badge tone={r.role === 'user' ? 'slate' : 'purple'}>{r.role || 'user'}</Badge></td>
                    <td className={TD}><Badge tone={r.is_suspended ? 'red' : 'green'}>{r.is_suspended ? 'Suspended' : 'Active'}</Badge></td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(r.created_at)}</td>
                    <td className={TD}>
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(r.user_id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#007AFF]/10 px-3 py-1 text-[12px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/18"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>
      {/* keep mutate referenced for future refresh actions */}
      <span className="sr-only" onClick={() => mutate()} />
    </div>
  );
};

/* ---------- Businesses ---------- */

export const AdminBusinessesPage: React.FC = () => {
  const { data: profiles, error, mutate } = useSWR('admin-businesses-full', fetchProfiles, { refreshInterval: 60_000 });
  const { data: websites, mutate: mutateWebsites } = useSWR('admin-businesses-websites', fetchWebsites, { refreshInterval: 60_000 });
  const { data: admins } = useSWR<AdminRow[]>('admin-admins', fetchAdmins, { refreshInterval: 60_000 });
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [suspendTargetId, setSuspendTargetId] = useState<string | null>(null);
  // Support role gets read-only preview access (no suspend/verify actions).
  const canModerate = can.suspendBusiness(getCachedAdmin()?.role);

  const adminEmailSet = useMemo(() => {
    return new Set(
      (admins ?? [])
        .filter((a) => a.is_active !== false && a.email)
        .map((a) => a.email!.trim().toLowerCase()),
    );
  }, [admins]);

  const rows = useMemo(() => {
    const list = profiles ?? [];
    const needle = q.trim().toLowerCase();
    return needle
      ? list.filter(
          (r) =>
            r.business_name?.toLowerCase().includes(needle) ||
            r.category?.toLowerCase().includes(needle) ||
            r.username?.toLowerCase().includes(needle) ||
            r.email?.toLowerCase().includes(needle),
        )
      : list;
  }, [profiles, q]);

  const websitesByOwner = useMemo(() => {
    const grouped = new Map<string, WebsiteRow[]>();
    (websites ?? []).forEach((site) => {
      const current = grouped.get(site.owner_id) ?? [];
      current.push(site);
      grouped.set(site.owner_id, current);
    });
    return grouped;
  }, [websites]);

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
        subtitle="All business pages registered on Linkos."
        actions={<SearchInput value={q} onChange={setQ} label="Search businesses" placeholder="Search business, category..." />}
      />

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState />
        ) : !profiles ? (
          <LoadingRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState title="No businesses found" sub={q ? 'Try a different search.' : 'No businesses registered yet.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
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
                  const isAdminOwner = Boolean(r.email && adminEmailSet.has(r.email.trim().toLowerCase()));
                  const hasAnySuspension = Boolean(r.is_suspended || summary.suspendedWebsites > 0);
                  return (
                    <tr key={r.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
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
                        <Badge tone={planTone(r.plan)}>{(r.plan || 'Free').toLowerCase() === 'free' ? 'Free' : r.plan}</Badge>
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
                                      Suspended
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
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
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
                              className={`px-2.5 py-1.5 rounded-lg text-[13px] font-medium disabled:opacity-50 transition-colors ${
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
        )}
        </div>
      </ScrollReveal>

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
