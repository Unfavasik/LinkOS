import React, { useCallback, useEffect, useState } from 'react';
import useSWR, { mutate as globalMutate } from 'swr';
import { Monitor, RefreshCw, Smartphone } from 'lucide-react';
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

  const { data: maintenance, mutate: refreshMaintenance } = useSWR<MaintenanceSettings>(
    'system-maintenance',
    fetchMaintenanceSettings,
    { revalidateOnFocus: true },
  );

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

  const statusDotClass = isCritical
    ? 'bg-[#DC2626] dark:bg-[#FF453A]'
    : !traffic.connected
      ? 'bg-[#D97706] dark:bg-[#FF9F0A]'
      : isElevated
        ? 'bg-[#D97706] dark:bg-[#FF9F0A]'
        : 'bg-[#16A34A] dark:bg-[#30D158]';

  const statusText = !traffic.connected
    ? 'Connecting'
    : isCritical
      ? 'Alert'
      : isElevated
        ? 'Elevated'
        : 'Live';

  const statusTextClass = isCritical
    ? 'text-[#B91C1C] dark:text-[#FF6961]'
    : !traffic.connected || isElevated
      ? 'text-[#B45309] dark:text-[#FFD60A]'
      : 'text-[#15803D] dark:text-[#30D158]';

  const capacityBarClass = isCritical
    ? 'bg-[#DC2626] dark:bg-[#FF453A]'
    : isElevated
      ? 'bg-[#D97706] dark:bg-[#FF9F0A]'
      : 'bg-[#171717] dark:bg-[#E5E5EA]';

  const deviceTotal = Math.max(1, traffic.mobileUsers + traffic.desktopUsers);
  const mobilePct = Math.round((traffic.mobileUsers / deviceTotal) * 100);
  const desktopPct = 100 - mobilePct;

  const handleSaveThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfigureThreshold || !isSupabaseConfigured || !supabase || !maintenance) return;
    const parsed = Number.parseInt(thresholdDraft.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100000) {
      iosToast.error('Invalid threshold', 'Enter a whole number between 1 and 100,000.');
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
      iosToast.success('Threshold saved', `Alert triggers at ${saved} active sessions.`);
    } catch (err) {
      iosToast.error(
        'Could not save threshold',
        err instanceof Error ? err.message : 'Only admins can update the alert threshold.',
      );
    } finally {
      setThresholdBusy(false);
    }
  };

  const nf = new Intl.NumberFormat('en-IN');

  return (
    <section
      aria-label="Live traffic and device presence"
      className={`rounded-2xl border bg-white dark:bg-[#1C1C1E] overflow-hidden transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none ${
        isCritical
          ? 'border-[#DC2626]/35 dark:border-[#FF453A]/40'
          : 'border-black/[0.08] dark:border-white/[0.09]'
      }`}
    >
      {/* Header */}
      <div className="px-5 py-4 sm:px-6 flex items-center justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07]">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#171717] dark:text-[#F5F5F7]">
              Live traffic
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${statusTextClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} aria-hidden="true" />
              {statusText}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#66666B] dark:text-[#8E8E93]">
            Signed-in users &amp; admins synced live (public pages stay off WebSockets for scale)
          </p>
        </div>

        <button
          type="button"
          onClick={() => void runProbe()}
          disabled={probing}
          aria-label="Refresh traffic metrics"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] border border-black/[0.08] dark:border-white/[0.1] bg-[#FAFAFA] dark:bg-[#2C2C2E] text-[12px] font-medium text-[#171717] dark:text-[#F5F5F7] hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] active:scale-[0.97] transition-[color,background-color,transform] cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/45 dark:focus-visible:ring-[#0A84FF]/60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#525252] dark:text-[#A1A1A6] ${probing ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Hero Telemetry Moment: Active count + Phone vs Desktop split */}
      <div className="px-5 py-5 sm:px-6 space-y-5">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
          aria-live="polite"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#66666B] dark:text-[#8E8E93]">
              Active tabs online
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[36px] font-medium tracking-[-0.03em] leading-none tabular-nums text-[#171717] dark:text-[#F5F5F7]">
                {nf.format(traffic.totalUsers)}
              </span>
              <span className="text-[13px] text-[#66666B] dark:text-[#8E8E93] tabular-nums">
                {nf.format(traffic.uniqueUsers)} unique · {nf.format(traffic.publicUsers)} visitors · {nf.format(traffic.adminUsers)} {traffic.adminUsers === 1 ? 'admin' : 'admins'}
              </span>
            </div>
          </div>

          <div className="flex items-stretch gap-6 sm:gap-8 shrink-0">
            <div className="min-w-[104px]">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#525252] dark:text-[#A1A1A6]">
                <span className="h-2 w-2 rounded-full bg-[#007AFF] dark:bg-[#0A84FF]" aria-hidden="true" />
                <Smartphone className="w-3.5 h-3.5 text-[#737373] dark:text-[#8E8E93]" strokeWidth={1.6} aria-hidden="true" />
                <span>Phone</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[24px] font-medium tracking-[-0.02em] leading-none tabular-nums text-[#171717] dark:text-[#F5F5F7]">
                  {nf.format(traffic.mobileUsers)}
                </span>
                <span className="text-[12px] font-medium tabular-nums text-[#66666B] dark:text-[#8E8E93]">
                  {mobilePct}%
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-[#66666B] dark:text-[#8E8E93] tabular-nums">
                {nf.format(traffic.mobileVisitors)} {traffic.mobileVisitors === 1 ? 'visitor' : 'visitors'}
              </p>
            </div>

            <div className="w-px bg-black/[0.08] dark:bg-white/[0.09]" aria-hidden="true" />

            <div className="min-w-[104px]">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#525252] dark:text-[#A1A1A6]">
                <span className="h-2 w-2 rounded-full bg-[#A1A1AA] dark:bg-[#636366]" aria-hidden="true" />
                <Monitor className="w-3.5 h-3.5 text-[#737373] dark:text-[#8E8E93]" strokeWidth={1.6} aria-hidden="true" />
                <span>Desktop</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[24px] font-medium tracking-[-0.02em] leading-none tabular-nums text-[#171717] dark:text-[#F5F5F7]">
                  {nf.format(traffic.desktopUsers)}
                </span>
                <span className="text-[12px] font-medium tabular-nums text-[#66666B] dark:text-[#8E8E93]">
                  {desktopPct}%
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-[#66666B] dark:text-[#8E8E93] tabular-nums">
                {nf.format(traffic.desktopVisitors)} {traffic.desktopVisitors === 1 ? 'visitor' : 'visitors'}
              </p>
            </div>
          </div>
        </div>

        {/* Proportional Phone vs Desktop Split Bar */}
        <div>
          <div
            role="img"
            aria-label={`Device share: Phone ${mobilePct} percent, Desktop ${desktopPct} percent`}
            className="h-2 w-full rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] overflow-hidden flex gap-[2px]"
          >
            {mobilePct > 0 && (
              <div
                className="h-full bg-[#007AFF] dark:bg-[#0A84FF] first:rounded-l-full last:rounded-r-full"
                style={{ width: `${mobilePct}%` }}
              />
            )}
            {desktopPct > 0 && (
              <div
                className="h-full bg-[#A1A1AA] dark:bg-[#636366] first:rounded-l-full last:rounded-r-full"
                style={{ width: `${desktopPct}%` }}
              />
            )}
          </div>
        </div>

        {/* Capacity vs threshold */}
        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.07] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span className="font-medium text-[#525252] dark:text-[#A1A1A6]">
              Threshold capacity
            </span>
            <span className="tabular-nums text-[#66666B] dark:text-[#8E8E93]">
              <span className="font-medium text-[#171717] dark:text-[#F5F5F7]">
                {nf.format(traffic.totalUsers)}
              </span>
              {' / '}
              {nf.format(alertThreshold)}
              {' · '}
              <span className={isCritical ? statusTextClass : 'font-medium text-[#525252] dark:text-[#D1D1D6]'}>
                {evaluation.percentOfThreshold}%
              </span>
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Active sessions relative to alert threshold"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={evaluation.percentOfThreshold}
            className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E]"
          >
            <div
              className={`h-full w-full origin-left rounded-full transition-[transform,background-color] duration-300 ${capacityBarClass}`}
              style={{ transform: `scaleX(${evaluation.percentOfThreshold / 100})` }}
            />
          </div>
          <p className={`text-[12px] ${isCritical ? statusTextClass : 'text-[#66666B] dark:text-[#8E8E93]'}`}>
            {evaluation.reason}
          </p>
        </div>
      </div>

      {/* Flat diagnostic metadata strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-black/[0.06] dark:border-white/[0.07] divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.07] bg-[#FAFAFA]/70 dark:bg-[#161618]">
        <div className="px-5 py-3.5 sm:px-6">
          <p className="text-[12px] text-[#66666B] dark:text-[#8E8E93]">Auth requests</p>
          <p className="mt-1 text-[16px] font-medium tracking-[-0.01em] tabular-nums text-[#171717] dark:text-[#F5F5F7]">
            {probe?.stats ? `${nf.format(probe.stats.requestsLast60s)} / min` : '—'}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#66666B] dark:text-[#8E8E93] tabular-nums">
            {probe?.stats
              ? `${nf.format(probe.stats.requestsLast10m)} in 10m · ${probe.stats.activeBlockedClients} blocked`
              : 'Waiting for probe'}
          </p>
        </div>

        <div className="px-5 py-3.5 sm:px-6">
          <p className="text-[12px] text-[#66666B] dark:text-[#8E8E93]">API probe latency</p>
          <p className="mt-1 text-[16px] font-medium tracking-[-0.01em] tabular-nums text-[#171717] dark:text-[#F5F5F7]">
            {probe ? `${nf.format(probe.latencyMs)} ms` : '—'}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#66666B] dark:text-[#8E8E93]">
            {probe
              ? probe.errorRate > 0
                ? `${Math.round(probe.errorRate * 100)}% probe error rate`
                : 'No probe errors'
              : 'Checking health'}
          </p>
        </div>

        <div className="px-5 py-3.5 sm:px-6">
          <p className="text-[12px] text-[#66666B] dark:text-[#8E8E93]">Public access</p>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isMaintenanceOn ? 'bg-[#DC2626] dark:bg-[#FF453A]' : 'bg-[#16A34A] dark:bg-[#30D158]'
              }`}
              aria-hidden="true"
            />
            <p className="text-[16px] font-medium tracking-[-0.01em] text-[#171717] dark:text-[#F5F5F7]">
              {isMaintenanceOn ? 'Admin only' : 'Open'}
            </p>
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#66666B] dark:text-[#8E8E93]">
            {isMaintenanceOn ? 'Maintenance mode is active' : 'All visitors allowed'}
          </p>
        </div>
      </div>

      {/* Inline threshold control */}
      {canConfigureThreshold && (
        <form
          onSubmit={handleSaveThreshold}
          className="px-5 py-3.5 sm:px-6 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3"
        >
          <label
            htmlFor="alert-user-threshold-input"
            className="text-[13px] font-medium text-[#525252] dark:text-[#A1A1A6]"
          >
            Alert threshold (active tabs)
          </label>
          <div className="flex items-center gap-2">
            <input
              id="alert-user-threshold-input"
              type="number"
              min={1}
              max={100000}
              value={thresholdDraft}
              onChange={(e) => setThresholdDraft(e.target.value)}
              className="h-9 w-24 rounded-[10px] border border-black/[0.1] dark:border-white/[0.12] bg-[#FAFAFA] dark:bg-[#2C2C2E] px-3 text-[13px] font-medium tabular-nums text-[#171717] dark:text-[#F5F5F7] outline-none focus:bg-white dark:focus:bg-[#1C1C1E] focus:border-[#007AFF] dark:focus:border-[#0A84FF] focus:ring-2 focus:ring-[#007AFF]/25 transition-colors"
            />
            <button
              type="submit"
              disabled={thresholdBusy || !maintenance}
              className="h-9 px-3.5 rounded-[10px] bg-[#171717] hover:bg-[#2C2C2E] dark:bg-[#F5F5F7] dark:hover:bg-white text-white dark:text-[#171717] text-[13px] font-medium active:scale-[0.97] transition-[color,background-color,transform] cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/45 dark:focus-visible:ring-[#0A84FF]/60"
            >
              {thresholdBusy ? 'Saving' : 'Save'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
