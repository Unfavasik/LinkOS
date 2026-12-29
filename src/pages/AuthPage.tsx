import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import useSWR from 'swr';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  Code2,
  Eye,
  EyeOff,
  FileText,
  Globe,
  LayoutGrid,
  LayoutTemplate,
  Loader2,
  MailCheck,
  Moon,
  MoreHorizontal,
  Rocket,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { StorageService } from '../lib/storage';
import { appUrl, supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  sanitizeAccountUsernameInput,
  validateAccountUsername,
} from '../lib/accountUsername';
import { useAccountUsernameAvailability } from '../hooks/useAccountUsernameAvailability';
import { verifyAdmin } from '../lib/adminAuth';
import {
  readPersistedSupabaseSessionUser,
  resolveAuthRedirect,
  safePostAuthPath,
} from '../lib/authSession';
import { supabaseAuthStorage } from '../lib/volatileStorage';
import { fetchMaintenanceSettings } from '../lib/maintenance';
import { getSignupsClosedMessage, isNewSignupAllowed } from '../lib/aboutTeam';
import { getAuthRedirectBanner } from '../lib/feedbackBoard';
import { useSmartBack } from '../hooks/useSmartBack';
import { useAppTheme } from '../lib/appTheme';
import { triggerHaptic } from '../lib/haptics';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { AnimatedSuccessCheckmark } from '../components/auth/AnimatedSuccessCheckmark';
import { classifyAuthIdentifier } from '../lib/universalAuth';

type AuthStep = 'auth' | 'mfa' | 'username' | 'onboarding' | 'ready';

const PERSONAS: Array<{
  id: string;
  icon: React.ElementType;
  color: IosIconColor;
  title: string;
  sub: string;
}> = [
  { id: 'individual', icon: User, color: 'blue', title: 'Individual', sub: 'Student, creator, or hobbyist' },
  { id: 'business', icon: Briefcase, color: 'green', title: 'Business Owner', sub: 'Running a local or online shop' },
  { id: 'developer', icon: Code2, color: 'purple', title: 'Developer', sub: 'Building for clients or myself' },
  { id: 'agency', icon: Building2, color: 'orange', title: 'Agency', sub: 'Managing multiple client sites' },
];

const INTERESTS: Array<{
  id: string;
  icon: React.ElementType;
  color: IosIconColor;
  label: string;
}> = [
  { id: 'templates', icon: LayoutTemplate, color: 'purple', label: 'Website Templates' },
  { id: 'ecommerce', icon: ShoppingBag, color: 'green', label: 'Ecommerce' },
  { id: 'portfolio', icon: Briefcase, color: 'blue', label: 'Portfolio' },
  { id: 'blog', icon: FileText, color: 'teal', label: 'Blog / Content' },
  { id: 'landing', icon: Rocket, color: 'orange', label: 'Landing Pages' },
  { id: 'tools', icon: LayoutGrid, color: 'indigo', label: 'Business Tools' },
  { id: 'domain', icon: Globe, color: 'teal', label: 'Custom Domain' },
  { id: 'other', icon: MoreHorizontal, color: 'gray', label: 'Other' },
];

const HEARD_OPTIONS = ['Google Search', 'Social Media', 'Friend or Colleague', 'YouTube', 'Other'];

