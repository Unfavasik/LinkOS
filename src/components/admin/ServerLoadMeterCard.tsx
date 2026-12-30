import React, { useCallback, useEffect, useState } from 'react';
import useSWR, { mutate as globalMutate } from 'swr';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Power,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchMaintenanceSettings, type MaintenanceSettings } from '../../lib/maintenance';
import {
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
  canToggleMaintenance: boolean;
}

export const ServerLoadMeterCard: React.FC<ServerLoadMeterCardProps> = ({
  canToggleMaintenance,
}) => {
  const [traffic, setTraffic] = useState<LiveTrafficSnapshot>({
    totalUsers: 1,
    adminUsers: 1,
    publicUsers: 0,
    connected: false,
  });
  const [probe, setProbe] = useState<ServerHealthProbeResult | null>(null);
  const [probing, setProbing] = useState(false);
  const [maintenanceBusy, setMaintenanceBusy] = useState(false);
  const [thresholdDraft, setThresholdDraft] = useState<string>('');
  const [thresholdBusy, setThresholdBusy] = useState(false);

  const {
    data: maintenance,
    error: maintenanceError,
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

  const handleToggleMaintenance = async () => {
    if (!canToggleMaintenance || !isSupabaseConfigured || !supabase || !maintenance) return;
    setMaintenanceBusy(true);
    const nextMode = !maintenance.maintenance_mode;
    try {
      const { error } = await supabase.rpc('set_maintenance_mode', {
        p_enabled: nextMode,
      });
      if (error) throw error;

      const updated: MaintenanceSettings = { ...maintenance, maintenance_mode: nextMode };
      await refreshMaintenance(updated, { revalidate: false });
      await globalMutate('system-maintenance', updated, { revalidate: false });

      if (nextMode) {
        iosToast.warning(
          'Admin-Only Mode Active',
          'Non-admin users are blocked at the database & login layer. Only admins can sign in and work.',
        );
      } else {
        iosToast.published('Server Back Online', 'Public access has been restored.');
      }
    } catch (err) {
      iosToast.error(
        'Permission Denied or Failed',
        err instanceof Error ? err.message : 'Could not toggle admin-only maintenance mode.',
      );
    } finally {
      setMaintenanceBusy(false);
    }
  };

  const handleSaveThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canToggleMaintenance || !isSupabaseConfigured || !supabase || !maintenance) return;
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
      aria-label="Active users monitor and admin-only maintenance control"
      className={`rounded-2xl border p-5 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
        isCritical
          ? 'bg-[#FFF5F5] dark:bg-[#2A1215] border-[#FF3B30]/45'
          : isMaintenanceOn
            ? 'bg-[#FFF9F0] dark:bg-[#261B0D] border-[#FF9500]/45'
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
              <Badge tone={statusTone}>{statusLabel}</Badge>
              {isMaintenanceOn && <Badge tone="red">Admin-Only Mode Active</Badge>}
            </div>
            <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#98989D]">
              Measures live active app sessions (Realtime Presence), recent auth RPC requests from Postgres, and API probe latency.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runProbe()}
            disabled={probing}
            aria-label="Refresh traffic metrics"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] dark:border-[#38383A] bg-white dark:bg-[#2C2C2E] text-[12px] font-semibold text-[#1C1C1E] dark:text-white hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>

          {canToggleMaintenance && (
            <button
              type="button"
              onClick={handleToggleMaintenance}
              disabled={!maintenance || maintenanceBusy || Boolean(maintenanceError)}
              className={`inline-flex items-center gap-2 h-9 px-4 rounded-xl text-[13px] font-semibold text-white transition-colors disabled:opacity-50 ${
                isMaintenanceOn
                  ? 'bg-[#34C759] hover:bg-[#248A3D]'
                  : 'bg-[#FF3B30] hover:bg-[#D70015]'
              }`}
            >
              {maintenanceBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : isMaintenanceOn ? (
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Power className="w-4 h-4" aria-hidden="true" />
              )}
              {isMaintenanceOn ? 'Turn Off Admin-Only Mode' : 'Temporary Server Down'}
            </button>
          )}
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
            {nf.format(traffic.publicUsers)} visitors · {nf.format(traffic.adminUsers)} admins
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
              ? 'Enforced in Postgres RLS, RPCs & Auth'
              : 'Normal user & visitor traffic allowed'}
          </p>
        </div>
      </div>

      {/* Admin-configurable Red Alert Threshold */}
      {canToggleMaintenance && (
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
              className="h-8 px-3 rounded-lg bg-[#007AFF] hover:bg-[#0066D6] text-white text-[12px] font-semibold transition-colors disabled:opacity-50"
            >
              {thresholdBusy ? 'Saving...' : 'Save Threshold'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
