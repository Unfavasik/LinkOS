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

export const MaintenancePage: React.FC<{ message?: string }> = ({ message }) => (
  <main className="min-h-screen bg-[#F2F2F7] flex items-center justify-center px-5 py-12">
    <div className="w-full max-w-md text-center">
      <div className="mx-auto w-16 h-16 rounded-2xl bg-[#007AFF]/10 text-[#007AFF] flex items-center justify-center">
        <Settings className="w-8 h-8" aria-hidden="true" />
      </div>
      <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#007AFF]">LinkOS maintenance</p>
      <h1 className="mt-2 text-[30px] sm:text-[36px] font-bold tracking-[-0.03em] text-[#111827]">
        We&apos;ll be back shortly
      </h1>
      <p className="mt-3 text-[15px] leading-6 text-[#6B7280]">
        {message || DEFAULT_MAINTENANCE_MESSAGE}
      </p>
      <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-xl bg-[#007AFF] text-white text-[14px] font-semibold hover:bg-[#0066D6] transition-colors"
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          Admin sign in
        </Link>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center min-h-11 px-5 rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] text-[14px] font-semibold hover:bg-[#F8F8FA] transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  </main>
);
