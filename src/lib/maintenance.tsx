import React from 'react';
import { Link } from 'react-router-dom';
import { Settings, ShieldCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from './supabase';

export interface MaintenanceSettings {
  id: string;
  maintenance_mode: boolean;
  maintenance_message: string;
  updated_at: string | null;
}

export const DEFAULT_MAINTENANCE_MESSAGE =
  'LinkOS is temporarily unavailable while we make improvements. Please check back shortly.';

export async function fetchMaintenanceSettings(): Promise<MaintenanceSettings> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      id: 'global',
      maintenance_mode: false,
      maintenance_message: DEFAULT_MAINTENANCE_MESSAGE,
      updated_at: null,
    };
  }

  const { data, error } = await supabase
    .from('system_settings')
    .select('id, maintenance_mode, maintenance_message, updated_at')
    .eq('id', 'global')
    .maybeSingle();

  if (error || !data) {
    return {
      id: 'global',
      maintenance_mode: false,
      maintenance_message: DEFAULT_MAINTENANCE_MESSAGE,
      updated_at: null,
    };
  }

  return {
    id: String(data.id),
    maintenance_mode: Boolean(data.maintenance_mode),
    maintenance_message: data.maintenance_message?.trim() || DEFAULT_MAINTENANCE_MESSAGE,
    updated_at: data.updated_at ?? null,
  };
}

const MAINTENANCE_VIDEO = '/assets/maintenance/maintenance-bg.mp4';
const MAINTENANCE_POSTER = '/assets/maintenance/maintenance-poster.webp';

export const MaintenancePage: React.FC<{ message?: string }> = ({ message }) => (
  <main className="relative min-h-screen overflow-hidden bg-[#07111F] text-white">
    <video
      src={MAINTENANCE_VIDEO}
      poster={MAINTENANCE_POSTER}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-cover opacity-75"
    />
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_12%,rgba(0,122,255,0.24),transparent_42%),linear-gradient(115deg,rgba(4,13,28,0.9),rgba(7,17,31,0.48)_52%,rgba(4,13,28,0.88))]" aria-hidden="true" />
    <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(7,17,31,0.1),rgba(7,17,31,0.7))]" aria-hidden="true" />

    <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-xl rounded-[30px] border border-white/20 bg-white/[0.1] p-6 shadow-2xl shadow-black/30 backdrop-blur-2xl sm:p-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#007AFF] shadow-lg shadow-black/10">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] font-bold tracking-[-0.02em]">LinkOS</p>
              <p className="text-[11px] font-medium text-white/60">Platform operations</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/15 px-3 py-1.5 text-[11px] font-semibold text-white/75">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FFCC00]" aria-hidden="true" />
            Scheduled update
          </span>
        </div>

        <div className="mt-14 max-w-lg">
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#8BC4FF]">We&apos;ll be back shortly</p>
          <h1 className="mt-3 text-[38px] font-bold leading-[1.04] tracking-[-0.045em] text-white sm:text-[56px]">
            Making LinkOS better.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-white/72 sm:text-[16px]">
            {message || DEFAULT_MAINTENANCE_MESSAGE}
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            to="/login"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-[14px] font-bold text-[#0B1B36] shadow-lg shadow-black/10 transition-colors hover:bg-[#EAF4FF]"
          >
            <ShieldCheck className="h-4 w-4 text-[#007AFF]" aria-hidden="true" />
            Admin sign in
          </Link>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-5 text-[14px] font-semibold text-white transition-colors hover:bg-white/15"
          >
            Try again
          </button>
        </div>

        <div className="mt-10 flex items-center gap-2 border-t border-white/15 pt-5 text-[12px] text-white/55">
          <span className="h-2 w-2 rounded-full bg-[#34C759]" aria-hidden="true" />
          Your account and websites are safe. We&apos;re applying a short platform update.
        </div>
      </div>
    </div>
  </main>
);
