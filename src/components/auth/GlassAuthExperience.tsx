import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Clock,
  Code2,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Headset,
  LayoutGrid,
  LayoutTemplate,
  Link2,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  MoreHorizontal,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { LinkosBrand } from '../common/LinkOsLogo';
import type { SocialProvider } from './AuthShell';
import useSWR from 'swr';
import { StorageService } from '../../lib/storage';
import { appUrl, supabase, isSupabaseConfigured } from '../../lib/supabase';
import { sanitizeAccountUsernameInput, validateAccountUsername } from '../../lib/accountUsername';
import { useAccountUsernameAvailability } from '../../hooks/useAccountUsernameAvailability';
import { verifyAdmin } from '../../lib/adminAuth';
import {
  readPersistedSupabaseSessionUser,
  resolveAuthRedirect,
  safePostAuthPath,
} from '../../lib/authSession';
import { supabaseAuthStorage } from '../../lib/volatileStorage';
import { fetchMaintenanceSettings } from '../../lib/maintenance';
import { getSignupsClosedMessage, isNewSignupAllowed } from '../../lib/aboutTeam';
import { getAuthRedirectBanner } from '../../lib/feedbackBoard';
import { ScrollReveal } from '../landing/ScrollMotion';
import { AnimatedSuccessCheckmark } from './AnimatedSuccessCheckmark';
import { useSmartBack } from '../../hooks/useSmartBack';
import { ProgressiveBlur } from '../common/ProgressiveBlur';

export type AuthMode = 'login' | 'signup';

const AUTH_BG_VIDEO = '/assets/aistudio/motionsites-background-0d05813f_f20b016b.mp4';
const AUTH_BG_POSTER = '/assets/aistudio/auth-bg-poster.webp';

interface GlassAuthExperienceProps {
  initialMode: AuthMode;
}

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

const DESKTOP_HIGHLIGHTS: Array<{
  icon: React.ElementType;
  color: IosIconColor;
  title: string;
  desc: string;
}> = [
  {
    icon: LayoutTemplate,
    color: 'blue',
    title: '50+ Industry Templates',
    desc: 'Launch a café, salon, retail shop, or portfolio page in under 5 minutes.',
  },
  {
    icon: Sparkles,
    color: 'green',
    title: '1-Click WhatsApp & QR Orders',
    desc: 'Turn page visits and table scans directly into customer inquiries.',
  },
  {
    icon: Globe,
    color: 'purple',
    title: 'Live Analytics & Custom Domain',
    desc: 'Track page views, clicks, and conversions from one workspace.',
  },
];

