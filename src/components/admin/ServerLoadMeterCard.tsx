import React, { useCallback, useEffect, useState } from 'react';
import useSWR, { mutate as globalMutate } from 'swr';
import {
  Activity,
  AlertTriangle,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Users,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchMaintenanceSettings, type MaintenanceSettings } from '../../lib/maintenance';
import {
  detectDeviceType,
  evaluateTrafficAlert,
  measureServerHealthAndTraffic,
  subscribeLiveTrafficSnapshot,
  type LiveTrafficSnapshot,
  type ServerHealthProbeResult,
} from '../../lib/liveTraffic';
import { iosToast } from '../../lib/iosToastStore';
import { IosIcon } from '../common/IosIcon';
import { Badge } from '../../pages/admin/AdminShared';

interface ServerLoadMeterCardProps {
  canConfigureThreshold?: boolean;
}

export const ServerLoadMeterCard: React.FC<ServerLoadMeterCardProps> = ({
  canConfigureThreshold = true,
}) => {
  const initialDevice = detectDeviceType();
  const [traffic, setTraffic] = useState<LiveTrafficSnapshot>({
    totalUsers: 1,
    uniqueUsers: 1,
    adminUsers: 1,
    publicUsers: 0,
    mobileUsers: initialDevice === 'mobile' ? 1 : 0,
    desktopUsers: initialDevice === 'desktop' ? 1 : 0,
    mobileVisitors: 0,
    desktopVisitors: 0,
    connected: false,
  });
  const [probe, setProbe] = useState<ServerHealthProbeResult | null>(null);
  const [probing, setProbing] = useState(false);
  const [thresholdDraft, setThresholdDraft] = useState<string>('');
  const [thresholdBusy, setThresholdBusy] = useState(false);

  const {
    data: maintenance,
    mutate: refreshMaintenance,
  } = useSWR<MaintenanceSettings>('system-maintenance', fetchMaintenanceSettings, {
    revalidateOnFocus: true,
  });

  useEffect(() => {
    if (maintenance?.alert_user_threshold && thresholdDraft === '') {
      setThresholdDraft(String(maintenance.alert_user_threshold));
    }
  }, [maintenance?.alert_user_threshold, thresholdDraft]);

  useEffect(() => {
    const unsubscribe = subscribeLiveTrafficSnapshot((snapshot) => {
      setTraffic(snapshot);
    });
    return unsubscribe;
  }, []);

  const runProbe = useCallback(async () => {
    setProbing(true);
    try {
      const result = await measureServerHealthAndTraffic();
      setProbe(result);
    } finally {
      setProbing(false);
    }
  }, []);

  useEffect(() => {
    void runProbe();
    const id = window.setInterval(() => {
      void runProbe();
    }, 10_000);
    return () => window.clearInterval(id);
  }, [runProbe]);

  const alertThreshold = maintenance?.alert_user_threshold ?? 100;
  const evaluation = evaluateTrafficAlert(
    traffic.totalUsers,
    alertThreshold,
    probe?.latencyMs ?? 0,
    probe?.errorRate ?? 0,
  );

  const isCritical = evaluation.status === 'critical';
  const isElevated = evaluation.status === 'elevated';
  const isMaintenanceOn = Boolean(maintenance?.maintenance_mode);

  const barColorClass = isCritical
    ? 'bg-[#FF3B30]'
    : isElevated
      ? 'bg-[#FF9500]'
      : 'bg-[#34C759]';

  const statusTone = isCritical ? 'red' : isElevated ? 'orange' : 'green';
  const statusLabel = isCritical
    ? 'Alert — Threshold Reached'
    : isElevated
      ? 'Elevated Traffic'
      : 'Normal';

  const deviceTotal = Math.max(1, traffic.mobileUsers + traffic.desktopUsers);
  const mobilePct = Math.round((traffic.mobileUsers / deviceTotal) * 100);
  const desktopPct = 100 - mobilePct;

  const handleSaveThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfigureThreshold || !isSupabaseConfigured || !supabase || !maintenance) return;
    const parsed = Number.parseInt(thresholdDraft.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100000) {
      iosToast.error('Invalid Threshold', 'Enter a whole number between 1 and 100,000.');
      return;
    }
    setThresholdBusy(true);
    try {
      const { data, error } = await supabase.rpc('set_alert_user_threshold', {
        p_threshold: parsed,
      });
      if (error) throw error;
      const saved = typeof data === 'number' ? data : parsed;
      const updated: MaintenanceSettings = { ...maintenance, alert_user_threshold: saved };
      setThresholdDraft(String(saved));
      await refreshMaintenance(updated, { revalidate: false });
      await globalMutate('system-maintenance', updated, { revalidate: false });
      iosToast.success('Alert Threshold Saved', `Red alert triggers at ${saved} active sessions.`);
    } catch (err) {
      iosToast.error(
        'Could Not Save Threshold',
        err instanceof Error ? err.message : 'Only admins can update the alert threshold.',
      );
    } finally {
      setThresholdBusy(false);
    }
  };

  const nf = new Intl.NumberFormat('en-IN');

  return (
    <section
      aria-label="Active users monitor and traffic threshold"
      className={`rounded-2xl border p-5 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
        isCritical
          ? 'bg-[#FFF5F5] dark:bg-[#2A1215] border-[#FF3B30]/45'
          : 'bg-white dark:bg-[#1C1C1E] border-[#E5E5EA] dark:border-[#2C2C2E]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <IosIcon
            icon={isCritical ? AlertTriangle : Users}
            color={isCritical ? 'red' : isElevated ? 'orange' : 'green'}
            size="feature"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-white">
                Active Users &amp; Live Traffic
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  traffic.connected
                    ? 'border-[#34C759]/30 bg-[#34C759]/12 text-[#15803D] dark:text-[#30D158]'
                    : 'border-[#FF9500]/30 bg-[#FF9500]/12 text-[#C96900] dark:text-[#FF9F0A]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    traffic.connected ? 'animate-pulse bg-[#34C759]' : 'bg-[#FF9500]'
                  }`}
                  aria-hidden="true"
                />
                {traffic.connected ? 'Live' : 'Connecting'}
              </span>
              <Badge tone={statusTone}>{statusLabel}</Badge>
            </div>
            <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#98989D]">
              Real-time online users across Phone &amp; Desktop (Supabase Realtime Presence), recent auth RPC requests, and API probe latency.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void runProbe()}
          disabled={probing}
          aria-label="Refresh traffic metrics"
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] dark:border-[#38383A] bg-white dark:bg-[#2C2C2E] text-[12px] font-semibold text-[#1C1C1E] dark:text-white hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Real-time Phone vs Desktop breakdown */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <IosIcon icon={Smartphone} color="purple" size="row" />
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#98989D]">
                Phone (Mobile) Online
              </p>
              <p className="text-[22px] font-bold tracking-tight tabular-nums leading-tight text-[#1C1C1E] dark:text-white">
                {nf.format(traffic.mobileUsers)}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="inline-flex rounded-full bg-[#AF52DE]/12 dark:bg-[#BF5AF2]/20 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#8944AB] dark:text-[#D8B4FE]">
              {mobilePct}%
            </span>
            <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#98989D] tabular-nums">
              {nf.format(traffic.mobileVisitors)} {traffic.mobileVisitors === 1 ? 'visitor' : 'visitors'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <IosIcon icon={Monitor} color="blue" size="row" />
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#98989D]">
                Desktop Online
              </p>
              <p className="text-[22px] font-bold tracking-tight tabular-nums leading-tight text-[#1C1C1E] dark:text-white">
                {nf.format(traffic.desktopUsers)}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="inline-flex rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#007AFF] dark:text-[#60A5FA]">
              {desktopPct}%
            </span>
            <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#98989D] tabular-nums">
              {nf.format(traffic.desktopVisitors)} {traffic.desktopVisitors === 1 ? 'visitor' : 'visitors'}
            </p>
          </div>
        </div>
      </div>

      {/* Active sessions vs configurable threshold bar */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] mb-1.5">
          <span className="font-medium text-[#3C3C43] dark:text-[#AEAEB2]">
            Active Sessions vs. Red Alert Threshold ({nf.format(traffic.totalUsers)} / {nf.format(alertThreshold)})
          </span>
          <span
            className={`font-bold tabular-nums ${
              isCritical
                ? 'text-[#FF3B30]'
                : isElevated
                  ? 'text-[#FF9500]'
                  : 'text-[#15803D] dark:text-[#34C759]'
            }`}
          >
            {evaluation.percentOfThreshold}% · {evaluation.reason}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Active sessions relative to alert threshold"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={evaluation.percentOfThreshold}
          className="h-3 w-full overflow-hidden rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E]"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
            style={{ width: `${evaluation.percentOfThreshold}%` }}
          />
        </div>
      </div>

      {/* Real metrics row */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D]">
            <Users className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
            <span>Active Users (Live Tabs)</span>
          </div>
          <p className="mt-1 text-[20px] font-bold tracking-tight tabular-nums text-[#1C1C1E] dark:text-white">
            {nf.format(traffic.totalUsers)}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#98989D]">
            {nf.format(traffic.publicUsers)} visitors · {nf.format(traffic.adminUsers)} admins · {nf.format(traffic.uniqueUsers)} unique
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D]">
            <Activity className="w-3.5 h-3.5 text-[#30B0C7]" aria-hidden="true" />
            <span>Auth Requests &amp; Latency</span>
          </div>
          <p className="mt-1 text-[20px] font-bold tracking-tight tabular-nums text-[#1C1C1E] dark:text-white">
            {probe?.stats ? `${nf.format(probe.stats.requestsLast60s)} / min` : '—'}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#98989D]">
            {probe?.stats ? `${nf.format(probe.stats.requestsLast10m)} in 10m · ${probe.stats.activeBlockedClients} blocked · ` : ''}
            {probe ? `${nf.format(probe.latencyMs)} ms probe` : 'Probing...'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D]">
            <ShieldAlert
              className={`w-3.5 h-3.5 ${isMaintenanceOn ? 'text-[#FF3B30]' : 'text-[#34C759]'}`}
              aria-hidden="true"
            />
            <span>Public Access State</span>
          </div>
          <p
            className={`mt-1 text-[16px] font-bold tracking-tight ${
              isMaintenanceOn ? 'text-[#FF3B30]' : 'text-[#15803D] dark:text-[#34C759]'
            }`}
          >
            {isMaintenanceOn ? 'Locked (Admin Only)' : 'Open (All Users)'}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#98989D]">
            {isMaintenanceOn
              ? 'Controlled by Maintenance Mode below'
              : 'Normal user & visitor traffic allowed'}
          </p>
        </div>
      </div>

      {/* Admin-configurable Red Alert Threshold */}
      {canConfigureThreshold && (
        <form
          onSubmit={handleSaveThreshold}
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-3.5 py-2.5"
        >
          <label
            htmlFor="alert-user-threshold-input"
            className="text-[12px] font-medium text-[#3C3C43] dark:text-[#AEAEB2]"
          >
            Red Alert Threshold (Active Users):
          </label>
          <div className="flex items-center gap-2">
            <input
              id="alert-user-threshold-input"
              type="number"
              min={1}
              max={100000}
              value={thresholdDraft}
              onChange={(e) => setThresholdDraft(e.target.value)}
              className="h-8 w-24 rounded-lg border border-[#D1D1D6] dark:border-[#38383A] bg-white dark:bg-[#1C1C1E] px-2.5 text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-white"
            />
            <button
              type="submit"
              disabled={thresholdBusy || !maintenance}
              className="h-8 px-3 rounded-lg bg-[#007AFF] hover:bg-[#0066D6] text-white text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {thresholdBusy ? 'Saving...' : 'Save Threshold'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
