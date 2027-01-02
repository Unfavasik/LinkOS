import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ScrollReveal } from '../components/landing/ScrollMotion';
import { useSmartBack } from '../hooks/useSmartBack';
import { ProgressiveBlur } from '../components/common/ProgressiveBlur';

const AUTH_BG_VIDEO = '/assets/aistudio/motionsites-background-0d05813f_f20b016b.mp4';
const AUTH_BG_POSTER = '/assets/aistudio/auth-bg-poster.webp';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const goBack = useSmartBack('/login');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<'checking' | 'valid' | 'invalid'>('checking');
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    let fallbackTimer: number | null = null;

    if (!isSupabaseConfigured || !supabase) {
      setSessionStatus('invalid');
      return;
    }

    const client = supabase;
    const hasRecoveryHint =
      typeof window !== 'undefined' &&
      (window.location.hash.includes('access_token=') ||
        window.location.hash.includes('type=recovery') ||
        window.location.search.includes('code=') ||
        window.location.search.includes('type=recovery'));

    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setSessionStatus('valid');
        if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      }
    });

    void client.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return;
        if (data.session) {
          setSessionStatus('valid');
          return;
        }
        if (!hasRecoveryHint) {
          setSessionStatus('invalid');
          return;
        }
        fallbackTimer = window.setTimeout(() => {
          if (alive) setSessionStatus('invalid');
        }, 2500);
      })
      .catch(() => {
        if (alive) setSessionStatus('invalid');
      });

    return () => {
      alive = false;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (succeeded) return;
    setError(null);
    setInfo(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Unable to verify your reset link right now. Please open the link again or try later.');
      return;
    }

    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        setSessionStatus('invalid');
        throw new Error('This reset link is expired or invalid. Please request a new one.');
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut();
      setSucceeded(true);
      setInfo('Your password was updated. You can now sign in with your new password.');
      redirectTimerRef.current = window.setTimeout(() => navigate('/login'), 1200);
    } catch (err: unknown) {
      setError(
        (err as { message?: string } | null)?.message ||
          'Could not update your password. Please request a new reset link.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ios-glass-canvas flex flex-col overflow-x-clip">
      {/* Full-bleed motion video backdrop matching Login & Signup */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <video
          src={AUTH_BG_VIDEO}
          poster={AUTH_BG_POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="h-full w-full object-cover"
        />
        <div className="ios-glass-video-veil absolute inset-0" />
      </div>

      {/* Sticky Frosted Apple iOS Navigation Bar (without Linkos logo) */}
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-20" />
      <header className="ios-glass-nav sticky top-0 z-30">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:h-16 lg:px-8">
          <button
            type="button"
            onClick={() => goBack()}
            className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-medium text-[#007AFF] transition-opacity hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5 -ml-1.5" strokeWidth={2.2} aria-hidden="true" />
            Back
          </button>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl px-3 text-[15px] font-semibold text-[#007AFF] transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[464px] flex-1 flex-col justify-center px-4 py-10">
        <ScrollReveal direction="down" distance={30} amount={0.1} margin="0px 0px 0px 0px" once>
          <div className="text-center">
            <div className="ios-glass-squircle mx-auto flex items-center justify-center">
              <Lock className="h-7 w-7 text-white" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <h1 className="ios-glass-hero-text mt-5 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-white">
              Reset password
            </h1>
            <p className="ios-glass-hero-text mt-2 text-[15px] leading-[1.45] text-white/92">
              Choose a new password for your Linkos account.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="down" distance={34} delay={0.07} amount={0.1} margin="0px 0px 0px 0px" once>
          <div className="ios-glass-card mt-6 p-6 sm:p-8">
            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-[#FF3B30]/25 bg-[#FF3B30]/10 px-3.5 py-3 text-[13px] leading-[1.45] text-[#C91A12]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B30]" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-[#34C759]/25 bg-[#34C759]/12 px-3.5 py-3 text-[13px] leading-[1.45] text-[#1D7A34]"
              >
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#34C759]" aria-hidden="true" />
                <span>{info}</span>
              </div>
            )}

            {sessionStatus === 'checking' ? (
              <div className="py-8 flex flex-col items-center gap-3 text-center" role="status" aria-live="polite">
                <Loader2 className="h-6 w-6 animate-spin text-[#007AFF]" aria-hidden="true" />
                <p className="text-[14px] text-[#6E6E73]">Verifying your reset link...</p>
              </div>
            ) : sessionStatus === 'invalid' ? (
              <div className="space-y-4 text-center">
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[14px] border border-[#FF3B30]/25 bg-[#FF3B30]/10 px-3.5 py-3 text-left text-[13px] leading-[1.45] text-[#C91A12]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B30]" aria-hidden="true" />
                  <span>Reset link expired or invalid. Please request a new password reset link from the login page.</span>
                </div>
                <Link
                  to="/login"
                  className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                >
                  <span>Back to Login</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-password" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                  New password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]" aria-hidden="true" />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={loading || succeeded}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    className="ios-glass-input w-full pl-11 pr-12 text-[15px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reset-password-confirm" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                  Confirm new password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]" aria-hidden="true" />
                  <input
                    id="reset-password-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    required
                    disabled={loading || succeeded}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    className="ios-glass-input w-full pl-11 pr-12 text-[15px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((value) => !value)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                  >
                    {showConfirm ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
              </div>

              <p className="flex items-center gap-1.5 text-[12.5px] text-[#6E6E73]">
                <CheckCircle2 className={`h-3.5 w-3.5 ${password.length >= 8 ? 'text-[#34C759]' : 'text-[#C7C7CC]'}`} aria-hidden="true" />
                Use at least 8 characters
              </p>

              <button
                type="submit"
                disabled={loading || succeeded}
                className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
              >
                <span>{succeeded ? 'Redirecting to Login...' : loading ? 'Updating password...' : 'Update Password'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
            )}

            <p className="mt-5 text-center text-[14px] text-[#6E6E73]">
              <Link to="/login" className="font-semibold text-[#007AFF] hover:opacity-75 transition-opacity">
                Back to Login
              </Link>
            </p>
          </div>
        </ScrollReveal>

        <p className="ios-glass-hero-text mt-5 flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-white/90">
          <ShieldCheck className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
          Your data is secure with industry-standard encryption.
        </p>
      </main>
    </div>
  );
};
