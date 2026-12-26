import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { BarChart3, MousePointerClick, Eye, Settings as SettingsIcon, UserPlus, UserX, ShieldCheck, Power, Loader2, Check } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PageHeader, Badge, EmptyState, LoadingRows, ErrorState, PANEL, TH, TD, fmtDate } from './AdminShared';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { fetchMaintenanceSettings, type MaintenanceSettings } from '../../lib/maintenance';
import {
  FEATURE_FLAG_LABELS,
  saveFeatureFlags,
  useFeatureFlags,
  type FeatureFlagKey,
} from '../../lib/featureFlags';
import { DEFAULT_SIGNUPS_CLOSED_MESSAGE } from '../../lib/aboutTeam';
import { iosToast } from '../../lib/iosToastStore';

/* ---------- Analytics ---------- */

interface EventRow {
  id: string;
  event_type: string | null;
  created_at: string;
}

async function fetchEvents(): Promise<EventRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('analytics_events')
    .select('id, event_type, created_at')
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []) as EventRow[];
}

export const AdminAnalyticsPage: React.FC = () => {
  const { data: events, error } = useSWR('admin-analytics-events', fetchEvents, { refreshInterval: 60_000 });
  const [windowDays, setWindowDays] = useState<'7' | '14'>('14');

  const { byDay, views, clicks } = useMemo(() => {
    const list = events ?? [];
    const totalDays = windowDays === '7' ? 7 : 14;
    const days: Record<string, number> = {};
    let v = 0;
    let c = 0;
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days[d.toISOString().slice(0, 10)] = 0;
    }
    for (const e of list) {
      const key = e.created_at?.slice(0, 10);
      if (key && key in days) days[key] += 1;
      const t = (e.event_type || '').toLowerCase();
      if (t.includes('view')) v += 1;
      if (t.includes('click')) c += 1;
    }
    return {
      byDay: Object.entries(days).map(([date, count]) => ({
        date: new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        events: count,
      })),
      views: v,
      clicks: c,
    };
  }, [events, windowDays]);

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle={`Platform-wide visitor events from the last ${windowDays} days.`}
        actions={
          <SegmentedControl
            label="Analytics time window"
            value={windowDays}
            onChange={(v) => setWindowDays(v === '7' ? '7' : '14')}
            size="sm"
          >
            <SegmentedControlItem value="7" label="7 Days" />
            <SegmentedControlItem value="14" label="14 Days" />
          </SegmentedControl>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-5">
        {([
          { label: 'Total Events', value: events?.length ?? 0, icon: BarChart3, color: 'orange' as IosIconColor },
          { label: 'Page Views', value: views, icon: Eye, color: 'blue' as IosIconColor },
          { label: 'Link Clicks', value: clicks, icon: MousePointerClick, color: 'purple' as IosIconColor },
        ] as const).map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'down'}
            distance={28}
            delay={idx * 0.05}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className={`${PANEL} p-4 h-full`}>
              <IosIcon icon={icon} color={color} size="feature" />
              <p className="mt-2.5 text-[22px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">{value.toLocaleString('en-IN')}</p>
              <p className="text-[13px] font-medium text-[#6B7280]">{label}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-4 mb-5">
        <ScrollReveal direction="left" distance={32} amount={0.08} margin="0px 0px 0px 0px">
          <div className={`${PANEL} p-4 h-full`}>
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-3">Events per day</p>
            <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={byDay} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="evtGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#007AFF" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#007AFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#6B7280', fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 13, color: '#1C1C1E' }}
                  labelStyle={{ color: '#6B7280' }}
                />
                <Area type="monotone" dataKey="events" stroke="#007AFF" strokeWidth={2.5} fill="url(#evtGrad)" />
              </AreaChart>
            </ResponsiveContainer>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="right" distance={32} delay={0.06} amount={0.08} margin="0px 0px 0px 0px">
          <div className={`${PANEL} p-4 flex flex-col justify-between h-full`}>
            <HairlineAccent
              figure="plot"
              intensity={0.6}
              play
              surface="white"
              showReadout
              caption="Event stream pulse"
              label="Platform analytics telemetry diagram"
            />
            <p className="mt-2 text-[12px] text-[#6B7280] leading-[1.45]">
              Real-time page impressions and click actions across all websites.
            </p>
          </div>
        </ScrollReveal>
      </div>

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Recent Events</p>
        </div>
        {error ? (
          <ErrorState />
        ) : !events ? (
          <LoadingRows rows={5} />
        ) : events.length === 0 ? (
          <EmptyState title="No events yet" sub="Visitor activity will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Event</th>
                  <th className={TH}>Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {events.slice(0, 15).map((e) => (
                  <tr key={e.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#1C1C1E] capitalize`}>{(e.event_type || 'event').replace(/_/g, ' ')}</td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{new Date(e.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};

/* ---------- Settings ---------- */

interface AdminAccount {
  id: string;
  email: string | null;
  role: string | null;
  is_active: boolean | null;
  created_at: string;
}

interface AdminInvite {
  id: string;
  email: string | null;
  role: string | null;
  status: string | null;
  created_at: string;
}

async function fetchAdminAccounts(): Promise<AdminAccount[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.from('admins').select('id, email, role, is_active, created_at');
  if (error) throw error;
  return (data ?? []) as AdminAccount[];
}

async function fetchInvites(): Promise<AdminInvite[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('admin_invites')
    .select('id, email, role, status, created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as AdminInvite[];
}

export const AdminSettingsPage: React.FC = () => {
  const { data: accounts, error } = useSWR('admin-accounts', fetchAdminAccounts);
  const { data: invites } = useSWR<AdminInvite[]>('admin-invites', fetchInvites);
  const { data: maintenance, error: maintenanceError, mutate: refreshMaintenance } = useSWR<MaintenanceSettings>(
    'system-maintenance',
    fetchMaintenanceSettings,
  );
  const [maintenanceBusy, setMaintenanceBusy] = useState(false);
  const [signupBusy, setSignupBusy] = useState(false);
  const [signupMsgDraft, setSignupMsgDraft] = useState<string | null>(null);
  const [signupStatusNote, setSignupStatusNote] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const { flags: featureFlags, mutate: mutateFeatureFlags } = useFeatureFlags();
  const [flagBusyKey, setFlagBusyKey] = useState<FeatureFlagKey | null>(null);

  const toggleFeatureFlag = async (key: FeatureFlagKey) => {
    setFlagBusyKey(key);
    try {
      const next = { ...featureFlags, [key]: !featureFlags[key] };
      await saveFeatureFlags(next);
      await mutateFeatureFlags();
      iosToast.success(
        `${FEATURE_FLAG_LABELS[key].title} ${next[key] ? 'Enabled' : 'Disabled'}`,
        next[key] ? 'Feature is now live.' : 'Feature has been turned off.',
      );
    } catch (err) {
      iosToast.error('Feature Flag Error', err instanceof Error ? err.message : 'Failed to update flag.');
    } finally {
      setFlagBusyKey(null);
    }
  };

  const effectiveSignupMessage =
    signupMsgDraft ?? maintenance?.signups_closed_message ?? DEFAULT_SIGNUPS_CLOSED_MESSAGE;

  const toggleMaintenance = async () => {
    if (!supabase || !maintenance) return;
    setMaintenanceBusy(true);
    const nextMode = !maintenance.maintenance_mode;
    try {
      const { error: updateError } = await supabase
        .from('system_settings')
        .update({ maintenance_mode: nextMode, updated_at: new Date().toISOString() })
        .eq('id', 'global');
      if (updateError) throw updateError;
      await refreshMaintenance();
      if (nextMode) {
        iosToast.warning('Maintenance Mode On', 'Public visitors now see the maintenance page.');
      } else {
        iosToast.published('Platform Live', 'Maintenance mode turned off.');
      }
    } catch {
      iosToast.error('Update Failed', 'Could not toggle maintenance mode.');
    } finally {
      setMaintenanceBusy(false);
    }
  };

  const toggleNewSignups = async () => {
    if (!supabase || !maintenance) return;
    setSignupBusy(true);
    setSignupStatusNote(null);
    const nextAllowed = !maintenance.allow_new_signups;
    try {
      const { error: updateError } = await supabase
        .from('system_settings')
        .update({
          allow_new_signups: nextAllowed,
          signups_closed_message: effectiveSignupMessage.trim() || DEFAULT_SIGNUPS_CLOSED_MESSAGE,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 'global');
      if (updateError) throw updateError;
      await refreshMaintenance();
      setSignupStatusNote({
        tone: 'ok',
        text: nextAllowed
          ? 'New account signups are now open.'
          : 'New account signups are now paused. Existing users can still log in.',
      });
      if (nextAllowed) {
        iosToast.published('Signups Reopened', 'New users can now register.');
      } else {
        iosToast.warning('Signups Paused', 'Existing users can still sign in.');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not update signup setting. Please try again.';
      setSignupStatusNote({ tone: 'err', text: msg });
      iosToast.error('Update Failed', msg);
    } finally {
      setSignupBusy(false);
    }
  };

  const saveSignupMessage = async () => {
    if (!supabase || !maintenance) return;
    setSignupBusy(true);
    setSignupStatusNote(null);
    try {
      const cleaned = effectiveSignupMessage.trim() || DEFAULT_SIGNUPS_CLOSED_MESSAGE;
      const { error: updateError } = await supabase
        .from('system_settings')
        .update({
          signups_closed_message: cleaned,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 'global');
      if (updateError) throw updateError;
      setSignupMsgDraft(null);
      await refreshMaintenance();
      setSignupStatusNote({ tone: 'ok', text: 'Paused signup message saved.' });
      iosToast.saved('Message Saved', 'Paused signup notice updated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save signup message.';
      setSignupStatusNote({ tone: 'err', text: msg });
      iosToast.error('Save Failed', msg);
    } finally {
      setSignupBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Admin accounts, invites and site configuration." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        {([
          { label: 'Version', value: 'Linkos Admin v1.0.0', icon: SettingsIcon, color: 'gray' as IosIconColor },
          { label: 'Support', value: 'support@linkos.app', icon: ShieldCheck, color: 'green' as IosIconColor },
          { label: 'Admin Accounts', value: String(accounts?.length ?? 0), icon: UserPlus, color: 'purple' as IosIconColor },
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
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#6B7280]">{label}</p>
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate tabular-nums">{value}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <ScrollReveal direction="left" distance={30} amount={0.1} margin="0px 0px 0px 0px">
        <div className={`${PANEL} p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div className="flex items-start gap-3">
            <IosIcon icon={Power} color={maintenance?.maintenance_mode ? 'red' : 'green'} size="feature" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[16px] font-semibold text-[#1C1C1E]">Maintenance mode</h2>
                <Badge tone={maintenance?.maintenance_mode ? 'red' : 'green'}>
                  {maintenance?.maintenance_mode ? 'Active' : 'Off'}
                </Badge>
              </div>
              <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.5] max-w-xl">
                When active, user-facing pages show a maintenance screen. The admin panel remains available to authorized staff.
              </p>
              {maintenanceError && <p className="mt-1 text-[12px] text-[#FF3B30]">Could not load the current status.</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void toggleMaintenance()}
            disabled={!maintenance || maintenanceBusy || Boolean(maintenanceError)}
            className={`inline-flex items-center justify-center gap-2 min-h-10 px-4 rounded-xl text-[13px] font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              maintenance?.maintenance_mode ? 'bg-[#FF3B30] hover:bg-[#D70015]' : 'bg-[#34C759] hover:bg-[#248A3D]'
            }`}
          >
            {maintenanceBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {maintenance?.maintenance_mode ? 'Turn off' : 'Turn on'}
          </button>
        </div>
      </ScrollReveal>

      <ScrollReveal direction="right" distance={30} amount={0.1} margin="0px 0px 0px 0px">
        <div className={`${PANEL} p-4 sm:p-5 mb-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <IosIcon
                icon={maintenance?.allow_new_signups === false ? UserX : UserPlus}
                color={maintenance?.allow_new_signups === false ? 'red' : 'green'}
                size="feature"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[16px] font-semibold text-[#1C1C1E]">New user signups</h2>
                  <Badge tone={maintenance?.allow_new_signups === false ? 'red' : 'green'}>
                    {maintenance?.allow_new_signups === false ? 'Paused (Off)' : 'Open (On)'}
                  </Badge>
                </div>
                <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.5] max-w-xl">
                  Control whether new visitors can create accounts on Linkos. When turned off, new registrations are paused while existing users can still sign in.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void toggleNewSignups()}
              disabled={!maintenance || signupBusy || Boolean(maintenanceError)}
              className={`inline-flex items-center justify-center gap-2 min-h-10 px-4 rounded-xl text-[13px] font-semibold text-white transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                maintenance?.allow_new_signups === false
                  ? 'bg-[#34C759] hover:bg-[#248A3D]'
                  : 'bg-[#FF3B30] hover:bg-[#D70015]'
              }`}
            >
              {signupBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {maintenance?.allow_new_signups === false ? 'Turn On Signups' : 'Turn Off Signups'}
            </button>
          </div>

          <div className="pt-3 border-t border-[#E5E5EA] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <label htmlFor="signups-closed-msg" className="sr-only">
              Message shown when new signups are off
            </label>
            <input
              id="signups-closed-msg"
              type="text"
              maxLength={220}
              value={effectiveSignupMessage}
              onChange={(e) => setSignupMsgDraft(e.target.value)}
              placeholder={DEFAULT_SIGNUPS_CLOSED_MESSAGE}
              className="flex-1 h-10 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] text-[13px] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20"
            />
            <button
              type="button"
              onClick={() => void saveSignupMessage()}
              disabled={!maintenance || signupBusy}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[13px] font-semibold text-[#1C1C1E] transition-colors disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
              <span>Save Notice</span>
            </button>
          </div>

          {signupStatusNote && (
            <p
              role="status"
              className={`text-[12.5px] font-medium ${
                signupStatusNote.tone === 'ok' ? 'text-[#15803D]' : 'text-[#D70015]'
              }`}
            >
              {signupStatusNote.text}
            </p>
          )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={26} amount={0.1} margin="0px 0px 0px 0px">
        <div className={`${PANEL} p-5 mb-5 space-y-3`}>
          <div>
            <h2 className="text-[16px] font-semibold text-[#1C1C1E]">Feature Flags (Kill Switches)</h2>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              Turn individual platform features on or off in one click without redeploying.
            </p>
          </div>
          <div className="divide-y divide-[#E5E5EA]">
            {(Object.keys(FEATURE_FLAG_LABELS) as FeatureFlagKey[]).map((key) => {
              const enabled = featureFlags[key] ?? true;
              const busy = flagBusyKey === key;
              return (
                <div key={key} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-semibold text-[#1C1C1E]">{FEATURE_FLAG_LABELS[key].title}</p>
                    <p className="text-[12.5px] text-[#6B7280]">{FEATURE_FLAG_LABELS[key].description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void toggleFeatureFlag(key)}
                    className={`min-w-[84px] h-9 px-3.5 rounded-xl text-[13px] font-semibold text-white transition-colors shrink-0 disabled:opacity-50 cursor-pointer ${
                      enabled ? 'bg-[#34C759] hover:bg-[#248A3D]' : 'bg-[#8E8E93] hover:bg-[#636366]'
                    }`}
                  >
                    {busy ? 'Saving...' : enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal direction="left" distance={30} amount={0.1} margin="0px 0px 0px 0px">
        <div className={`${PANEL} p-4 mb-5 grid sm:grid-cols-[180px_1fr] gap-4 items-center`}>
          <HairlineAccent figure="vault" intensity={0.55} play surface="white" label="Security posture" />
          <div>
            <h2 className="text-[16px] font-semibold text-[#1C1C1E]">Role-based access control</h2>
            <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.5]">
              Owner, Admin, and Support permissions are verified automatically before unlocking billing, user management, or system settings.
            </p>
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden mb-5`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Admin Accounts</p>
        </div>
        {error ? (
          <ErrorState />
        ) : !accounts ? (
          <LoadingRows rows={3} />
        ) : accounts.length === 0 ? (
          <EmptyState title="No admin accounts" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Email</th>
                  <th className={TH}>Role</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Since</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {accounts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#1C1C1E]`}>{a.email || '—'}</td>
                    <td className={TD}>
                      <Badge tone={(a.role || '').toLowerCase() === 'owner' ? 'amber' : 'blue'}>{a.role || 'admin'}</Badge>
                    </td>
                    <td className={TD}>
                      <Badge tone={a.is_active ? 'green' : 'red'}>{a.is_active ? 'Active' : 'Disabled'}</Badge>
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={30} delay={0.05} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Admin Invites</p>
        </div>
        {!invites ? (
          <LoadingRows rows={2} />
        ) : invites.length === 0 ? (
          <EmptyState title="No invites yet" sub="Invited admins will be listed here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Email</th>
                  <th className={TH}>Role</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Invited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {invites.map((v) => (
                  <tr key={v.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#1C1C1E]`}>{v.email || '—'}</td>
                    <td className={`${TD} text-[#3C3C43]`}>{v.role || 'admin'}</td>
                    <td className={TD}>
                      <Badge tone={v.status === 'accepted' ? 'green' : 'amber'}>{v.status || 'pending'}</Badge>
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(v.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};
