import type { AppPreferences } from './appPreferences';
import type { Profile } from '../types';

export interface ExportableWebsite {
  id: string;
  name: string;
  slug: string;
  template_id: string;
  status: string;
  updated_at: string;
}

export interface SecurityCheckInput {
  emailVerified: boolean;
  mfaEnabled: boolean;
  hasPasswordProvider: boolean;
  deletionPending: boolean;
}

export interface SecurityStatusSummary {
  score: number;
  tier: 'strong' | 'good' | 'attention';
  headline: string;
  subtitle: string;
  checks: Array<{
    id: string;
    label: string;
    passed: boolean;
  }>;
}

export function computeSecurityStatus(input: SecurityCheckInput): SecurityStatusSummary {
  if (input.deletionPending) {
    return {
      score: 40,
      tier: 'attention',
      headline: 'Account Deletion Scheduled',
      subtitle: 'Cancel the pending request below if you want to keep your account.',
      checks: [
        { id: 'email', label: 'Email verified', passed: input.emailVerified },
        { id: 'mfa', label: '2FA protection', passed: input.mfaEnabled },
        { id: 'active', label: 'Active standing', passed: false },
      ],
    };
  }

  let score = 20; // Base TLS / encrypted storage protection
  if (input.emailVerified) score += 25;
  if (input.hasPasswordProvider) score += 20;
  if (input.mfaEnabled) score += 35;

  const clamped = Math.min(100, Math.max(0, score));
  const tier: SecurityStatusSummary['tier'] =
    clamped >= 85 ? 'strong' : clamped >= 55 ? 'good' : 'attention';

  const headline =
    tier === 'strong'
      ? 'Your account is well protected'
      : tier === 'good'
        ? 'Good protection · Enable 2FA'
        : 'Security improvements available';

  const subtitle =
    tier === 'strong'
      ? 'Two-factor authentication and verified credentials are active.'
      : 'Turn on authenticator-app 2FA below for maximum account protection.';

  return {
    score: clamped,
    tier,
    headline,
    subtitle,
    checks: [
      { id: 'email', label: input.emailVerified ? 'Email verified' : 'Email unverified', passed: input.emailVerified },
      { id: 'mfa', label: input.mfaEnabled ? '2FA active' : '2FA off', passed: input.mfaEnabled },
      { id: 'signin', label: input.hasPasswordProvider ? 'Password set' : 'SSO sign-in', passed: true },
    ],
  };
}

export function getPasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  if (!password) return { score: 0, label: 'Enter a password' };
  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) points += 1;
  else if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) points = Math.max(points, 1);

  if (password.length < 8) return { score: 1, label: 'Too short (min 8 chars)' };
  if (points <= 1) return { score: 1, label: 'Weak' };
  if (points === 2) return { score: 2, label: 'Fair' };
  if (points === 3) return { score: 3, label: 'Strong' };
  return { score: 4, label: 'Very strong' };
}

export function validatePasswordChange(
  newPassword: string,
  confirmPassword: string,
): { ok: true } | { ok: false; error: string } {
  if (newPassword.length < 8) {
    return { ok: false, error: 'New password must be at least 8 characters.' };
  }
  if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    return { ok: false, error: 'Include at least one letter and one number.' };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, error: 'Passwords do not match.' };
  }
  return { ok: true };
}

export function parseDeviceSessionLabel(userAgent: string): string {
  const ua = (userAgent || '').trim();
  if (!ua) return 'Current Browser';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';

  let os = 'Web';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`;
}

export function buildAccountExportData(params: {
  email: string;
  profile: Profile | null;
  websites: ExportableWebsite[];
  preferences: AppPreferences;
  exportedAt?: string;
}) {
  return {
    exported_at: params.exportedAt ?? new Date().toISOString(),
    account: {
      email: params.email || params.profile?.email || null,
      username: params.profile?.username || null,
      business_name: params.profile?.business_name || null,
      plan: params.profile?.plan || 'free',
    },
    preferences: params.preferences,
    websites: params.websites.map((site) => ({
      id: site.id,
      name: site.name,
      slug: site.slug,
      template_id: site.template_id,
      status: site.status,
      updated_at: site.updated_at,
    })),
  };
}
