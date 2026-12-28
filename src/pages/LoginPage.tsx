import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ChevronLeft,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { StorageService } from '../lib/storage';
import { appUrl, supabase, isSupabaseConfigured } from '../lib/supabase';
import { verifyAdmin } from '../lib/adminAuth';
import {
  readPersistedSupabaseSessionUser,
  resolveAuthRedirect,
  safePostAuthPath,
} from '../lib/authSession';
import { supabaseAuthStorage } from '../lib/volatileStorage';
import { getAuthRedirectBanner } from '../lib/feedbackBoard';
import { useSmartBack } from '../hooks/useSmartBack';
import { useAppTheme } from '../lib/appTheme';

type LoginStep = 'email' | 'password' | 'mfa';

const GoogleMark = () => (
  <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"
    />
  </svg>
);

function friendlyLoginError(err: unknown): string {
  const msg = String((err as { message?: string } | null)?.message || '');
  if (/invalid login credentials/i.test(msg)) {
    return 'Email or password is incorrect. Please try again, or use "Forgot password?" to reset it.';
  }
  if (/email not confirmed/i.test(msg)) {
    return 'Your email is not confirmed yet. Please check your inbox for the confirmation link.';
  }
  if (/rate limit|too many/i.test(msg)) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (/network|fetch/i.test(msg)) {
    return 'Network problem. Please check your internet connection and try again.';
  }
  return 'Failed to sign in. Please check your email and password.';
}

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const goBack = useSmartBack('/');
  const [searchParams] = useSearchParams();
  const { isDark, toggleTheme } = useAppTheme();

  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<'signing' | 'verifying'>('signing');

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const mfaInputRef = useRef<HTMLInputElement>(null);

  const redirectParam = searchParams.get('redirect');
  const redirectBanner = getAuthRedirectBanner(redirectParam);

  useEffect(() => {
    if (step === 'password') {
      const t = window.setTimeout(() => passwordInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    if (step === 'mfa') {
      const t = window.setTimeout(() => mfaInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [step]);

  useEffect(() => {
    if (loading) return;
    const active =
      StorageService.getActiveUser() ||
      readPersistedSupabaseSessionUser(supabaseAuthStorage);
    if (!active?.id) return;
    let cancelled = false;
    void verifyAdmin(active.email, active.id)
      .then((adminRoute) => {
        if (cancelled) return;
        navigate(resolveAuthRedirect(redirectParam, Boolean(adminRoute)), {
          replace: true,
        });
      })
      .catch(() => {
        if (!cancelled) {
          navigate(resolveAuthRedirect(redirectParam, false), { replace: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loading, navigate, redirectParam]);

  const handleEmailContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setInfo(null);
    setEmail(cleanEmail);
    setStep('password');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!isSupabaseConfigured || !supabase) {
      setError('Login is temporarily unavailable. Please try again later.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setStage('signing');
    const cleanEmail = email.toLowerCase().trim();

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (authError) throw authError;

      if (data?.user) {
        const { data: aal } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2') {
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const totp = factors?.totp?.find((f) => f.status === 'verified');
          if (totp) {
            setMfaFactorId(totp.id);
            setMfaCode('');
            setStep('mfa');
            setInfo(
              'Enter the 6-digit code from your authenticator app to finish signing in.',
            );
            return;
          }
        }

        StorageService.setActiveUser({
          id: data.user.id,
          email: data.user.email || cleanEmail,
          username:
            (data.user.user_metadata as { username?: string } | null)?.username ||
            undefined,
        });
        const userMeta = (data.user.user_metadata ?? {}) as {
          full_name?: string;
          username?: string;
          persona?: string;
          interests?: string[];
          heard_from?: string;
        };
        void StorageService.syncSignupDetails({
          userId: data.user.id,
          email: data.user.email || cleanEmail,
          displayName: userMeta.full_name || undefined,
          username: userMeta.username || undefined,
          persona: userMeta.persona || undefined,
          interests: Array.isArray(userMeta.interests)
            ? userMeta.interests
            : undefined,
          heardFrom: userMeta.heard_from || undefined,
        });

        setStage('verifying');
        const admin = await verifyAdmin(
          data.user.email || cleanEmail,
          data.user.id,
        );
        navigate(resolveAuthRedirect(redirectParam, Boolean(admin)));
        return;
      }

      throw new Error('Sign-in did not return a user. Please try again.');
    } catch (err: unknown) {
      setError(friendlyLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !mfaFactorId) return;
    const code = mfaCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) {
      setError('Please enter the 6-digit code from your authenticator app.');
      return;
    }
    setError(null);
    setLoading(true);
    setStage('verifying');
    try {
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code,
      });
      if (verifyErr) throw verifyErr;

      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (user) {
        StorageService.setActiveUser({
          id: user.id,
          email: user.email || email.toLowerCase().trim(),
          username:
            (user.user_metadata as { username?: string } | null)?.username ||
            undefined,
        });
        const admin = await verifyAdmin(
          user.email || email.toLowerCase().trim(),
          user.id,
        );
        navigate(resolveAuthRedirect(redirectParam, Boolean(admin)));
      }
    } catch (err: unknown) {
      setError(friendlyLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail?.includes('@')) {
      setError('Enter your email address first, then tap "Forgot password?".');
      return;
    }
    setError(null);
    setInfo(null);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${appUrl}/reset-password`,
        });
      } catch {
        // Keep message consistent to avoid leaking account existence.
      }
      setInfo(
        `If an account exists for ${cleanEmail}, a password reset link is on its way. Check your inbox.`,
      );
    } else {
      setInfo('Password reset works once you are online.');
    }
  };

  const handleSocial = async (provider: 'google' | 'github') => {
    setError(null);
    if (!isSupabaseConfigured || !supabase) {
      setError('Social login is temporarily unavailable. Please try again later.');
      return;
    }
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${appUrl}${safePostAuthPath(redirectParam, '/dashboard')}`,
        },
      });
      if (oauthErr) {
        setError(
          oauthErr.message ||
            `Could not sign in with ${provider}. Please try again.`,
        );
      }
    } catch (err) {
      console.warn('OAuth error:', err);
      setError(
        (err as { message?: string } | null)?.message ||
          `Could not sign in with ${provider}. Please try again.`,
      );
    }
  };

  // Explicit theme-driven classes (avoids repo-wide .lk-dark Tailwind variant mismatch)
  const pageClass = isDark
    ? 'bg-[#0E0E10] text-white'
    : 'bg-[#F5F5F7] text-[#111113]';
  const iconBtnClass = isDark
    ? 'text-white/55 hover:bg-white/[0.08] hover:text-white'
    : 'text-[#6E6E73] hover:bg-black/[0.06] hover:text-[#111113]';
  const googlePillClass = isDark
    ? 'border-white/[0.06] bg-[#1E1E21] text-white hover:bg-[#27272B]'
    : 'border-black/[0.08] bg-white text-[#111113] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-[#F0F0F3]';
  const dividerLineClass = isDark ? 'bg-white/[0.12]' : 'bg-black/[0.1]';
  const dividerTextClass = isDark ? 'text-[#A1A1AA]' : 'text-[#6E6E73]';
  const inputPillClass = isDark
    ? 'border-white/[0.06] bg-[#1E1E21] focus-within:border-white/25'
    : 'border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus-within:border-[#0088FF]/60';
  const inputTextClass = isDark
    ? 'text-white placeholder:text-[#7E7E86]'
    : 'text-[#111113] placeholder:text-[#8E8E93]';
  const emailSummaryClass = isDark
    ? 'border-white/[0.06] bg-white/[0.05] text-white/85'
    : 'border-black/[0.06] bg-black/[0.03] text-[#3F3F46]';
  const mutedBtnClass = isDark
    ? 'text-[#B4B4BC] hover:text-white'
    : 'text-[#52525B] hover:text-[#111113]';
  const footerTextClass = isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]';
  const footerLinkClass = isDark
    ? 'text-[#C4C4CC] hover:text-white'
    : 'text-[#3F3F46] hover:text-[#111113]';
  const signupRowClass = isDark ? 'text-[#63636B]' : 'text-[#71717A]';
  const signupLinkClass = isDark
    ? 'text-[#A1A1AA] hover:text-white'
    : 'text-[#3F3F46] hover:text-[#111113]';
  const eyeBtnClass = isDark
    ? 'text-[#8E8E93] hover:text-white'
    : 'text-[#8E8E93] hover:text-[#111113]';

  return (
    <div
      className={`relative flex min-h-svh w-full flex-col transition-colors ${pageClass}`}
    >
      {/* Subtle floating back & theme controls */}
      <div className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => goBack()}
          aria-label="Go back"
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${iconBtnClass}`}
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={(e) => toggleTheme(e)}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          data-testid="theme-toggle-btn"
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${iconBtnClass}`}
        >
          {isDark ? (
            <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Centered Minimal Sign-In Column */}
      <main className="mx-auto flex w-full max-w-[392px] flex-1 flex-col items-center justify-center px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex w-full flex-col items-center"
        >
          {/* Brand Mark */}
          <Link to="/" aria-label="Linkos home" className="mb-5 block">
            <img
              src="/favicon-192.png"
              alt="Linkos"
              className="h-12 w-12 object-contain select-none"
            />
          </Link>

          {/* Heading */}
          <h1
            className={`text-center text-[30px] sm:text-[32px] font-bold leading-[1.15] tracking-[-0.03em] ${
              isDark ? 'text-white' : 'text-[#111113]'
            }`}
          >
            Sign in to Linkos
          </h1>

          {/* Optional redirect notice */}
          {redirectBanner && (
            <div className="mt-5 flex w-full items-start gap-2.5 rounded-2xl border border-[#0088FF]/25 bg-[#0088FF]/10 px-3.5 py-2.5 text-left">
              <Sparkles
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0088FF]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[12.5px] font-semibold ${
                    isDark ? 'text-[#60B2FF]' : 'text-[#0066CC]'
                  }`}
                >
                  {redirectBanner.title}
                </p>
                <p
                  className={`mt-0.5 text-[12px] leading-snug ${
                    isDark ? 'text-white/75' : 'text-[#3F3F46]'
                  }`}
                >
                  {redirectBanner.subtitle}
                </p>
              </div>
            </div>
          )}

          {/* Error / Status Messages */}
          {error && (
            <div
              role="alert"
              className={`mt-5 flex w-full items-start gap-2.5 rounded-2xl border border-[#FF453A]/30 bg-[#FF453A]/10 px-3.5 py-2.5 text-left text-[13px] leading-[1.45] ${
                isDark ? 'text-[#FF8A80]' : 'text-[#C91A12]'
              }`}
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FF453A]"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div
              role="status"
              className={`mt-5 flex w-full items-start gap-2.5 rounded-2xl border border-[#30D158]/30 bg-[#30D158]/10 px-3.5 py-2.5 text-left text-[13px] leading-[1.45] ${
                isDark ? 'text-[#6EE7B7]' : 'text-[#15803D]'
              }`}
            >
              <MailCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#30D158]"
                aria-hidden="true"
              />
              <span>{info}</span>
            </div>
          )}

          {/* Continue with Google Pill Button */}
          <button
            type="button"
            onClick={() => void handleSocial('google')}
            className={`mt-8 flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full border text-[15.5px] font-medium transition-colors active:scale-[0.99] cursor-pointer ${googlePillClass}`}
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>

          {/* Hairline "or" Divider */}
          <div className="my-6 flex w-full items-center gap-4" aria-hidden="true">
            <div className={`h-px flex-1 ${dividerLineClass}`} />
            <span className={`text-[13.5px] font-medium ${dividerTextClass}`}>
              or
            </span>
            <div className={`h-px flex-1 ${dividerLineClass}`} />
          </div>

          {/* Email / Password / MFA Pill Flow */}
          <div className="w-full">
            <AnimatePresence mode="wait" initial={false}>
              {step === 'email' && (
                <motion.form
                  key="step-email"
                  onSubmit={handleEmailContinue}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full"
                >
                  <div
                    className={`flex h-[56px] w-full items-center rounded-full border pl-5 pr-1.5 transition-colors ${inputPillClass}`}
                  >
                    <label htmlFor="login-email" className="sr-only">
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      autoComplete="email"
                      className={`min-w-0 flex-1 bg-transparent pr-2 text-[15.5px] focus:outline-none ${inputTextClass}`}
                    />
                    <button
                      type="submit"
                      className="inline-flex h-[44px] shrink-0 items-center justify-center rounded-full bg-[#0088FF] px-6 text-[15px] font-semibold text-white transition-all hover:bg-[#0077E6] active:scale-[0.98] cursor-pointer"
                    >
                      Continue
                    </button>
                  </div>
                </motion.form>
              )}

              {step === 'password' && (
                <motion.form
                  key="step-password"
                  onSubmit={handlePasswordSubmit}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full space-y-3"
                >
                  {/* Selected email summary row */}
                  <div
                    className={`flex h-[42px] w-full items-center justify-between gap-2 rounded-full border px-4 text-[13.5px] ${emailSummaryClass}`}
                  >
                    <span className="truncate">{email}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('email');
                        setPassword('');
                        setError(null);
                      }}
                      className="shrink-0 font-medium text-[#0088FF] hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  {/* Password Pill Input + Embedded Sign in Button */}
                  <div
                    className={`flex h-[56px] w-full items-center rounded-full border pl-5 pr-1.5 transition-colors ${inputPillClass}`}
                  >
                    <label htmlFor="login-password" className="sr-only">
                      Password
                    </label>
                    <input
                      ref={passwordInputRef}
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      autoComplete="current-password"
                      className={`min-w-0 flex-1 bg-transparent pr-1 text-[15.5px] focus:outline-none ${inputTextClass}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className={`mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${eyeBtnClass}`}
                    >
                      {showPassword ? (
                        <EyeOff className="h-[17px] w-[17px]" aria-hidden="true" />
                      ) : (
                        <Eye className="h-[17px] w-[17px]" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0088FF] px-5 text-[15px] font-semibold text-white transition-all hover:bg-[#0077E6] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>{stage === 'verifying' ? 'Checking' : 'Wait'}</span>
                        </>
                      ) : (
                        <span>Sign in</span>
                      )}
                    </button>
                  </div>

                  <div className="flex justify-center pt-0.5">
                    <button
                      type="button"
                      onClick={() => void handleForgotPassword()}
                      className={`text-[13px] font-medium transition-colors cursor-pointer ${mutedBtnClass}`}
                    >
                      Forgot password?
                    </button>
                  </div>
                </motion.form>
              )}

              {step === 'mfa' && (
                <motion.form
                  key="step-mfa"
                  onSubmit={handleMfaVerify}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full space-y-3"
                >
                  <div
                    className={`flex h-[56px] w-full items-center rounded-full border pl-5 pr-1.5 transition-colors ${inputPillClass}`}
                  >
                    <label htmlFor="login-mfa-code" className="sr-only">
                      6-digit authenticator code
                    </label>
                    <input
                      ref={mfaInputRef}
                      id="login-mfa-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={mfaCode}
                      onChange={(e) =>
                        setMfaCode(e.target.value.replace(/[^\d]/g, ''))
                      }
                      placeholder="6-digit code"
                      className={`min-w-0 flex-1 bg-transparent pr-2 font-mono text-[16px] tracking-[0.2em] placeholder:font-sans placeholder:tracking-normal focus:outline-none ${inputTextClass}`}
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex h-[44px] shrink-0 items-center justify-center rounded-full bg-[#0088FF] px-6 text-[15px] font-semibold text-white transition-all hover:bg-[#0077E6] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        'Verify'
                      )}
                    </button>
                  </div>

                  <div className="flex justify-center pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('password');
                        setMfaFactorId(null);
                        setMfaCode('');
                        setError(null);
                        setInfo(null);
                      }}
                      className={`text-[13px] font-medium transition-colors cursor-pointer ${mutedBtnClass}`}
                    >
                      Back to password sign-in
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Continue with GitHub text button */}
          <button
            type="button"
            onClick={() => void handleSocial('github')}
            className={`mt-6 text-[15.5px] font-medium transition-colors cursor-pointer ${mutedBtnClass}`}
          >
            Continue with GitHub
          </button>

          {/* 2-line Terms & Privacy Policy footer */}
          <p
            className={`mt-6 text-center text-[13px] leading-[1.55] ${footerTextClass}`}
          >
            By continuing you agree to
            <br />
            our{' '}
            <Link
              to="/legal?policy=terms"
              className={`underline underline-offset-[3px] transition-colors ${footerLinkClass}`}
            >
              Terms
            </Link>{' '}
            and{' '}
            <Link
              to="/legal?policy=privacy"
              className={`underline underline-offset-[3px] transition-colors ${footerLinkClass}`}
            >
              Privacy Policy
            </Link>
            .
          </p>

          {/* Subtle Sign Up link */}
          <p className={`mt-6 text-center text-[13px] ${signupRowClass}`}>
            New here?{' '}
            <Link
              to={`/signup${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ''}`}
              className={`font-medium underline underline-offset-[3px] transition-colors ${signupLinkClass}`}
            >
              Create an account
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
};
