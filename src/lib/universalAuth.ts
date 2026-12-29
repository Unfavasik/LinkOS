export type AuthIdentifierResult =
  | { kind: 'empty'; value: '' }
  | { kind: 'email'; value: string }
  | { kind: 'username'; value: string }
  | { kind: 'invalid_email'; value: string; error: string }
  | { kind: 'invalid_username'; value: string; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Classifies the single "Email or Username" input into an email address
 * or an account username (stripping an optional leading `@`).
 */
export function classifyAuthIdentifier(raw: string): AuthIdentifierResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'empty', value: '' };
  }

  if (trimmed.startsWith('@')) {
    const clean = trimmed.replace(/^@+/, '').toLowerCase();
    if (!clean) {
      return {
        kind: 'invalid_username',
        value: '',
        error: 'Please enter your email or username.',
      };
    }
    return { kind: 'username', value: clean };
  }

  if (trimmed.includes('@')) {
    const lower = trimmed.toLowerCase();
    if (EMAIL_PATTERN.test(lower)) {
      return { kind: 'email', value: lower };
    }
    return {
      kind: 'invalid_email',
      value: lower,
      error: 'Please enter a valid email address.',
    };
  }

  return { kind: 'username', value: trimmed.toLowerCase() };
}
