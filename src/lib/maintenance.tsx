import React from 'react';
import { ArrowLeft, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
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
    <main className="ios-glass-canvas flex min-h-screen flex-col overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <video
          src={MAINTENANCE_VIDEO}
          poster={MAINTENANCE_POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="h-full w-full object-cover"
        />
        <div className="ios-glass-video-veil absolute inset-0" />
      </div>

      <header className="ios-glass-nav sticky top-0 z-30">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-medium text-[#007AFF] transition-opacity hover:opacity-75"
          >
            <ArrowLeft className="-ml-1.5 h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            <span className="hidden sm:inline">Back to Home</span>
            <span className="sm:hidden">Home</span>
          </Link>

          <Link to="/" aria-label="Linkos home">
            <LinkOsLogo size="md" tone="dark" />
          </Link>

          <span className="ios-glass-pill inline-flex h-9 items-center gap-2 px-3 text-[12px] font-semibold text-[#1C1C1E]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF9F0A]" aria-hidden="true" />
            Service update
          </span>
        </div>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <article className="ios-glass-card w-full max-w-[560px] p-6 sm:p-8 lg:p-10" aria-labelledby="maintenance-title">
          <div className="ios-glass-squircle mx-auto flex items-center justify-center">
            <Sparkles className="h-7 w-7 text-white" strokeWidth={2.2} aria-hidden="true" />
          </div>

          <div className="mt-6 text-center">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#007AFF]">
              We&apos;ll be back shortly
            </p>
            <h1
              id="maintenance-title"
              className="mt-3 text-[32px] font-bold leading-[1.08] tracking-[-0.035em] text-[#1C1C1E] sm:text-[44px]"
            >
              Making LinkOS better.
            </h1>
            <p className="mx-auto mt-4 max-w-[420px] text-[15px] leading-7 text-[#6E6E73] sm:text-[16px]">
              {message || DEFAULT_MAINTENANCE_MESSAGE}
            </p>
          </div>

          <div className="ios-glass-showcase mt-8 px-4 py-1.5">
            <button
              type="button"
              onClick={handleStatusTap}
              aria-label="Maintenance status"
              className="flex w-full cursor-default items-center gap-3 py-3 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#34C759]/15 text-[#248A3D]">
                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-[#1C1C1E]">Your account is safe</span>
                <span className="mt-0.5 block text-[12px] leading-5 text-[#6E6E73]">
                  We&apos;re applying a short platform update.
                </span>
              </span>
              <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-[#34C759]" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ios-glass-cta mt-6 flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[12px] font-medium text-[#6E6E73]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#34C759]" aria-hidden="true" />
            Your data is secure with industry-standard encryption.
          </p>
        </article>
      </section>
    </main>
  );
};