const DESKTOP_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Templates', to: '/templates' },
  { label: 'Features', to: '/features' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Help', to: '/help' },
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

const GithubMark = () => (
  <svg className="h-[18px] w-[18px] shrink-0 fill-[#1C1C1E]" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const DiscordMark = () => (
  <svg className="h-[18px] w-[18px] shrink-0 fill-[#5865F2]" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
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

/** Authentic 51×31px Apple iOS spring toggle switch */
const IosSpringSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label?: string;
  ariaLabel?: string;
}> = ({ checked, onChange, label, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel || label}
    onClick={onChange}
    className="inline-flex min-h-[44px] items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 rounded-xl"
  >
    <span
      className="ios-switch-track shrink-0"
      style={{ backgroundColor: checked ? '#34C759' : 'rgba(120, 120, 128, 0.22)' }}
    >
      <span
        className="ios-switch-thumb"
        style={{ transform: checked ? 'translateX(20px)' : 'translateX(0px)' }}
      />
    </span>
    {label && <span className="text-[14px] font-medium text-[#3C3C43] select-none">{label}</span>}
  </button>
);

export const GlassAuthExperience: React.FC<GlassAuthExperienceProps> = ({ initialMode }) => {
  const navigate = useNavigate();
  const goBack = useSmartBack('/');
  const [searchParams] = useSearchParams();
  const initialQueryUsername = sanitizeAccountUsernameInput(searchParams.get('username') || '');
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [signupStep, setSignupStep] = useState<1 | 2 | 3>(1);

  // Shared & mode-specific form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState(initialQueryUsername);
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);

  // Post-signup onboarding preferences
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
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  const { data: systemSettings } = useSWR('system-maintenance', fetchMaintenanceSettings, {
    revalidateOnFocus: true,
  });
  const signupsAllowed = isNewSignupAllowed(systemSettings);
  const signupsClosedMessage = getSignupsClosedMessage(systemSettings);
  const isSignupPaused = mode === 'signup' && !signupsAllowed;
  const usernameAvailability = useAccountUsernameAvailability(username, { enabled: mode === 'signup' });
  const usernameStatus = usernameAvailability.status;

  useEffect(() => {
    setMode(initialMode);
    setSignupStep(1);
    setError(null);
    setInfo(null);
  }, [initialMode]);

  const redirectParam = searchParams.get('redirect');
  const safeRedirectTarget = safePostAuthPath(redirectParam, '');
  const redirectBanner = getAuthRedirectBanner(redirectParam);

  useEffect(() => {
    if (signupStep !== 1 || loading) return;
    const active =
      StorageService.getActiveUser() || readPersistedSupabaseSessionUser(supabaseAuthStorage);
    if (!active?.id) return;
    let cancelled = false;
    void verifyAdmin(active.email, active.id)
      .then((adminRoute) => {
        if (cancelled) return;
        navigate(resolveAuthRedirect(redirectParam, Boolean(adminRoute)), { replace: true });
      })
      .catch(() => {
        if (!cancelled) {
          navigate(resolveAuthRedirect(redirectParam, false), { replace: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [signupStep, loading, navigate, redirectParam]);

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode && signupStep === 1) return;
    setMode(nextMode);
    setSignupStep(1);
    setError(null);
    setInfo(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
    const targetPath = nextMode === 'login' ? '/login' : '/signup';
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      navigate(`${targetPath}${window.location.search || ''}`, { replace: true });
    }
  };

  // Offer alternatives only after the shared availability check reports a collision.
  useEffect(() => {
    if (mode !== 'signup' || usernameStatus !== 'taken') {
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
  }, [mode, usernameStatus, usernameAvailability.normalizedUsername]);

  const pwChecks = [
    { ok: password.length >= 8, label: '8+ chars' },
    { ok: /[a-zA-Z]/.test(password) && /\d/.test(password), label: 'Letter & number' },
    { ok: confirmPassword.length > 0 && password === confirmPassword, label: 'Passwords match' },
  ];

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!isSupabaseConfigured || !supabase) {
      setError('Login is temporarily unavailable. Please try again later.');
      return;
    }
    setLoading(true);
    setStage('signing');

    const cleanEmail = email.toLowerCase().trim();

    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (authError) throw authError;

        if (data?.user) {
          const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
          if (aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2') {
            const { data: factors } = await supabase.auth.mfa.listFactors();
            const totp = factors?.totp?.find((f) => f.status === 'verified');
            if (totp) {
              setMfaFactorId(totp.id);
              setMfaCode('');
              setInfo('Enter the 6-digit code from your authenticator app to finish signing in.');
              return;
            }
          }

          StorageService.setActiveUser({
            id: data.user.id,
            email: data.user.email || cleanEmail,
            username: (data.user.user_metadata as { username?: string } | null)?.username || undefined,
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
            interests: Array.isArray(userMeta.interests) ? userMeta.interests : undefined,
            heardFrom: userMeta.heard_from || undefined,
          });

          setStage('verifying');
          const admin = await verifyAdmin(data.user.email || cleanEmail, data.user.id);
          navigate(resolveAuthRedirect(searchParams.get('redirect'), Boolean(admin)));
          return;
        }

        throw new Error('Sign-in did not return a user. Please try again.');
      }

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
          username: (user.user_metadata as { username?: string } | null)?.username || undefined,
        });
        const admin = await verifyAdmin(user.email || email.toLowerCase().trim(), user.id);
        navigate(resolveAuthRedirect(searchParams.get('redirect'), Boolean(admin)));
      }
    } catch (err: unknown) {
      setError(friendlyLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!signupsAllowed) {
      setError(signupsClosedMessage);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Sign up is temporarily unavailable. Please try again later.');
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

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please double-check both fields.');
      return;
    }

    if (!agreed) {
      setError('Please agree to the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);

    try {
      const cleanEmail = email.toLowerCase().trim();
      const stillAvailable = await usernameAvailability.recheck();
      if (!stillAvailable) {
        setError('This username is no longer available or could not be verified. Please check it again.');
        return;
      }
      const derivedUsername = cleanedInputUsername;

      if (isSupabaseConfigured && supabase) {
        const { data, error: authError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              username: derivedUsername || undefined,
            },
          },
        });

        if (authError) {
          if (/already registered|already exists|already been/i.test(authError.message)) {
            throw new Error(
              'This email is already registered. Please sign in instead or use "Forgot password?".'
            );
          }
          if (authError.code === '23505' || /duplicate key|user_profiles_username_lower_uidx/i.test(authError.message)) {
            throw new Error('This username was just claimed. Please choose another one.');
          }
          throw authError;
        }
        if (!data.user) throw new Error('Account creation failed. Please try again.');

        if (!data.session) {
          setInfo(`Account created. Check ${cleanEmail} for the confirmation link, then sign in.`);
          return;
        }

        const resolvedEmail = data.user.email || cleanEmail;
        StorageService.setActiveUser({
          id: data.user.id,
          email: resolvedEmail,
          business_name: fullName.trim() || 'My Business',
          username: derivedUsername,
        });
        void StorageService.syncSignupDetails({
          userId: data.user.id,
          email: resolvedEmail,
          displayName: fullName.trim() || undefined,
          username: derivedUsername,
        });
        setSignedUpUserId(data.user.id);
        const adminRoute = await verifyAdmin(resolvedEmail, data.user.id);
        if (adminRoute) {
          navigate(resolveAuthRedirect(searchParams.get('redirect'), true));
          return;
        }
        setSignupStep(2);
        return;
      }

    } catch (err: unknown) {
      setError((err as { message?: string } | null)?.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your email address above first, then tap "Forgot password?".');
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
        // Supabase hides whether the email exists — always show a consistent message.
      }
      setInfo(`If an account exists for ${cleanEmail}, a password reset link is on its way. Check your inbox.`);
    } else {
      setInfo('Password reset works once you are online.');
    }
  };

  const handleSocial = async (provider: SocialProvider) => {
    setError(null);
    if (mode === 'signup' && !signupsAllowed) {
      setError(signupsClosedMessage);
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Social login is temporarily unavailable. Please try again later.');
      return;
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { error: oauthErr } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: `${appUrl}${safePostAuthPath(searchParams.get('redirect'), '/dashboard')}`,
          },
        });
        if (oauthErr) {
          setError(oauthErr.message || `Could not sign in with ${provider}. Please try again.`);
          return;
        }
        return;
      } catch (err) {
        console.warn('OAuth error:', err);
        setError(
          (err as { message?: string } | null)?.message ||
            `Could not sign in with ${provider}. Please try again.`,
        );
      }
    }
  };

  return (
    <div className="ios-glass-canvas flex flex-col overflow-x-clip">
      {/* Full-bleed compressed 720p faststart motion video backdrop with instant WebP poster */}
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

      {/* Sticky Frosted Apple iOS Navigation Bar (Mobile + Desktop — without Linkos top-bar logo) */}
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-20" />
      <header className="ios-glass-nav sticky top-0 z-30">
        {/* Mobile & Tablet Bar (< lg) */}
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => goBack()}
            className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-medium text-[#007AFF] transition-opacity hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5 -ml-1.5" strokeWidth={2.2} aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 text-[15px] font-semibold text-[#007AFF] transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
          >
            {mode === 'login' ? 'Sign Up' : 'Login'}
          </button>
        </div>

        {/* Desktop Frosted Top Bar (lg+) */}
        <div className="mx-auto hidden h-16 max-w-6xl items-center justify-between gap-8 px-8 lg:flex">
          <nav className="flex items-center gap-7 text-[14px] font-medium text-[#3C3C43]" aria-label="Primary">
            {DESKTOP_NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="transition-colors hover:text-[#1C1C1E] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
            className="ios-glass-cta inline-flex !h-10 items-center justify-center !rounded-xl px-4 text-[14px] font-semibold text-white whitespace-nowrap shrink-0"
          >
            {mode === 'login' ? 'Sign Up' : 'Login'}
          </button>
        </div>
      </header>

      {/* Main Responsive Auth Surface: Centered Sheet on Mobile, Wide 2-Column Split on Desktop */}
      <main
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col justify-center px-4 pt-8 pb-12 sm:px-6 sm:pt-10 sm:pb-14 lg:px-8 lg:py-10 ${
          mode === 'signup' && signupStep > 1 ? 'max-w-[464px] lg:max-w-[640px]' : 'max-w-[464px] lg:max-w-6xl'
        }`}
      >
        {mode === 'signup' && signupStep === 3 ? (
          /* ---------------- Post-Signup Step 3: Account Ready (Glass) ---------------- */
          <motion.section
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="ios-glass-card mx-auto w-full max-w-[540px] p-6 sm:p-8 lg:p-10 text-center"
            aria-label="Account ready"
          >
            <AnimatedSuccessCheckmark />

            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-[#1C1C1E]"
            >
              You&apos;re all set
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 text-[15px] leading-[1.45] text-[#6E6E73]"
            >
              Your Linkos account is ready. Pick a template or jump straight into your workspace.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 overflow-hidden rounded-[18px] border border-white/80 bg-white/55 text-left divide-y divide-black/[0.06]"
            >
              {SUCCESS_FEATURES.map(({ icon, color, title, sub }, idx) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, delay: 0.4 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3.5 px-4 py-3.5"
                >
                  <IosIcon icon={icon} color={color} size="row" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{title}</p>
                    <p className="text-[13px] text-[#6E6E73]">{sub}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 space-y-3"
            >
              <button
                type="button"
                onClick={() => navigate(safeRedirectTarget || '/dashboard/websites/new')}
                className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
              >
                <span>{safeRedirectTarget ? 'Continue where you left off' : 'Go to Dashboard'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate(safeRedirectTarget ? '/dashboard' : '/templates')}
                className="ios-glass-pill flex h-[50px] w-full items-center justify-center text-[15px] font-semibold text-[#1C1C1E]"
              >
                {safeRedirectTarget ? 'Go to Dashboard' : 'Browse Templates'}
              </button>
            </motion.div>
          </motion.section>
        ) : mode === 'signup' && signupStep === 2 ? (
          /* ---------------- Post-Signup Step 2: Preferences (Glass) ---------------- */
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="ios-glass-card p-6 sm:p-8"
            aria-label="Account preferences"
          >
            <h1 className="text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1C1C1E]">
              Personalize your workspace
            </h1>
            <p className="mt-1.5 text-[14px] leading-[1.45] text-[#6E6E73]">
              Tell us a little about what you&apos;re building so we can tailor your templates.
            </p>

            <p className="mt-6 text-[13px] font-semibold text-[#1C1C1E]">What best describes you?</p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {PERSONAS.map(({ id, icon, color, title, sub }) => {
                const on = persona === id;
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setPersona(id)}
                    aria-pressed={on}
                    className={`flex items-start gap-3 rounded-[16px] border p-3.5 text-left transition-all ${
                      on
                        ? 'border-[#007AFF] bg-[#007AFF]/[0.08] ring-2 ring-[#007AFF]/20'
                        : 'border-white/80 bg-white/60 hover:bg-white/85'
                    }`}
                  >
                    <IosIcon icon={icon} color={color} size="row" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold text-[#1C1C1E]">{title}</span>
                      <span className="block text-[12px] leading-snug text-[#6E6E73]">{sub}</span>
                    </span>
                    {on && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#007AFF]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <p className="mt-6 text-[13px] font-semibold text-[#1C1C1E]">What are you interested in?</p>
            <p className="text-[12px] text-[#6E6E73]">Select as many as you like.</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {INTERESTS.map(({ id, icon, color, label }) => {
                const on = interests.includes(id);
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setInterests(on ? interests.filter((i) => i !== id) : [...interests, id])}
                    aria-pressed={on}
                    className={`flex items-center gap-2.5 rounded-[14px] border px-3 py-2.5 text-left transition-all ${
                      on
                        ? 'border-[#007AFF] bg-[#007AFF]/[0.08] ring-2 ring-[#007AFF]/20'
                        : 'border-white/80 bg-white/60 hover:bg-white/85'
                    }`}
                  >
                    <IosIcon icon={icon} color={color} size="compact" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#1C1C1E]">{label}</span>
                    {on && <Check className="h-3.5 w-3.5 shrink-0 text-[#007AFF]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <label htmlFor="heard-about" className="mt-6 block text-[13px] font-semibold text-[#1C1C1E]">
              How did you hear about us?
            </label>
            <div className="relative mt-1.5">
              <select
                id="heard-about"
                value={heardAbout}
                onChange={(e) => setHeardAbout(e.target.value)}
                className={`ios-glass-input w-full appearance-none pl-4 pr-10 text-[15px] ${
                  heardAbout ? 'text-[#1C1C1E]' : 'text-[#8E8E93]'
                }`}
              >
                <option value="">Select an option (optional)</option>
                {HEARD_OPTIONS.map((o) => (
                  <option key={o} value={o} className="text-[#1C1C1E]">
                    {o}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                aria-hidden="true"
              />
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(safeRedirectTarget || '/dashboard/websites/new')}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-medium text-[#007AFF] transition-opacity hover:opacity-75"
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
                    setSignupStep(3);
                  }
                }}
                disabled={!persona || savingPreferences}
                className="ios-glass-cta inline-flex items-center justify-center gap-2 px-7 text-[15px] font-semibold"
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
          /* ---------------- Primary Login / Sign Up Experience ---------------- */
          <div className="w-full lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,520px)] lg:items-center lg:gap-12 xl:gap-16">
            {/* Desktop Left Showcase Column (hidden on mobile/tablet) */}
            <ScrollReveal
              direction="left"
              distance={44}
              amount={0.08}
              margin="0px 0px 0px 0px"
              once
              className="hidden lg:flex lg:flex-col lg:justify-center lg:pr-4"
            >
              <aside aria-label="About Linkos">
                <div className="ios-glass-squircle flex items-center justify-center">
                  <Link2 className="h-8 w-8 text-white" strokeWidth={2.25} aria-hidden="true" />
                </div>

                <h1 className="ios-glass-hero-text mt-6 max-w-lg text-[40px] xl:text-[46px] font-bold leading-[1.08] tracking-[-0.03em] text-white text-balance">
                  {mode === 'login' ? (
                    <>
                      Sign in to <LinkosBrand tone="light" />
                    </>
                  ) : isSignupPaused ? (
                    <>
                      New signups on <LinkosBrand tone="light" /> are paused
                    </>
                  ) : (
                    <>
                      Create your <LinkosBrand tone="light" /> account
                    </>
                  )}
                </h1>

                <p className="ios-glass-hero-text mt-3.5 max-w-md text-[16px] leading-[1.55] text-white/92 text-pretty">
                  {mode === 'login'
                    ? 'Pick up right where you left off — edit your pages, manage products, and view live customer insights.'
                    : isSignupPaused
                      ? 'Existing business owners can sign in normally to manage storefronts, orders, and analytics.'
                      : 'Launch a polished business page with menus, WhatsApp ordering, and live analytics in minutes.'}
                </p>

                {/* Frosted Glass Feature Highlights */}
                <div className="ios-glass-showcase mt-8 max-w-lg divide-y divide-white/12 px-5 py-1.5">
                  {DESKTOP_HIGHLIGHTS.map(({ icon, color, title, desc }) => (
                    <div key={title} className="flex items-start gap-3.5 py-4">
                      <IosIcon icon={icon} color={color} size="row" />
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold tracking-[-0.01em] text-white">{title}</p>
                        <p className="mt-0.5 text-[13.5px] leading-[1.45] text-white/80">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Clean Unboxed Proof & Encryption Strip */}
                <div className="ios-glass-hero-text mt-7 space-y-2.5 text-[13px] font-medium text-white/88">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                    <span>10K+ businesses</span>
                    <span aria-hidden="true">·</span>
                    <span>50+ templates</span>
                    <span aria-hidden="true">·</span>
                    <span>Zero coding required</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-[12.5px] text-white/85">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                    <span>Your data is secure with industry-standard encryption.</span>
                  </p>
                </div>
              </aside>
            </ScrollReveal>

            {/* Auth Form Column (Full-width mobile sheet, crisp 520px right glass card on desktop) */}
            <ScrollReveal
              direction="right"
              distance={44}
              delay={0.08}
              amount={0.08}
              margin="0px 0px 0px 0px"
              once
              className="w-full"
            >
            <section className="w-full" aria-label={mode === 'login' ? 'Sign in to Linkos' : 'Create your Linkos account'}>
              {/* Mobile/Tablet Hero Squircle & Typography (shown below lg) */}
              <div className="text-center lg:hidden">
                <div className="ios-glass-squircle mx-auto flex items-center justify-center">
                  <Link2 className="h-8 w-8 text-white" strokeWidth={2.25} aria-hidden="true" />
                </div>

                <h1 className="ios-glass-hero-text mt-5 text-[28px] font-bold leading-[1.16] tracking-[-0.025em] text-white text-balance">
                  {mode === 'login' ? (
                    <>
                      Sign in to <LinkosBrand tone="light" />
                    </>
                  ) : isSignupPaused ? (
                    <>
                      Signups are paused
                    </>
                  ) : (
                    <>
                      Create your <LinkosBrand tone="light" /> account
                    </>
                  )}
                </h1>
                <p className="ios-glass-hero-text mt-2 text-[15px] leading-[1.45] text-white/95">
                  {mode === 'login'
                    ? 'Sign in to your Linkos account to continue building.'
                    : isSignupPaused
                      ? 'Existing Linkos members can still sign in anytime.'
                      : 'Create your account and launch your business page in minutes.'}
                </p>
              </div>

              {/* Mobile/Tablet Segmented Control (outside card on < lg) */}
              <div
                className="ios-glass-segmented relative mt-6 grid grid-cols-2 lg:hidden"
                role="tablist"
                aria-label="Authentication mode"
              >
                {(['login', 'signup'] as const).map((tab) => {
                  const isActive = mode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => switchMode(tab)}
                      className={`relative z-10 flex min-h-[40px] items-center justify-center rounded-[11px] text-[14px] transition-colors whitespace-nowrap ${
                        isActive ? 'font-semibold text-[#1C1C1E]' : 'font-semibold text-[#1C1C1E]/75 hover:text-[#1C1C1E]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="iosAuthSegmentedThumbMobile"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="ios-glass-thumb absolute inset-0 -z-10"
                          aria-hidden="true"
                        />
                      )}
                      <span>{tab === 'login' ? 'Login' : 'Sign Up'}</span>
                    </button>
                  );
                })}
              </div>

              {/* Classic iOS Frosted Glass Form Card */}
              <div className="ios-glass-card mt-5 p-6 sm:p-8 lg:mt-0 lg:p-9">
                {redirectBanner && (
                  <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#007AFF]/20 bg-[#007AFF]/[0.07] px-3.5 py-3">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#007AFF]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-[#0051A8]">{redirectBanner.title}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-[#1C1C1E]/80">{redirectBanner.subtitle}</p>
                    </div>
                  </div>
                )}
                {/* Desktop Card Header + Inset Segmented Switcher (lg+) */}
                <div className="mb-6 hidden lg:block">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-[22px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1C1C1E]">
                        {mode === 'login'
                          ? 'Welcome back'
                          : isSignupPaused
                            ? 'Registrations paused'
                            : 'Get started free'}
                      </h2>
                      <p className="mt-1 text-[13.5px] text-[#6E6E73]">
                        {mode === 'login'
                          ? 'Enter your credentials to access your workspace.'
                          : isSignupPaused
                            ? 'Existing members can sign in using the Login tab.'
                            : 'Fill in your details below to create your account.'}
                      </p>
                    </div>
                  </div>

                  <div
                    className="ios-glass-segmented ios-glass-segmented--inset relative mt-5 grid grid-cols-2"
                    role="tablist"
                    aria-label="Authentication mode"
                  >
                    {(['login', 'signup'] as const).map((tab) => {
                      const isActive = mode === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => switchMode(tab)}
                          className={`relative z-10 flex min-h-[40px] items-center justify-center rounded-[11px] text-[14px] transition-colors whitespace-nowrap ${
                            isActive ? 'font-semibold text-[#1C1C1E]' : 'font-medium text-[#6E6E73] hover:text-[#1C1C1E]'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="iosAuthSegmentedThumbDesktop"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="ios-glass-thumb absolute inset-0 -z-10"
                              aria-hidden="true"
                            />
                          )}
                          <span>{tab === 'login' ? 'Login' : 'Sign Up'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[#FF3B30]/25 bg-[#FF3B30]/10 px-3.5 py-3 text-[13px] leading-[1.45] text-[#C91A12]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B30]" aria-hidden="true" />
                  <span>
                    {error}
                    {/already registered/i.test(error) && (
                      <>
                        {' '}
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className="font-semibold text-[#007AFF] underline underline-offset-2"
                        >
                          Sign in
                        </button>
                      </>
                    )}
                  </span>
                </div>
              )}

              {info && (
                <div
                  role="status"
                  className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[#34C759]/25 bg-[#34C759]/12 px-3.5 py-3 text-[13px] leading-[1.45] text-[#1D7A34]"
                >
                  <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#34C759]" aria-hidden="true" />
                  <span>{info}</span>
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                {mode === 'login' && mfaFactorId ? (
                  <motion.form
                    key="mfa-form"
                    onSubmit={handleMfaVerify}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div>
                      <label htmlFor="auth-mfa-code" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                        Authenticator Code (2FA)
                      </label>
                      <input
                        id="auth-mfa-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoFocus
                        required
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="000000"
                        className="ios-glass-input w-full px-4 text-center text-[20px] font-mono tracking-[0.3em]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {loading ? 'Verifying...' : 'Verify & Sign In'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMfaFactorId(null);
                        setMfaCode('');
                        setError(null);
                        setInfo(null);
                      }}
                      className="w-full text-center text-[13px] font-medium text-[#6B7280] hover:text-[#1C1C1E] cursor-pointer"
                    >
                      Back to password sign-in
                    </button>
                  </motion.form>
                ) : mode === 'login' ? (
                  <motion.form
                    key="login-form"
                    onSubmit={handleLoginSubmit}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    {/* Email Address */}
                    <div>
                      <label htmlFor="auth-login-email" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail
                          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <input
                          id="auth-login-email"
                          type="email"
                          required
                          maxLength={254}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          autoComplete="email"
                          className="ios-glass-input w-full pl-11 pr-4 text-[15px]"
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <label htmlFor="auth-login-password" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <input
                          id="auth-login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          autoComplete="current-password"
                          className="ios-glass-input w-full pl-11 pr-12 text-[15px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.8} />
                          ) : (
                            <Eye className="h-[18px] w-[18px]" strokeWidth={1.8} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Forgot Password */}
                    <div className="flex items-center justify-end gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#007AFF] transition-opacity hover:opacity-75 whitespace-nowrap"
                      >
                        Forgot password?
                      </button>
                    </div>

                    {/* Primary Vibrant iOS Blue CTA */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="ios-glass-cta mt-1 flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>{stage === 'verifying' ? 'Verifying access...' : 'Signing in...'}</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In to Linkos</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </motion.form>
                ) : isSignupPaused ? (
                  <motion.div
                    key="signup-paused"
                    role="status"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="py-2 text-center"
                  >
                    <div className="mx-auto flex justify-center">
                      <IosIcon icon={Clock} color="orange" size="feature" />
                    </div>

                    <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#B45309]">
                      Registration Paused
                    </p>
                    <h3 className="mt-1.5 text-[21px] sm:text-[23px] font-bold leading-[1.2] tracking-[-0.02em] text-[#111827] text-balance">
                      New signups are currently paused
                    </h3>
                    <p className="mx-auto mt-2.5 max-w-sm text-[14px] sm:text-[14.5px] leading-[1.55] text-[#3C3C43] text-pretty">
                      {signupsClosedMessage}
                    </p>

                    <div className="mt-6 border-y border-black/[0.08] divide-y divide-black/[0.06] text-left">
                      <div className="flex items-start gap-3.5 py-3.5">
                        <IosIcon icon={CheckCircle2} color="green" size="row" className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            Existing accounts stay active
                          </p>
                          <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[#6E6E73]">
                            Sign in normally to manage your storefronts, orders, and QR links.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3.5 py-3.5">
                        <IosIcon icon={Headset} color="blue" size="row" className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            Need early access or help?
                          </p>
                          <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[#6E6E73]">
                            Reach out to our support team and we&apos;ll be glad to assist you.
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="ios-glass-cta mt-6 flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                    >
                      <span>Sign in to Existing Account</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13.5px] font-medium text-[#6E6E73]">
                      <Link
                        to="/help/contact"
                        className="inline-flex min-h-[44px] items-center text-[#007AFF] hover:underline underline-offset-4"
                      >
                        Contact Support
                      </Link>
                      <span aria-hidden="true" className="text-black/20">·</span>
                      <Link
                        to="/templates"
                        className="inline-flex min-h-[44px] items-center text-[#3C3C43] hover:text-[#1C1C1E] hover:underline underline-offset-4"
                      >
                        Browse Templates
                      </Link>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="signup-form"
                    onSubmit={handleSignupSubmit}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    {/* Full Name & Email Address (2-column on desktop, stacked on mobile) */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-3.5">
                      <div>
                        <label htmlFor="auth-signup-name" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                          Full Name
                        </label>
                        <div className="relative">
                          <User
                            className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          <input
                            id="auth-signup-name"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Your full name"
                            autoComplete="name"
                            className="ios-glass-input w-full pl-11 pr-4 text-[15px]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="auth-signup-email" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail
                            className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          <input
                            id="auth-signup-email"
                            type="email"
                            required
                            maxLength={254}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            className="ios-glass-input w-full pl-11 pr-4 text-[15px]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Username (full-width with live Supabase availability check) */}
                    <div>
                      <label htmlFor="auth-signup-username" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                        Username
                      </label>

                      <div className="relative">
                        <AtSign
                          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <input
                          id="auth-signup-username"
                          type="text"
                          required
                          value={username}
                          onChange={(e) => {
                            setUsername(sanitizeAccountUsernameInput(e.target.value));
                            setUsernameSuggestions([]);
                          }}
                          placeholder="Choose a username"
                          autoComplete="username"
                          maxLength={30}
                          className={`ios-glass-input w-full pl-11 pr-10 text-[15px] ${
                            usernameStatus === 'available'
                              ? '!border-[#34C759]/60'
                              : usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'error'
                                ? '!border-[#FF3B30]/60'
                                : ''
                          }`}
                        />
                        {usernameStatus === 'checking' && (
                          <Loader2
                            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#8E8E93]"
                            aria-hidden="true"
                          />
                        )}
                        {usernameStatus === 'available' && (
                          <Check
                            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#34C759]"
                            strokeWidth={2.5}
                            aria-hidden="true"
                          />
                        )}
                        {(usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'error') && (
                          <AlertCircle
                            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF3B30]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 min-h-[18px]">
                        <div>
                          {usernameStatus === 'available' && (
                            <p className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Available
                            </p>
                          )}
                          {usernameStatus === 'taken' && (
                            <p className="text-[11px] font-bold text-red-600">This username is taken</p>
                          )}
                          {usernameStatus === 'checking' && (
                            <p className="text-[11px] text-[#6E6E73]">Checking availability...</p>
                          )}
                          {(usernameStatus === 'invalid' || usernameStatus === 'error') && (
                            <p className="text-[11px] font-medium text-red-600">{usernameAvailability.message}</p>
                          )}
                          {usernameStatus === 'idle' && username.length > 0 && (
                            <p className="text-[11px] text-[#6E6E73]">Enter a valid 4–30 character username</p>
                          )}
                        </div>
                        <span className="text-[11px] text-[#6E6E73]">Only letters, numbers and hyphens</span>
                      </div>

                      {usernameStatus === 'taken' && usernameSuggestions.length > 0 && (
                        <div className="mt-2.5 rounded-[14px] border border-[#FF9500]/30 bg-[#FF9500]/10 p-3">
                          <p className="text-[12px] font-semibold text-[#1C1C1E]">
                            @{username.replace(/^-+|-+$/g, '')} is already taken
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#3C3C43]">Tap a suggestion to use it:</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {usernameSuggestions.map((suggestion) => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => setUsername(suggestion)}
                                className="rounded-lg border border-white/80 bg-white/85 px-2.5 py-1 font-mono text-[12px] font-medium text-[#1C1C1E] transition-colors hover:bg-white"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Password & Confirm Password (2-column on desktop, stacked on mobile) */}
                    <div>
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-3.5">
                        <div>
                          <label htmlFor="auth-signup-password" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                            Password
                          </label>
                          <div className="relative">
                            <Lock
                              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <input
                              id="auth-signup-password"
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Create a password"
                              autoComplete="new-password"
                              className="ios-glass-input w-full pl-11 pr-11 text-[15px]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-0.5 top-1/2 flex h-11 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                            >
                              {showPassword ? (
                                <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.8} />
                              ) : (
                                <Eye className="h-[18px] w-[18px]" strokeWidth={1.8} />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="auth-signup-confirm-password"
                            className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]"
                          >
                            Confirm Password
                          </label>
                          <div className="relative">
                            <Lock
                              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <input
                              id="auth-signup-confirm-password"
                              type={showConfirmPassword ? 'text' : 'password'}
                              required
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Re-enter password"
                              autoComplete="new-password"
                              className="ios-glass-input w-full pl-11 pr-11 text-[15px]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((v) => !v)}
                              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                              className="absolute right-0.5 top-1/2 flex h-11 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.8} />
                              ) : (
                                <Eye className="h-[18px] w-[18px]" strokeWidth={1.8} />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Subtle inline password validation feedback */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1">
                        {pwChecks.map((check) => (
                          <span
                            key={check.label}
                            className={`inline-flex items-center gap-1 text-[12px] transition-colors ${
                              check.ok ? 'font-medium text-[#1D7A34]' : 'text-[#6E6E73]'
                            }`}
                          >
                            <CheckCircle2
                              className={`h-3.5 w-3.5 shrink-0 ${check.ok ? 'text-[#34C759]' : 'text-[#AEAEB2]'}`}
                              aria-hidden="true"
                            />
                            {check.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Authentic 51×31px iOS Switch for Terms Agreement */}
                    <div className="flex items-center gap-3 pt-0.5">
                      <IosSpringSwitch
                        checked={agreed}
                        onChange={() => setAgreed((v) => !v)}
                        ariaLabel="Agree to Terms of Service and Privacy Policy"
                      />
                      <p className="text-[13px] leading-[1.4] text-[#6E6E73]">
                        I agree to the{' '}
                        <Link to="/legal?policy=terms" className="font-medium text-[#007AFF] hover:underline">
                          Terms
                        </Link>{' '}
                        and{' '}
                        <Link to="/legal?policy=privacy" className="font-medium text-[#007AFF] hover:underline">
                          Privacy Policy
                        </Link>
                        .
                      </p>
                    </div>

                    {/* Primary Vibrant iOS Blue CTA */}
                    <button
                      type="submit"
                      disabled={!signupsAllowed || loading || !agreed || usernameStatus !== 'available'}
                      className="ios-glass-cta mt-1 flex w-full items-center justify-center gap-2 text-[15px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Creating account...</span>
                        </>
                      ) : !signupsAllowed ? (
                        <span>Signups Currently Paused</span>
                      ) : (
                        <>
                          <span>Create Linkos Account</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Hairline Divider */}
              {!(mode === 'signup' && !signupsAllowed) && (
                <>
                  <div className="my-6 flex items-center gap-3" aria-hidden="true">
                    <div className="h-px flex-1 bg-black/[0.08]" />
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6E6E73]">
                      Or continue with
                    </span>
                    <div className="h-px flex-1 bg-black/[0.08]" />
                  </div>

                  {/* Three Equal-Width Frosted Glass OAuth Pills */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSocial('google')}
                      className="ios-glass-pill flex items-center justify-center gap-2 px-2 text-[14px] font-medium text-[#1C1C1E]"
                    >
                      <GoogleMark />
                      <span className="truncate">Google</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSocial('github')}
                      className="ios-glass-pill flex items-center justify-center gap-2 px-2 text-[14px] font-medium text-[#1C1C1E]"
                    >
                      <GithubMark />
                      <span className="truncate">GitHub</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSocial('discord')}
                      className="ios-glass-pill flex items-center justify-center gap-2 px-2 text-[14px] font-medium text-[#1C1C1E]"
                    >
                      <DiscordMark />
                      <span className="truncate">Discord</span>
                    </button>
                  </div>
                </>
              )}
            </div>

              {/* Trust & Legal Footer */}
              <p className="ios-glass-hero-text mt-5 text-center text-[14px] text-white/95">
                {mode === 'login' ? (
                  <>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-semibold text-white underline underline-offset-4 transition-opacity hover:opacity-80"
                    >
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-white underline underline-offset-4 transition-opacity hover:opacity-80"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>

              <p className="ios-glass-hero-text mt-4 flex items-center justify-center gap-1.5 text-center text-[12px] font-medium text-white/90 lg:hidden">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                <span>Your data is secure with industry-standard encryption.</span>
              </p>

              <nav
                aria-label="Legal and help"
                className="ios-glass-hero-text mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[12px] font-medium text-white/85"
              >
                <Link to="/legal?policy=terms" className="transition-colors hover:text-white">
                  Terms of Service
                </Link>
                <span aria-hidden="true">·</span>
                <Link to="/legal?policy=privacy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
                <span aria-hidden="true">·</span>
                <Link to="/help" className="transition-colors hover:text-white">
                  Help Center
                </Link>
              </nav>
            </section>
            </ScrollReveal>
          </div>
        )}
      </main>
    </div>
  );
};