const SUCCESS_FEATURES: Array<{
  icon: React.ElementType;
  color: IosIconColor;
  title: string;
  sub: string;
}> = [
  { icon: Rocket, color: 'blue', title: 'Explore Templates', sub: '50+ ready-to-launch business layouts' },
  { icon: Sparkles, color: 'purple', title: 'Customize Easily', sub: 'Visual editor with zero coding required' },
  { icon: Users, color: 'green', title: 'Grow Online', sub: 'Share your link and track live performance' },
];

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
    return 'Wrong password';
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
  return 'Failed to sign in. Please check your details and try again.';
}

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const goBack = useSmartBack('/');
  const [searchParams] = useSearchParams();
  const { isDark, toggleTheme } = useAppTheme();

  const initialQueryUsername = sanitizeAccountUsernameInput(searchParams.get('username') || '');

  const [step, setStep] = useState<AuthStep>('auth');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // MFA state
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  // New-user username/onboarding state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState(initialQueryUsername);
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [persona, setPersona] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [heardAbout, setHeardAbout] = useState('');
  const [signedUpUserId, setSignedUpUserId] = useState<string | null>(null);
  const [savingPreferences, setSavingPreferences] = useState(false);

  // Status state
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<'signing' | 'verifying'>('signing');

  const mfaInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const { data: systemSettings } = useSWR('system-maintenance', fetchMaintenanceSettings, {
    revalidateOnFocus: true,
  });
  const signupsAllowed = isNewSignupAllowed(systemSettings);
  const signupsClosedMessage = getSignupsClosedMessage(systemSettings);

  const usernameAvailability = useAccountUsernameAvailability(username, {
    enabled: step === 'username' && signupsAllowed,
  });
  const usernameStatus = usernameAvailability.status;

  const redirectParam = searchParams.get('redirect');
  const safeRedirectTarget = safePostAuthPath(redirectParam, '');
  const redirectBanner = getAuthRedirectBanner(redirectParam);

  useEffect(() => {
    if (step === 'mfa') {
      const t = window.setTimeout(() => mfaInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    if (step === 'username') {
      const t = window.setTimeout(() => nameInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [step]);

  useEffect(() => {
    if (step === 'username' || step === 'onboarding' || step === 'ready' || loading) return;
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
  }, [step, loading, navigate, redirectParam]);

  useEffect(() => {
    if (step !== 'username' || usernameStatus !== 'taken') {
      setUsernameSuggestions([]);
      return;
    }
    let cancelled = false;
    setUsernameSuggestions([]);
    void StorageService.suggestAvailableAccountUsernames(usernameAvailability.normalizedUsername)
      .then((suggestions) => {
        if (!cancelled) setUsernameSuggestions(suggestions);
      })
      .catch(() => {
        if (!cancelled) setUsernameSuggestions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [step, usernameStatus, usernameAvailability.normalizedUsername]);

  const finishExistingUserLogin = async (user: SupabaseAuthUser, fallbackEmail: string) => {
    if (!supabase) return;

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2') {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totp = factors?.totp?.find((f) => f.status === 'verified');
      if (totp) {
        setMfaFactorId(totp.id);
        setMfaCode('');
        setEmail(user.email || fallbackEmail);
        setStep('mfa');
        setInfo('Enter the 6-digit code from your authenticator app to finish signing in.');
        return;
      }
    }

    const resolvedEmail = user.email || fallbackEmail;
    const userMeta = (user.user_metadata ?? {}) as {
      full_name?: string;
      username?: string;
      persona?: string;
      interests?: string[];
      heard_from?: string;
    };

    StorageService.setActiveUser({
      id: user.id,
      email: resolvedEmail,
      username: userMeta.username || undefined,
    });
    void StorageService.syncSignupDetails({
      userId: user.id,
      email: resolvedEmail,
      displayName: userMeta.full_name || undefined,
      username: userMeta.username || undefined,
      persona: userMeta.persona || undefined,
      interests: Array.isArray(userMeta.interests) ? userMeta.interests : undefined,
      heardFrom: userMeta.heard_from || undefined,
    });

    setStage('verifying');
    const admin = await verifyAdmin(resolvedEmail, user.id);
    navigate(resolveAuthRedirect(redirectParam, Boolean(admin)));
  };

  const checkEmailExistsOnServer = async (cleanEmail: string): Promise<boolean | null> => {
    if (!supabase) return null;
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('auth-username-login', {
        body: { action: 'check_email', email: cleanEmail },
      });
      if (fnErr || typeof data?.exists !== 'boolean') return null;
      return data.exists;
    } catch {
      return null;
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isSupabaseConfigured || !supabase) {
      setError('Authentication is temporarily unavailable. Please try again later.');
      return;
    }

    const parsed = classifyAuthIdentifier(identifier);
    if (parsed.kind === 'empty') {
      setError('Please enter your email or username.');
      return;
    }
    if (parsed.kind === 'invalid_email' || parsed.kind === 'invalid_username') {
      setError(parsed.error);
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setStage('signing');
    triggerHaptic('selection');

    try {
      if (parsed.kind === 'username') {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke(
          'auth-username-login',
          {
            body: { username: parsed.value, password },
          },
        );

        if (fnErr) {
          // Reuse existing username availability check to distinguish non-existent username.
          try {
            const available = await StorageService.checkAccountUsernameAvailabilityFast(
              parsed.value,
            );
            if (available) {
              setError('No account found. Enter your email to sign up.');
              return;
            }
          } catch {
            // Fall through to generic network error
          }
          throw fnErr;
        }

        const status = (fnData as { status?: string } | null)?.status;
        if (status === 'not_found') {
          setError('No account found. Enter your email to sign up.');
          return;
        }
        if (status === 'wrong_password') {
          setError('Wrong password');
          return;
        }
        if (status === 'email_not_confirmed') {
          setError(
            'Your email is not confirmed yet. Please check your inbox for the confirmation link.',
          );
          return;
        }
        if (status === 'rate_limited') {
          setError('Too many attempts. Please wait a minute and try again.');
          return;
        }
        if (
          status === 'ok' &&
          fnData &&
          typeof fnData === 'object' &&
          'session' in fnData &&
          (fnData as { session?: { access_token?: string; refresh_token?: string } }).session
            ?.access_token &&
          (fnData as { session?: { access_token?: string; refresh_token?: string } }).session
            ?.refresh_token
        ) {
          const sess = (
            fnData as { session: { access_token: string; refresh_token: string } }
          ).session;
          const { data: sessionData, error: setSessionErr } =
            await supabase.auth.setSession({
              access_token: sess.access_token,
              refresh_token: sess.refresh_token,
            });
          if (setSessionErr || !sessionData?.user) {
            throw setSessionErr || new Error('Sign-in did not return a user.');
          }
          await finishExistingUserLogin(sessionData.user, sessionData.user.email || '');
          return;
        }

        throw new Error(
          (fnData as { message?: string } | null)?.message ||
            'Failed to sign in. Please try again.',
        );
      }

      // Email flow: try signing in first
      const cleanEmail = parsed.value;
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (!signInError && signInData?.user) {
        await finishExistingUserLogin(signInData.user, cleanEmail);
        return;
      }

      const signInMsg = signInError?.message || '';
      if (/email not confirmed/i.test(signInMsg)) {
        setError(
          'Your email is not confirmed yet. Please check your inbox for the confirmation link.',
        );
        return;
      }
      if (/rate limit|too many/i.test(signInMsg)) {
        setError('Too many attempts. Please wait a minute and try again.');
        return;
      }
      if (/network|fetch/i.test(signInMsg)) {
        setError('Network problem. Please check your internet connection and try again.');
        return;
      }
      if (!/invalid login credentials/i.test(signInMsg) && signInError) {
        throw signInError;
      }

      // Invalid login credentials: distinguish existing user (wrong password) vs new email
      if (password.length < 8) {
        const exists = await checkEmailExistsOnServer(cleanEmail);
        if (exists) {
          setError('Wrong password');
          return;
        }
        if (!signupsAllowed) {
          setError(signupsClosedMessage);
          return;
        }
        setError('Password must be at least 8 characters.');
        return;
      }

      if (!signupsAllowed) {
        const exists = await checkEmailExistsOnServer(cleanEmail);
        if (exists) {
          setError('Wrong password');
        } else {
          setError(signupsClosedMessage);
        }
        return;
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });

      if (signUpError) {
        if (/already registered|already exists|already been/i.test(signUpError.message)) {
          setError('Wrong password');
          return;
        }
        throw signUpError;
      }

      // When email confirmation is enabled, Supabase returns an obfuscated user with empty identities
      if (
        signUpData?.user &&
        Array.isArray(signUpData.user.identities) &&
        signUpData.user.identities.length === 0
      ) {
        setError('Wrong password');
        return;
      }

      if (!signUpData?.user) {
        throw new Error('Account creation failed. Please try again.');
      }

      triggerHaptic('success');

      if (!signUpData.session) {
        setInfo(
          `Account created. Check ${cleanEmail} for the confirmation link, then sign in.`,
        );
        return;
      }

      setEmail(signUpData.user.email || cleanEmail);
      setSignedUpUserId(signUpData.user.id);
      setStep('username');
    } catch (err: unknown) {
      setError(friendlyLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleUsernameContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isSupabaseConfigured || !supabase) {
      setError('Sign up is temporarily unavailable. Please try again later.');
      return;
    }
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    const usernameValidation = validateAccountUsername(username);
    if (!usernameValidation.ok) {
      setError(usernameValidation.error);
      return;
    }
    const cleanedInputUsername = usernameValidation.clean;

    if (usernameStatus !== 'available') {
      setError(
        usernameStatus === 'taken'
          ? 'This username is already taken. Please pick another one.'
          : usernameStatus === 'error'
            ? usernameAvailability.message || 'Could not check this username. Please try again.'
            : 'Please wait for the username availability check to finish.',
      );
      return;
    }

    setLoading(true);
    triggerHaptic('medium');

    try {
      const stillAvailable = await usernameAvailability.recheck();
      if (!stillAvailable) {
        setError(
          'This username is no longer available or could not be verified. Please check it again.',
        );
        return;
      }

      const { data: updatedData, error: updateErr } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          username: cleanedInputUsername || undefined,
        },
      });

      if (updateErr) {
        if (
          updateErr.code === '23505' ||
          /duplicate key|user_profiles_username_lower_uidx/i.test(updateErr.message)
        ) {
          throw new Error('This username was just claimed. Please choose another one.');
        }
        throw updateErr;
      }

      const userId = updatedData?.user?.id || signedUpUserId;
      const resolvedEmail = updatedData?.user?.email || email.toLowerCase().trim();
      if (!userId) throw new Error('Account session was lost. Please sign in again.');

      StorageService.setActiveUser({
        id: userId,
        email: resolvedEmail,
        business_name: fullName.trim() || 'My Business',
        username: cleanedInputUsername,
      });
      void StorageService.syncSignupDetails({
        userId,
        email: resolvedEmail,
        displayName: fullName.trim() || undefined,
        username: cleanedInputUsername,
      });
      setSignedUpUserId(userId);

      const adminRoute = await verifyAdmin(resolvedEmail, userId);
      if (adminRoute) {
        navigate(resolveAuthRedirect(redirectParam, true));
        return;
      }

      triggerHaptic('success');
      setStep('onboarding');
    } catch (err: unknown) {
      setError((err as { message?: string } | null)?.message || 'Failed to save your username.');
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
            (user.user_metadata as { username?: string } | null)?.username || undefined,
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
    const parsed = classifyAuthIdentifier(identifier);
    if (parsed.kind !== 'email') {
      setError('Enter your email address first, then tap "Forgot password?".');
      return;
    }
    setError(null);
    setInfo(null);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.resetPasswordForEmail(parsed.value, {
          redirectTo: `${appUrl}/reset-password`,
        });
      } catch {
        // Keep message consistent to avoid leaking account existence.
      }
      setInfo(
        `If an account exists for ${parsed.value}, a password reset link is on its way. Check your inbox.`,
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
    triggerHaptic('selection');
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${appUrl}${safePostAuthPath(redirectParam, '/dashboard')}`,
        },
      });
      if (oauthErr) {
        setError(
          oauthErr.message || `Could not continue with ${provider}. Please try again.`,
        );
      }
    } catch (err) {
      console.warn('OAuth error:', err);
      setError(
        (err as { message?: string } | null)?.message ||
          `Could not continue with ${provider}. Please try again.`,
      );
    }
  };

  // Explicit theme-driven classes (matches original LoginPage / SignupPage 1:1)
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
  const eyeBtnClass = isDark
    ? 'text-[#8E8E93] hover:text-white'
    : 'text-[#8E8E93] hover:text-[#111113]';
  const cardClass = isDark
    ? 'border-white/[0.08] bg-[#161618]'
    : 'border-black/[0.07] bg-white shadow-[0_8px_28px_rgba(0,0,0,0.05)]';

  return (
    <div
      className={`relative flex min-h-svh w-full flex-col transition-colors ${pageClass}`}
    >
      {/* Subtle floating back & theme controls */}
      <div className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => {
            if (step === 'mfa') {
              setStep('auth');
              setMfaFactorId(null);
              setMfaCode('');
              setError(null);
              setInfo(null);
            } else {
              goBack();
            }
          }}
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

      {/* Centered Minimal Column */}
      <main
        className={`mx-auto flex w-full flex-1 flex-col items-center justify-center px-6 py-16 ${
          step === 'onboarding' || step === 'ready' ? 'max-w-[520px]' : 'max-w-[392px]'
        }`}
      >
        {step === 'ready' ? (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`w-full rounded-[26px] border p-6 sm:p-8 text-center ${cardClass}`}
            aria-label="Account ready"
          >
            <AnimatedSuccessCheckmark />
            <h1
              className={`mt-3 text-[26px] font-bold leading-[1.15] tracking-[-0.025em] ${
                isDark ? 'text-white' : 'text-[#111113]'
              }`}
            >
              You&apos;re all set
            </h1>
            <p className={`mt-2 text-[14px] leading-[1.45] ${footerTextClass}`}>
              Your Linkos account is ready. Pick a template or jump straight into your workspace.
            </p>

            <div
              className={`mt-6 overflow-hidden rounded-[18px] border text-left divide-y ${
                isDark
                  ? 'border-white/[0.08] bg-white/[0.03] divide-white/[0.07]'
                  : 'border-black/[0.07] bg-[#F9F9FB] divide-black/[0.06]'
              }`}
            >
              {SUCCESS_FEATURES.map(({ icon, color, title, sub }) => (
                <div key={title} className="flex items-center gap-3.5 px-4 py-3.5">
                  <IosIcon icon={icon} color={color} size="row" />
                  <div className="min-w-0">
                    <p
                      className={`text-[14.5px] font-semibold tracking-[-0.01em] ${
                        isDark ? 'text-white' : 'text-[#111113]'
                      }`}
                    >
                      {title}
                    </p>
                    <p className={`text-[12.5px] ${footerTextClass}`}>{sub}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => navigate(safeRedirectTarget || '/dashboard/websites/new')}
                className="d21-btn-primary flex h-[48px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white cursor-pointer"
              >
                <span>{safeRedirectTarget ? 'Continue where you left off' : 'Go to Dashboard'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate(safeRedirectTarget ? '/dashboard' : '/templates')}
                className={`flex h-[48px] w-full items-center justify-center rounded-full border text-[15px] font-medium transition-colors cursor-pointer ${googlePillClass}`}
              >
                {safeRedirectTarget ? 'Go to Dashboard' : 'Browse Templates'}
              </button>
            </div>
          </motion.section>
        ) : step === 'onboarding' ? (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={`w-full rounded-[26px] border p-6 sm:p-8 ${cardClass}`}
            aria-label="Account preferences"
          >
            <h1
              className={`text-[24px] font-bold leading-[1.2] tracking-[-0.02em] ${
                isDark ? 'text-white' : 'text-[#111113]'
              }`}
            >
              Personalize your workspace
            </h1>
            <p className={`mt-1.5 text-[14px] leading-[1.45] ${footerTextClass}`}>
              Tell us a little about what you&apos;re building so we can tailor your templates.
            </p>

            <p
              className={`mt-6 text-[13px] font-semibold ${
                isDark ? 'text-white' : 'text-[#111113]'
              }`}
            >
              What best describes you?
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {PERSONAS.map(({ id, icon, color, title, sub }) => {
                const on = persona === id;
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => {
                      triggerHaptic('selection');
                      setPersona(id);
                    }}
                    aria-pressed={on}
                    className={`flex items-start gap-3 rounded-[16px] border p-3.5 text-left transition-all cursor-pointer ${
                      on
                        ? 'border-[#007AFF] bg-[#007AFF]/10 ring-2 ring-[#007AFF]/20'
                        : isDark
                          ? 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]'
                          : 'border-black/[0.08] bg-[#F9F9FB] hover:bg-[#F0F0F3]'
                    }`}
                  >
                    <IosIcon icon={icon} color={color} size="row" />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-[14px] font-semibold ${
                          isDark ? 'text-white' : 'text-[#111113]'
                        }`}
                      >
                        {title}
                      </span>
                      <span className={`block text-[12px] leading-snug ${footerTextClass}`}>
                        {sub}
                      </span>
                    </span>
                    {on && (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#007AFF]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            <p
              className={`mt-6 text-[13px] font-semibold ${
                isDark ? 'text-white' : 'text-[#111113]'
              }`}
            >
              What are you interested in?
            </p>
            <p className={`text-[12px] ${footerTextClass}`}>Select as many as you like.</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {INTERESTS.map(({ id, icon, color, label }) => {
                const on = interests.includes(id);
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => {
                      triggerHaptic('selection');
                      setInterests(
                        on ? interests.filter((i) => i !== id) : [...interests, id],
                      );
                    }}
                    aria-pressed={on}
                    className={`flex items-center gap-2.5 rounded-[14px] border px-3 py-2.5 text-left transition-all cursor-pointer ${
                      on
                        ? 'border-[#007AFF] bg-[#007AFF]/10 ring-2 ring-[#007AFF]/20'
                        : isDark
                          ? 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]'
                          : 'border-black/[0.08] bg-[#F9F9FB] hover:bg-[#F0F0F3]'
                    }`}
                  >
                    <IosIcon icon={icon} color={color} size="compact" />
                    <span
                      className={`min-w-0 flex-1 truncate text-[13px] font-medium ${
                        isDark ? 'text-white' : 'text-[#111113]'
                      }`}
                    >
                      {label}
                    </span>
                    {on && <Check className="h-3.5 w-3.5 shrink-0 text-[#007AFF]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <label
              htmlFor="heard-about"
              className={`mt-6 block text-[13px] font-semibold ${
                isDark ? 'text-white' : 'text-[#111113]'
              }`}
            >
              How did you hear about us?
            </label>
            <div className="relative mt-1.5">
              <select
                id="heard-about"
                value={heardAbout}
                onChange={(e) => setHeardAbout(e.target.value)}
                className={`h-[48px] w-full appearance-none rounded-full border pl-4 pr-10 text-[14.5px] focus:outline-none ${inputPillClass} ${
                  heardAbout
                    ? isDark
                      ? 'text-white'
                      : 'text-[#111113]'
                    : 'text-[#8E8E93]'
                }`}
              >
                <option value="">Select an option (optional)</option>
                {HEARD_OPTIONS.map((o) => (
                  <option key={o} value={o} className="text-[#111113]">
                    {o}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                aria-hidden="true"
              />
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(safeRedirectTarget || '/dashboard/websites/new')}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[14.5px] font-medium text-[#007AFF] transition-opacity hover:opacity-75 cursor-pointer"
              >
                Skip for now
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (savingPreferences) return;
                  setSavingPreferences(true);
                  try {
                    await StorageService.saveSignupPreferences({
                      userId: signedUpUserId || undefined,
                      email: email.toLowerCase().trim() || undefined,
                      displayName: fullName.trim() || undefined,
                      username: username.trim() || undefined,
                      persona: persona || undefined,
                      interests,
                      heardFrom: heardAbout || undefined,
                    });
                  } finally {
                    setSavingPreferences(false);
                    setStep('ready');
                  }
                }}
                disabled={!persona || savingPreferences}
                className="d21-btn-primary inline-flex h-[44px] items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {savingPreferences ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </motion.section>
        ) : (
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
              {step === 'username' ? 'Claim your username' : 'Continue to Linkos'}
            </h1>

            {/* Optional redirect notice */}
            {redirectBanner && step === 'auth' && (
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

            {step === 'auth' && (
              <>
                {/* Continue with Google Pill Button */}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleSocial('google')}
                  className={`mt-8 flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full border text-[15.5px] font-medium transition-colors active:scale-[0.99] disabled:opacity-60 cursor-pointer ${googlePillClass}`}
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
              </>
            )}

            <div className={`w-full ${step === 'auth' ? '' : 'mt-7'}`}>
              <AnimatePresence mode="wait" initial={false}>
                {step === 'auth' && (
                  <motion.form
                    key="step-auth"
                    onSubmit={handleAuthSubmit}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full space-y-3"
                  >
                    {/* Email or Username Pill */}
                    <div
                      className={`flex h-[52px] w-full items-center rounded-full border px-5 transition-colors ${inputPillClass}`}
                    >
                      <label htmlFor="auth-identifier" className="sr-only">
                        Email or Username
                      </label>
                      <input
                        id="auth-identifier"
                        type="text"
                        required
                        maxLength={254}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Email or username"
                        autoComplete="username"
                        disabled={loading}
                        className={`min-w-0 flex-1 bg-transparent text-[15.5px] focus:outline-none disabled:opacity-60 ${inputTextClass}`}
                      />
                    </div>

                    {/* Password Pill */}
                    <div
                      className={`flex h-[52px] w-full items-center rounded-full border pl-5 pr-2 transition-colors ${inputPillClass}`}
                    >
                      <label htmlFor="auth-password" className="sr-only">
                        Password
                      </label>
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        autoComplete="current-password"
                        disabled={loading}
                        className={`min-w-0 flex-1 bg-transparent pr-1 text-[15.5px] focus:outline-none disabled:opacity-60 ${inputTextClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${eyeBtnClass}`}
                      >
                        {showPassword ? (
                          <EyeOff className="h-[17px] w-[17px]" aria-hidden="true" />
                        ) : (
                          <Eye className="h-[17px] w-[17px]" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {/* Single Continue Button with Loading State */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="d21-btn-primary mt-1 flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[15.5px] font-semibold text-white disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>
                            {stage === 'verifying' ? 'Checking...' : 'Continuing...'}
                          </span>
                        </>
                      ) : (
                        <span>Continue</span>
                      )}
                    </button>

                    {/* Forgot password? link */}
                    <div className="flex justify-center pt-0.5">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void handleForgotPassword()}
                        className={`text-[13px] font-medium transition-colors disabled:opacity-60 cursor-pointer ${mutedBtnClass}`}
                      >
                        Forgot password?
                      </button>
                    </div>
                  </motion.form>
                )}

                {step === 'username' && (
                  <motion.form
                    key="step-username"
                    onSubmit={handleUsernameContinue}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full space-y-3"
                  >
                    {/* Created account email summary row */}
                    <div
                      className={`flex h-[42px] w-full items-center justify-between gap-2 rounded-full border px-4 text-[13.5px] ${emailSummaryClass}`}
                    >
                      <span className="truncate">{email}</span>
                      <span className="shrink-0 font-medium text-[#34C759]">
                        Account created
                      </span>
                    </div>

                    {/* Full Name Pill */}
                    <div
                      className={`flex h-[52px] w-full items-center rounded-full border px-5 transition-colors ${inputPillClass}`}
                    >
                      <label htmlFor="auth-full-name" className="sr-only">
                        Full name
                      </label>
                      <input
                        ref={nameInputRef}
                        id="auth-full-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full name"
                        autoComplete="name"
                        disabled={loading}
                        className={`min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none ${inputTextClass}`}
                      />
                    </div>

                    {/* Username Pill + Live Availability (reused untouched) */}
                    <div>
                      <div
                        className={`flex h-[52px] w-full items-center rounded-full border pl-5 pr-4 transition-colors ${inputPillClass} ${
                          usernameStatus === 'available'
                            ? '!border-[#34C759]/60'
                            : usernameStatus === 'taken' ||
                                usernameStatus === 'invalid' ||
                                usernameStatus === 'error'
                              ? '!border-[#FF453A]/60'
                              : ''
                        }`}
                      >
                        <label htmlFor="auth-username" className="sr-only">
                          Username
                        </label>
                        <span
                          aria-hidden="true"
                          className={`mr-1 text-[15px] font-medium select-none ${dividerTextClass}`}
                        >
                          @
                        </span>
                        <input
                          id="auth-username"
                          type="text"
                          required
                          maxLength={30}
                          value={username}
                          onChange={(e) => {
                            setUsername(sanitizeAccountUsernameInput(e.target.value));
                            setUsernameSuggestions([]);
                          }}
                          placeholder="username"
                          autoComplete="username"
                          disabled={loading}
                          className={`min-w-0 flex-1 bg-transparent pr-2 text-[15px] focus:outline-none ${inputTextClass}`}
                        />
                        {usernameStatus === 'checking' && (
                          <Loader2
                            className="h-4 w-4 shrink-0 animate-spin text-[#8E8E93]"
                            aria-hidden="true"
                          />
                        )}
                        {usernameStatus === 'available' && (
                          <Check
                            className="h-4 w-4 shrink-0 text-[#34C759]"
                            strokeWidth={2.5}
                            aria-hidden="true"
                          />
                        )}
                        {(usernameStatus === 'taken' ||
                          usernameStatus === 'invalid' ||
                          usernameStatus === 'error') && (
                          <AlertCircle
                            className="h-4 w-4 shrink-0 text-[#FF453A]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {(usernameStatus !== 'idle' || username.length > 0) && (
                        <div className="mt-1.5 px-3 flex items-center justify-between gap-2 text-[11.5px]">
                          {usernameStatus === 'available' && (
                            <span className="font-medium text-[#30D158]">
                              Username is available
                            </span>
                          )}
                          {usernameStatus === 'taken' && (
                            <span className="font-medium text-[#FF453A]">
                              This username is taken
                            </span>
                          )}
                          {usernameStatus === 'checking' && (
                            <span className={footerTextClass}>Checking availability...</span>
                          )}
                          {(usernameStatus === 'invalid' || usernameStatus === 'error') && (
                            <span className="font-medium text-[#FF453A]">
                              {usernameAvailability.message}
                            </span>
                          )}
                          {usernameStatus === 'idle' && username.length > 0 && (
                            <span className={footerTextClass}>4–30 letters, numbers, hyphens</span>
                          )}
                        </div>
                      )}

                      {usernameStatus === 'taken' && usernameSuggestions.length > 0 && (
                        <div
                          className={`mt-2 rounded-2xl border px-3.5 py-2.5 ${
                            isDark
                              ? 'border-[#FF9F0A]/30 bg-[#FF9F0A]/10'
                              : 'border-[#FF9500]/30 bg-[#FF9500]/[0.08]'
                          }`}
                        >
                          <p className={`text-[11.5px] font-medium ${footerTextClass}`}>
                            Try one of these:
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {usernameSuggestions.map((suggestion) => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => {
                                  triggerHaptic('selection');
                                  setUsername(suggestion);
                                }}
                                className={`rounded-full border px-2.5 py-1 font-mono text-[11.5px] font-medium transition-colors cursor-pointer ${googlePillClass}`}
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || usernameStatus !== 'available'}
                      className="d21-btn-primary mt-1 flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[15.5px] font-semibold text-white disabled:opacity-55 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <span>Continue</span>
                      )}
                    </button>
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
                      <label htmlFor="auth-mfa-code" className="sr-only">
                        6-digit authenticator code
                      </label>
                      <input
                        ref={mfaInputRef}
                        id="auth-mfa-code"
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
                        className="d21-btn-primary inline-flex h-[44px] shrink-0 items-center justify-center rounded-full px-6 text-[15px] font-semibold text-white disabled:opacity-60 cursor-pointer"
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
                          setStep('auth');
                          setMfaFactorId(null);
                          setMfaCode('');
                          setError(null);
                          setInfo(null);
                        }}
                        className={`text-[13px] font-medium transition-colors cursor-pointer ${mutedBtnClass}`}
                      >
                        Back to sign-in
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {step === 'auth' && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleSocial('github')}
                className={`mt-6 text-[15.5px] font-medium transition-colors disabled:opacity-60 cursor-pointer ${mutedBtnClass}`}
              >
                Continue with GitHub
              </button>
            )}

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
          </motion.div>
        )}
      </main>
    </div>
  );
};
