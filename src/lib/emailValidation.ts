const EMAIL_PATTERN = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9]([A-Z0-9-]{0,61}[A-Z0-9])?(\.[A-Z0-9]([A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;

/** Client-side UX check only; PostgreSQL constraints remain the security boundary. */
export function isValidEmailAddress(value: string): boolean {
  if (value !== value.trim() || value.length > 254) return false;
  const atIndex = value.indexOf('@');
  if (atIndex < 1 || atIndex > 64) return false;
  return EMAIL_PATTERN.test(value);
}
