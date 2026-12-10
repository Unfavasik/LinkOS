import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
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

export const MaintenancePage: React.FC<{ message?: string }> = ({ message }) => {
  const navigate = useNavigate();
  const [tapCount, setTapCount] = React.useState(0);
  const resetTimer = React.useRef<number | null>(null);

  React.useEffect(() => () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
  }, []);

  const handleStatusTap = () => {
    setTapCount((current) => {
      const next = current + 1;
      if (next >= 5) {
        window.clearTimeout(resetTimer.current ?? undefined);
        navigate('/admin');
        return 0;
      }
      return next;
    });
    window.clearTimeout(resetTimer.current ?? undefined);
    resetTimer.current = window.setTimeout(() => setTapCount(0), 1400);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#F7FAFF] text-[#10213F]">
      <video
        src={MAINTENANCE_VIDEO}
        poster={MAINTENANCE_POSTER}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_8%,rgba(255,255,255,0.78),transparent_42%),linear-gradient(115deg,rgba(248,251,255,0.9),rgba(235,246,255,0.42)_52%,rgba(248,251,255,0.84))]" aria-hidden="true" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),rgba(255,255,255,0.58))]" aria-hidden="true" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-7 sm:px-6">
        <div className="w-full max-w-xl rounded-[30px] border border-white/80 bg-white/72 p-6 shadow-[0_24px_80px_rgba(24,72,130,0.18)] backdrop-blur-2xl sm:p-10">
          <div className="flex items-center justify-between gap-3">
            <LinkOsLogo size="md" tone="dark" />
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D5E4F7] bg-white/75 px-3 py-1.5 text-[11px] font-semibold text-[#526784]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FFB800]" aria-hidden="true" />
              Scheduled update
            </span>
          </div>

          <div className="mt-14 max-w-lg">
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#1769D2]">We&apos;ll be back shortly</p>
            <h1 className="mt-3 text-[38px] font-bold leading-[1.04] tracking-[-0.045em] text-[#10213F] sm:text-[56px]">
              Making LinkOS better.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-[#526784] sm:text-[16px]">
              {message || DEFAULT_MAINTENANCE_MESSAGE}
            </p>
          </div>

          <div className="mt-10">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#1769D2] px-5 text-[14px] font-bold text-white shadow-lg shadow-[#1769D2]/20 transition-colors hover:bg-[#0F56B6]"
            >
              Try again
            </button>
          </div>

          <button
            type="button"
            onClick={handleStatusTap}
            aria-label="Maintenance status"
            className="mt-10 flex w-full cursor-default items-center gap-2 border-t border-[#DCE7F4] pt-5 text-left text-[12px] text-[#68809D]"
          >
            <span className="h-2 w-2 rounded-full bg-[#34C759]" aria-hidden="true" />
            Your account and websites are safe. We&apos;re applying a short platform update.
          </button>
        </div>
      </div>
    </main>
  );
};
