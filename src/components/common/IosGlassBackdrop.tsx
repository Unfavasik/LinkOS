import React from 'react';


/**
 * Returns true when the current pathname belongs to a LinkOS platform page
 * that should render the global 21st.dev matte canvas & token system.
 * Customer-facing microsites (/site/:slug, /templates/preview/:id, /:username)
 * preserve their merchant template theme.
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
    pathname === '/dashboard/settings' ||
    pathname === '/dashboard/delete-account'
  ) {
    return false;
  }

  return platformPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Fixed matte 21st.dev canvas backdrop shared across all LinkOS platform pages
 * (pure #000000 in dark mode, crisp #f7f8fa in light mode — zero blurry wallpaper).
 */
export const IosGlassBackdrop: React.FC = () => (
  <div
    className="fixed inset-0 z-0 pointer-events-none bg-[#f7f8fa] dark:bg-[#000000]"
    aria-hidden="true"
  />
);

