import React, { useCallback, useEffect, useState } from 'react';
import useSWR, { mutate as globalMutate } from 'swr';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Loader2,
  Power,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchMaintenanceSettings, type MaintenanceSettings } from '../../lib/maintenance';
import {
  computeServerLoad,
  measureServerLoadProbe,
  subscribeLiveTrafficSnapshot,
  type LiveTrafficSnapshot,
  type ServerLoadProbeResult,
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
  const [probe, setProbe] = useState<ServerLoadProbeResult | null>(null);
  const [probing, setProbing] = useState(false);
  const [simulate5kBurst, setSimulate5kBurst] = useState(false);
  const [maintenanceBusy, setMaintenanceBusy] = useState(false);

  const {
    data: maintenance,
    error: maintenanceError,
    mutate: refreshMaintenance,
  } = useSWR<MaintenanceSettings>('system-maintenance', fetchMaintenanceSettings, {
    revalidateOnFocus: true,
  });

  useEffect(() => {
    const unsubscribe = subscribeLiveTrafficSnapshot((snapshot) => {
      setTraffic(snapshot);
    });
    return unsubscribe;
  }, []);

  const runProbe = useCallback(async (activeCount: number) => {
    setProbing(true);
    try {
      const result = await measureServerLoadProbe(activeCount);
      setProbe(result);
    } finally {
      setProbing(false);
    }
  }, []);

  useEffect(() => {
    void runProbe(traffic.totalUsers);
    const id = window.setInterval(() => {
      void runProbe(traffic.totalUsers);
    }, 10_000);
    return () => window.clearInterval(id);
  }, [traffic.totalUsers, runProbe]);

  const effectiveUsers = simulate5kBurst ? 5000 : traffic.totalUsers;
  const effectiveLatency = simulate5kBurst
    ? Math.max(probe?.latencyMs ?? 120, 1460)
    : probe?.latencyMs ?? 0;
  const effectiveErrorRate = probe?.errorRate ?? 0;
  const computed = computeServerLoad(effectiveUsers, effectiveLatency, effectiveErrorRate);

  const isCritical = computed.status === 'critical';
  const isElevated = computed.status === 'elevated';
  const isMaintenanceOn = Boolean(maintenance?.maintenance_mode);

  const barColorClass = isCritical
    ? 'bg-[#FF3B30]'
    : isElevated
      ? 'bg-[#FF9500]'
      : 'bg-[#34C759]';

  const statusTone = isCritical ? 'red' : isElevated ? 'orange' : 'green';
  const statusLabel = isCritical
    ? 'High Load — Critical'
    : isElevated
      ? 'Elevated Load'
      : 'Healthy';

  const handleToggleMaintenance = async () => {
    if (!canToggleMaintenance || !isSupabaseConfigured || !supabase || !maintenance) return;
    setMaintenanceBusy(true);
    const nextMode = !maintenance.maintenance_mode;
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({ maintenance_mode: nextMode, updated_at: new Date().toISOString() })
        .eq('id', 1);
      if (error) throw error;

      const updated: MaintenanceSettings = { ...maintenance, maintenance_mode: nextMode };
      await refreshMaintenance(updated, { revalidate: false });
      await globalMutate('system-maintenance', updated, { revalidate: false });

      if (nextMode) {
        iosToast.warning(
          'Server Temporarily Down',
          'Public visitors now see the maintenance page. Only admins can sign in and work.',
        );
      } else {
        iosToast.success('Server Back Online', 'Public access has been restored.');
      }
    } catch {
      iosToast.error('Action Failed', 'Could not update server maintenance status.');
    } finally {
      setMaintenanceBusy(false);
    }
  };

  const nf = new Intl.NumberFormat('en-IN');

  return (
    <section
      aria-label="Live server load meter and temporary server control"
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
            icon={isCritical ? AlertTriangle : Gauge}
            color={isCritical ? 'red' : isElevated ? 'orange' : 'green'}
            size="feature"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-white">
                Server Load &amp; Live Traffic
              </h2>
              <Badge tone={statusTone}>{statusLabel}</Badge>
              {isMaintenanceOn && <Badge tone="red">Temporary Down · Admin Only</Badge>}
            </div>
            <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#98989D]">
              Real-time concurrent visitors, API response latency, and emergency admin-only lockdown.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSimulate5kBurst((prev) => !prev)}
            className={`h-9 px-3.5 rounded-xl border text-[12px] font-semibold transition-colors ${
              simulate5kBurst
                ? 'border-[#FF3B30]/50 bg-[#FF3B30]/10 text-[#FF3B30]'
                : 'border-[#E5E5EA] dark:border-[#38383A] bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#1C1C1E] dark:text-white hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C]'
            }`}
          >
            {simulate5kBurst ? 'Exit 5k Sim' : 'Simulate 5k Burst'}
          </button>

          <button
            type="button"
            onClick={() => void runProbe(traffic.totalUsers)}
            disabled={probing}
            aria-label="Refresh server load probe"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] dark:border-[#38383A] bg-white dark:bg-[#2C2C2E] text-[12px] font-semibold text-[#1C1C1E] dark:text-white hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Probe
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
              {isMaintenanceOn ? 'Restore Server Live' : 'Temporary Server Down'}
            </button>
          )}
        </div>
      </div>

      {/* Load progress meter */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[13px] mb-1.5">
          <span className="font-medium text-[#3C3C43] dark:text-[#AEAEB2]">
            Current Server Load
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
            {computed.loadPercent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Server load percentage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={computed.loadPercent}
          className="h-3 w-full overflow-hidden rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E]"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
            style={{ width: `${computed.loadPercent}%` }}
          />
        </div>
      </div>

      {/* Live metrics row */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D]">
            <Users className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
            <span>Concurrent Users Now</span>
          </div>
          <p className="mt-1 text-[20px] font-bold tracking-tight tabular-nums text-[#1C1C1E] dark:text-white">
            {nf.format(effectiveUsers)}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#98989D]">
            {simulate5kBurst
              ? 'Simulated 5,000-user load spike'
              : `${nf.format(traffic.publicUsers)} visitors · ${nf.format(traffic.adminUsers)} admins`}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F9F9FB] dark:bg-[#141416] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D]">
            <Activity className="w-3.5 h-3.5 text-[#30B0C7]" aria-hidden="true" />
            <span>API Response Latency</span>
          </div>
          <p
            className={`mt-1 text-[20px] font-bold tracking-tight tabular-nums ${
              effectiveLatency >= 1000
                ? 'text-[#FF3B30]'
                : effectiveLatency >= 400
                  ? 'text-[#FF9500]'
                  : 'text-[#1C1C1E] dark:text-white'
            }`}
          >
            {probe || simulate5kBurst ? `${nf.format(effectiveLatency)} ms` : '—'}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#98989D]">
            {traffic.connected ? 'Realtime presence connected' : 'Live health probe active'}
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
              ? 'Only admins can sign in and use the app'
              : 'Normal traffic allowed'}
          </p>
        </div>
      </div>
    </section>
  );
};
