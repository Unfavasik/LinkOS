import React from 'react';

const GLASS_BG_POSTER = '/assets/aistudio/auth-bg-poster.webp';

/**
 * Returns true when the current pathname belongs to a LinkOS platform page
 * that should render the global Apple iOS Classic Glass theme backdrop.
 * Auth pages (/login, /signup, /reset-password) provide their own full-bleed
 * motion video backdrop, and customer-facing microsites (/site/:slug,
 * /templates/preview/:id, /:username) preserve their merchant template theme.
 */
export function isPlatformGlassRoute(pathname: string): boolean {
  if (pathname === '/') return true;
  const platformPrefixes = [
    '/about',
    '/pricing',
    '/features',
    '/studio',
    '/templates',
    '/resources',
    '/legal',
    '/help',
    '/announcements',
    '/dashboard',
    '/admin',
  ];

  if (
    pathname.startsWith('/templates/preview/') ||
    pathname === '/dashboard/settings'
  ) {
    return false;
  }

  return platformPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Fixed ambient Apple iOS Classic Glass wallpaper layer shared across all
 * LinkOS platform pages and responsive modes (mobile, tablet, desktop).
 * Matches the sky-and-meadow visual DNA of the Login/Signup glass experience
 * while maintaining a serene frosted daylight veil for crisp text contrast.
 */
export const IosGlassBackdrop: React.FC = () => (
  <div className="ios-glass-global-backdrop" aria-hidden="true">
    <img
      src={GLASS_BG_POSTER}
      alt=""
      decoding="async"
      className="ios-glass-global-photo"
    />
    <div className="ios-glass-global-veil" />
    <div className="ios-glass-global-orb ios-glass-global-orb--sky" />
    <div className="ios-glass-global-orb ios-glass-global-orb--aqua" />
    <div className="ios-glass-global-orb ios-glass-global-orb--meadow" />
  </div>
);
