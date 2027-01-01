import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { BarChart3, MousePointerClick, Eye, UserPlus, UserX, ShieldCheck, Power, Loader2, Check, ChevronRight } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PageHeader, EmptyState, LoadingRows, ErrorState, PANEL, TH, TD } from './AdminShared';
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
import { ServerLoadMeterCard } from '../../components/admin/ServerLoadMeterCard';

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

interface IosToggleProps {
  checked: boolean;
  disabled?: boolean;
  busy?: boolean;
  label: string;
  tone?: 'green' | 'red' | 'blue';
  onToggle: () => void;
}

const IosToggle: React.FC<IosToggleProps> = ({
  checked,
  disabled = false,
  busy = false,
  label,
  tone = 'green',
  onToggle,
}) => {
  const activeBg =
    tone === 'red'
      ? 'bg-[#DC2626] dark:bg-[#FF453A]'
      : tone === 'blue'
        ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
        : 'bg-[#16A34A] dark:bg-[#30D158]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled || busy}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/45 dark:focus-visible:ring-[#0A84FF]/60 ${
        checked ? activeBg : 'bg-[#D1D1D6] dark:bg-[#3A3A3C]'
      }`}
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
        aria-hidden="true"
      >
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#525252]" />}
      </span>
    </button>
  );
};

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
      const { error: updateError } = await supabase.rpc('set_maintenance_mode', {
        p_enabled: nextMode,
      });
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

  const pendingInvites = invites?.filter((v) => v.status === 'pending').length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Live traffic, access controls, feature flags, and team permissions"
      />

      {/* Quiet metadata summary bar */}
      <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#1C1C1E] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.07]">
        <div className="px-5 py-3.5">
          <p className="text-[12px] text-[#66666B] dark:text-[#8E8E93]">Version</p>
          <p className="mt-0.5 text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7] tabular-nums">
            Linkos Admin 1.0.0
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[12px] text-[#66666B] dark:text-[#8E8E93]">Support contact</p>
          <p className="mt-0.5 text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7] truncate">
            support@linkos.app
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[12px] text-[#66666B] dark:text-[#8E8E93]">Admin accounts</p>
          <p className="mt-0.5 text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7] tabular-nums">
            {accounts?.length ?? 0}
            {pendingInvites > 0 ? ` · ${pendingInvites} pending` : ''}
          </p>
        </div>
      </div>

      {/* Real-time traffic telemetry */}
      <ServerLoadMeterCard canConfigureThreshold />

      {/* Access control grouped settings */}
      <section aria-labelledby="settings-access-heading" className="space-y-2">
        <h2
          id="settings-access-heading"
          className="px-1 text-[13px] font-medium text-[#66666B] dark:text-[#8E8E93]"
        >
          Access control
        </h2>
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#1C1C1E] divide-y divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden">
          {/* Maintenance mode row */}
          <div className="px-5 py-4 sm:px-6 flex items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <Power
                className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${
                  maintenance?.maintenance_mode
                    ? 'text-[#DC2626] dark:text-[#FF453A]'
                    : 'text-[#737373] dark:text-[#8E8E93]'
                }`}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7]">
                    Maintenance mode
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                      maintenance?.maintenance_mode
                        ? 'text-[#B91C1C] dark:text-[#FF6961]'
                        : 'text-[#66666B] dark:text-[#8E8E93]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        maintenance?.maintenance_mode
                          ? 'bg-[#DC2626] dark:bg-[#FF453A]'
                          : 'bg-[#A1A1AA] dark:bg-[#636366]'
                      }`}
                      aria-hidden="true"
                    />
                    {maintenance?.maintenance_mode ? 'Active' : 'Off'}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-[#66666B] dark:text-[#8E8E93] leading-[1.45] max-w-xl">
                  Shows the maintenance screen to visitors. Admins keep full access.
                </p>
                {maintenanceError && (
                  <p className="mt-1 text-[12px] text-[#DC2626] dark:text-[#FF6961]">
                    Could not load current status.
                  </p>
                )}
              </div>
            </div>
            <IosToggle
              checked={Boolean(maintenance?.maintenance_mode)}
              disabled={!maintenance || Boolean(maintenanceError)}
              busy={maintenanceBusy}
              tone="red"
              label="Toggle maintenance mode"
              onToggle={() => void toggleMaintenance()}
            />
          </div>

          {/* New user signups row + inline notice */}
          <div className="px-5 py-4 sm:px-6 space-y-3.5">
            <div className="flex items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                {maintenance?.allow_new_signups === false ? (
                  <UserX
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#DC2626] dark:text-[#FF453A]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                ) : (
                  <UserPlus
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#737373] dark:text-[#8E8E93]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7]">
                      New user signups
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                        maintenance?.allow_new_signups === false
                          ? 'text-[#B91C1C] dark:text-[#FF6961]'
                          : 'text-[#15803D] dark:text-[#30D158]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          maintenance?.allow_new_signups === false
                            ? 'bg-[#DC2626] dark:bg-[#FF453A]'
                            : 'bg-[#16A34A] dark:bg-[#30D158]'
                        }`}
                        aria-hidden="true"
                      />
                      {maintenance?.allow_new_signups === false ? 'Paused' : 'Open'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#66666B] dark:text-[#8E8E93] leading-[1.45] max-w-xl">
                    Allow new visitors to create accounts. Existing users can always sign in.
                  </p>
                </div>
              </div>
              <IosToggle
                checked={maintenance?.allow_new_signups !== false}
                disabled={!maintenance || Boolean(maintenanceError)}
                busy={signupBusy}
                tone="green"
                label="Toggle new user signups"
                onToggle={() => void toggleNewSignups()}
              />
            </div>

            <div className="sm:pl-[30px] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <label htmlFor="signups-closed-msg" className="sr-only">
                Message shown when new signups are paused
              </label>
              <input
                id="signups-closed-msg"
                type="text"
                maxLength={220}
                value={effectiveSignupMessage}
                onChange={(e) => setSignupMsgDraft(e.target.value)}
                placeholder={DEFAULT_SIGNUPS_CLOSED_MESSAGE}
                className="flex-1 h-9 px-3 rounded-[10px] border border-black/[0.09] dark:border-white/[0.11] bg-[#FAFAFA] dark:bg-[#2C2C2E] text-[13px] text-[#171717] dark:text-[#F5F5F7] placeholder:text-[#737373] dark:placeholder:text-[#8E8E93] outline-none focus:bg-white dark:focus:bg-[#1C1C1E] focus:border-[#007AFF] dark:focus:border-[#0A84FF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
              />
              <button
                type="button"
                onClick={() => void saveSignupMessage()}
                disabled={!maintenance || signupBusy}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[10px] border border-black/[0.09] dark:border-white/[0.11] bg-white dark:bg-[#2C2C2E] hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] text-[13px] font-medium text-[#171717] dark:text-[#F5F5F7] active:scale-[0.97] transition-[color,background-color,transform] cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/45 dark:focus-visible:ring-[#0A84FF]/60"
              >
                <Check className="w-3.5 h-3.5 text-[#525252] dark:text-[#A1A1A6]" strokeWidth={1.8} aria-hidden="true" />
                <span>Save notice</span>
              </button>
            </div>

            {signupStatusNote && (
              <p
                role="status"
                aria-live="polite"
                className={`sm:pl-[30px] text-[12px] font-medium ${
                  signupStatusNote.tone === 'ok'
                    ? 'text-[#15803D] dark:text-[#30D158]'
                    : 'text-[#B91C1C] dark:text-[#FF6961]'
                }`}
              >
                {signupStatusNote.text}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Feature flags grouped settings */}
      <section aria-labelledby="settings-flags-heading" className="space-y-2">
        <div className="px-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="settings-flags-heading"
            className="text-[13px] font-medium text-[#66666B] dark:text-[#8E8E93]"
          >
            Feature flags
          </h2>
          <span className="text-[12px] text-[#737373] dark:text-[#8E8E93]">
            Changes apply live without redeploying
          </span>
        </div>
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#1C1C1E] divide-y divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden">
          {(Object.keys(FEATURE_FLAG_LABELS) as FeatureFlagKey[]).map((key) => {
            const enabled = featureFlags[key] ?? true;
            const busy = flagBusyKey === key;
            return (
              <div
                key={key}
                className="px-5 py-3.5 sm:px-6 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7]">
                    {FEATURE_FLAG_LABELS[key].title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#66666B] dark:text-[#8E8E93]">
                    {FEATURE_FLAG_LABELS[key].description}
                  </p>
                </div>
                <IosToggle
                  checked={enabled}
                  busy={busy}
                  tone="green"
                  label={`Toggle ${FEATURE_FLAG_LABELS[key].title}`}
                  onToggle={() => void toggleFeatureFlag(key)}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Team & security grouped settings */}
      <section aria-labelledby="settings-team-heading" className="space-y-2">
        <h2
          id="settings-team-heading"
          className="px-1 text-[13px] font-medium text-[#66666B] dark:text-[#8E8E93]"
        >
          Team &amp; security
        </h2>
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#1C1C1E] divide-y divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden">
          <div className="px-5 py-4 sm:px-6 flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#737373] dark:text-[#8E8E93]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7]">
                Role-based access control
              </p>
              <p className="mt-0.5 text-[13px] text-[#66666B] dark:text-[#8E8E93] leading-[1.45]">
                Owner, Admin, and Support permissions are verified on the server before unlocking billing, user management, or system settings.
              </p>
            </div>
          </div>

          <Link
            to="/admin/manage-admins"
            className="px-5 py-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-[#FAFAFA] dark:hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]/45 dark:focus-visible:ring-[#0A84FF]/60"
          >
            <div className="flex items-start gap-3 min-w-0">
              <UserPlus
                className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#737373] dark:text-[#8E8E93]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-[#171717] dark:text-[#F5F5F7]">
                  Admin accounts &amp; invites
                </p>
                <p className="mt-0.5 text-[13px] text-[#66666B] dark:text-[#8E8E93] tabular-nums">
                  {error
                    ? 'Manage owner, admin, and support team members'
                    : `${accounts?.length ?? 0} active · ${pendingInvites} pending ${pendingInvites === 1 ? 'invite' : 'invites'}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 text-[13px] font-medium text-[#0066D6] dark:text-[#409CFF]">
              <span>Manage</span>
              <ChevronRight className="w-4 h-4 text-[#8E8E93]" strokeWidth={1.75} aria-hidden="true" />
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
};
