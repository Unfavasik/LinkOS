function resolveBrowserLocale(explicitLocale?: string): string {
  if (explicitLocale && explicitLocale.trim()) return explicitLocale.trim();
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language;
  }
  return 'en-IN';
}

export function formatLocalDate(
  input: Date | string | number,
  options: { locale?: string; dateStyle?: 'short' | 'medium' | 'long' } = {},
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = resolveBrowserLocale(options.locale);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: options.dateStyle ?? 'medium',
  }).format(date);
}

export function formatLocalDateTime(
  input: Date | string | number,
  options: { locale?: string } = {},
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = resolveBrowserLocale(options.locale);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatLocalCurrency(
  amount: number,
  options: { currency?: string; locale?: string; minimumFractionDigits?: number; maximumFractionDigits?: number } = {},
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const locale = resolveBrowserLocale(options.locale);
  const currency = (options.currency || 'INR').toUpperCase();
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: options.minimumFractionDigits ?? 0,
    maximumFractionDigits: options.maximumFractionDigits ?? 2,
  }).format(safeAmount);
}
