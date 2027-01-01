import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { supabase, isSupabaseConfigured } from './supabase';
import { fetchFromPublicEdgeCache } from './publicEdgeCache';

import { DEFAULT_SIGNUPS_CLOSED_MESSAGE } from './aboutTeam';

export interface MaintenanceSettings {
  id: string;
  maintenance_mode: boolean;
  maintenance_message: string;
  allow_new_signups: boolean;
  signups_closed_message: string;
  alert_user_threshold: number;
  updated_at: string | null;
}

export const DEFAULT_MAINTENANCE_MESSAGE =
  'LinkOS is temporarily unavailable while we make improvements. Please check back shortly.';

const DEFAULT_SYSTEM_SETTINGS: MaintenanceSettings = {
  id: 'global',
  maintenance_mode: false,
  maintenance_message: DEFAULT_MAINTENANCE_MESSAGE,
  allow_new_signups: true,
  signups_closed_message: DEFAULT_SIGNUPS_CLOSED_MESSAGE,
  alert_user_threshold: 100,
  updated_at: null,
};

let lastKnownSettings: MaintenanceSettings | null = null;
const SAFE_ERROR_FALLBACK_SETTINGS: MaintenanceSettings = {
  ...DEFAULT_SYSTEM_SETTINGS,
  allow_new_signups: false,
};

const SYSTEM_SETTINGS_COLS =
  'id, maintenance_mode, maintenance_message, allow_new_signups, signups_closed_message, alert_user_threshold, updated_at';

export function normalizeMaintenanceSettings(
  data: Record<string, unknown> | null | undefined,
): MaintenanceSettings {
  if (!data) {
    return { ...DEFAULT_SYSTEM_SETTINGS };
  }
  const rawThreshold = Number(data.alert_user_threshold);
  const resolved: MaintenanceSettings = {
    id: String(data.id ?? 'global'),
    maintenance_mode: Boolean(data.maintenance_mode),
    maintenance_message:
      typeof data.maintenance_message === 'string' && data.maintenance_message.trim()
        ? data.maintenance_message.trim()
        : DEFAULT_MAINTENANCE_MESSAGE,
    allow_new_signups: data.allow_new_signups !== false,
    signups_closed_message:
      typeof data.signups_closed_message === 'string' && data.signups_closed_message.trim()
        ? data.signups_closed_message.trim()
        : DEFAULT_SIGNUPS_CLOSED_MESSAGE,
    alert_user_threshold:
      Number.isFinite(rawThreshold) && rawThreshold >= 1 ? Math.round(rawThreshold) : 100,
    updated_at: typeof data.updated_at === 'string' ? data.updated_at : null,
  };
  lastKnownSettings = resolved;
  return resolved;
}

/**
 * Fetches live `system_settings` directly from Supabase, bypassing the CDN edge
 * cache so maintenance mode transitions propagate immediately to active users.
 */
export async function fetchFreshMaintenanceSettings(): Promise<MaintenanceSettings> {
  if (!isSupabaseConfigured || !supabase) {
    return { ...DEFAULT_SYSTEM_SETTINGS };
  }
  const res = await supabase
    .from('system_settings')
    .select(SYSTEM_SETTINGS_COLS)
    .eq('id', 'global')
    .maybeSingle();
  if (res.error) {
    return lastKnownSettings ? { ...lastKnownSettings } : { ...SAFE_ERROR_FALLBACK_SETTINGS };
  }
  return normalizeMaintenanceSettings((res.data as Record<string, unknown> | null) ?? null);
}

export async function fetchMaintenanceSettings(): Promise<MaintenanceSettings> {
  if (!isSupabaseConfigured || !supabase) {
    return { ...DEFAULT_SYSTEM_SETTINGS };
  }

  let data: Record<string, unknown> | null = null;
  let error: unknown = null;

  const edgeRows = await fetchFromPublicEdgeCache<Record<string, unknown>[]>('settings');
  if (Array.isArray(edgeRows) && edgeRows.length > 0) {
    data = edgeRows[0];
  } else {
    const res = await supabase
      .from('system_settings')
      .select(SYSTEM_SETTINGS_COLS)
      .eq('id', 'global')
      .maybeSingle();
    data = (res.data as Record<string, unknown> | null) ?? null;
    error = res.error;
  }

  if (error) {
    return lastKnownSettings ? { ...lastKnownSettings } : { ...SAFE_ERROR_FALLBACK_SETTINGS };
  }
  return normalizeMaintenanceSettings(data);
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

  React.useEffect(() => {
    if (tapCount >= 5) {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
      setTapCount(0);
      navigate('/admin');
    }
  }, [tapCount, navigate]);

  const handleStatusTap = () => {
    setTapCount((current) => current + 1);
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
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
        <div
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(236,248,255,0.56),rgba(247,252,255,0.28)_48%,rgba(242,250,229,0.48))]"
        />
      </div>

      <section className="relative z-10 flex min-h-screen items-center justify-center px-5 py-8 sm:px-6">
        <motion.article
          initial={{ opacity: 0, y: 22, scale: 0.975 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="ios-glass-card w-full max-w-xl p-8 sm:p-10"
          aria-labelledby="maintenance-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.42, ease: 'easeOut' }}
            className="flex items-center justify-between gap-3"
          >
            <LinkOsLogo size="md" tone="dark" />
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D8E0EA]/80 bg-white/55 px-3.5 py-1.5 text-[12px] font-semibold text-[#526174] backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#FFB800]" aria-hidden="true" />
              Scheduled update
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.48, ease: 'easeOut' }}
            className="mt-20 max-w-lg sm:mt-24"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#1769D2]">
              We&apos;ll be back shortly
            </p>
            <h1
              id="maintenance-title"
              className="mt-3 whitespace-nowrap text-[clamp(26px,7.5vw,56px)] font-bold leading-[1.04] tracking-[-0.055em] text-[#10213F]"
            >
              Making LinkOS better.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-[#526784] sm:text-[16px]">
              {message || DEFAULT_MAINTENANCE_MESSAGE}
            </p>
          </motion.div>

          <motion.button
            type="button"
            onClick={() => window.location.reload()}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34, duration: 0.44, ease: 'easeOut' }}
            className="ios-glass-cta mt-10 flex w-full items-center justify-center text-[15px] font-bold"
          >
            Try again
          </motion.button>

          <div className="mt-4 text-center">
            <a
              href="/login?redirect=/admin"
              className="text-[13px] font-medium text-[#1769D2] hover:underline"
            >
              Administrator? Sign in to restore
            </a>
          </div>

          <motion.button
            type="button"
            onClick={handleStatusTap}
            aria-label="Maintenance status"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.44, duration: 0.42, ease: 'easeOut' }}
            className="mt-10 flex w-full cursor-default items-start gap-3 border-t border-[#DCE7F4]/90 pt-5 text-left text-[12px] leading-5 text-[#68809D]"
          >
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#34C759]" aria-hidden="true" />
            <span>Your account and websites are safe. This page refreshes automatically as soon as we&apos;re back.</span>
          </motion.button>
        </motion.article>
      </section>
    </main>
  );
};
