import { volatileSessionStorage } from '../../lib/volatileStorage';
import React, { useEffect, useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { LINKOS_LETTER_PATHS, LINKOS_LOGO_DOT } from './LinkOsLogo';

interface LinkosAnimatedLogoProps {
  /** 'dark' renders #050505 wordmark for light backgrounds; 'light' renders #FFFFFF wordmark for dark backgrounds. */
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * Seamless pre-slice fill bridges inside the wave cutout gaps of L, i, n, k, o, s.
 * Slightly overlapped into the letter interiors so there are zero anti-aliased hairline seams
 * before Phase 3 sweeps the feathered SVG mask left-to-right, leaving the exact top-bar Linkos mark.
 */
const PRE_SLICE_BRIDGES = {
  l: 'M152 309.3 L187.4 289 L187.4 309.3 Z',
  i: 'M190.8 286 L247.3 272 L247.3 309.3 L190.8 309.3 Z',
  n: 'M261.3 272 L317.6 276 L317.6 309.3 L261.3 309.3 Z',
  k: 'M466.6 298 L522.9 248 L522.9 309.3 L466.6 309.3 Z M543 229 L591 200 L626 250 L577 281 Z',
  o: 'M640 183 L699 177 L699 234 L643 243 C637.5 222 637 200 640 183 Z M785 190 L844 221 C843 246 836 264 824 277 L776 244 C784 228 788 209 785 190 Z',
  s: 'M867 244 L936 313.1 C894 313 857 287 848 249 Z',
} as const;

const LETTER_ORDER = ['l', 'i', 'n', 'k', 'o', 's'] as const;

/**
 * Slow, silky, 60fps Apple-grade Animated Reveal for the exact top-bar Linkos brand mark.
 * Driven by Framer Motion (motion/react) + animated SVG <mask> attribute so it runs identically
 * and smoothly across Chrome, Safari, iOS Safari, and Firefox:
 * - Phase 1 (0.20s–1.15s): Kinetic #1044FC royal blue dot drops smoothly with spring settle
 * - Phase 2 (0.55s–1.95s): Deliberate staggered geometric letter rise (L → i → n → k → o → s)
 * - Phase 3 (2.00s–3.25s): Slow liquid-feathered SVG <mask> sweeps left-to-right carving the exact wave cutout
 * - Phase 4 (3.05s–4.00s): Subtle royal blue micro-glow radiates around the dot
 */
export const LinkosAnimatedLogo: React.FC<LinkosAnimatedLogoProps> = ({
  tone = 'dark',
  className = 'w-[240px] sm:w-[300px] h-auto',
}) => {
  const uid = useId().replace(/:/g, '');
  const maskId = `linkos-wave-mask-${uid}`;
  const gradId = `linkos-wave-feather-${uid}`;
  const wordmarkFill = tone === 'light' ? '#FFFFFF' : '#050505';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1033 320"
      width="100%"
      role="img"
      aria-label="Linkos Animated Logo"
      className={`linkos-splash-svg block select-none overflow-visible ${className}`}
    >
      <defs>
        {/* Soft diagonal-feathered edge so the wave blade glides like liquid rather than a hard vertical razor */}
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="black" />
          <stop offset="10%" stopColor="white" />
          <stop offset="100%" stopColor="white" />
        </linearGradient>

        {/* Cross-browser SVG <mask> animating the real SVG x attribute via Framer Motion */}
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="-120"
          y="-100"
          width="1320"
          height="520"
        >
          <rect x="-120" y="-100" width="1320" height="520" fill="black" />
          <motion.rect
            y="-100"
            width="1260"
            height="520"
            fill={`url(#${gradId})`}
            initial={{ x: -120 }}
            animate={{ x: 1090 }}
            transition={{
              delay: 2.0,
              duration: 1.25,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </mask>
      </defs>

      {/* Phase 4: Subtle radial micro-glow behind the royal blue dot */}
      <motion.circle
        cx={LINKOS_LOGO_DOT.cx}
        cy={LINKOS_LOGO_DOT.cy}
        r={LINKOS_LOGO_DOT.r}
        fill={LINKOS_LOGO_DOT.fill}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: [0, 0.45, 0],
          scale: [0.95, 1.85, 2.2],
        }}
        transition={{
          delay: 3.05,
          duration: 0.95,
          ease: [0.16, 1, 0.3, 1],
        }}
      />

      {/* Phase 1: Kinetic Royal Blue Dot Drop */}
      <motion.circle
        cx={LINKOS_LOGO_DOT.cx}
        cy={LINKOS_LOGO_DOT.cy}
        r={LINKOS_LOGO_DOT.r}
        fill={LINKOS_LOGO_DOT.fill}
        className="linkos-logo-dot"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        initial={{ opacity: 0, y: -118, scale: 0.32 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          delay: 0.2,
          duration: 0.95,
          ease: [0.34, 1.48, 0.64, 1],
        }}
      />

      {/* Phase 2: Exact Top-Bar Letters Rising Slowly with 130ms Stagger */}
      <g fill={wordmarkFill}>
        {LETTER_ORDER.map((letter, idx) => (
          <motion.path
            key={`letter-${letter}`}
            fillRule="evenodd"
            d={LINKOS_LETTER_PATHS[letter]}
            initial={{ opacity: 0, y: 54 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.55 + idx * 0.13,
              duration: 0.85,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        ))}
      </g>

      {/* Phase 3: Seamless Wave-Gap Bridges Masked Away Smoothly Left-to-Right */}
      <g fill={wordmarkFill} mask={`url(#${maskId})`}>
        {LETTER_ORDER.map((letter, idx) => (
          <motion.path
            key={`bridge-${letter}`}
            d={PRE_SLICE_BRIDGES[letter]}
            initial={{ opacity: 0, y: 54 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.55 + idx * 0.13,
              duration: 0.85,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        ))}
      </g>
    </svg>
  );
};

function isLinkosAppRoute(pathname: string): boolean {
  // The splash is an entry animation, not a page-level loading state. Showing
  // it on dashboard/auth routes makes direct navigation and full-page captures
  // look like the app is still loading even after the route is ready.
  return pathname === '/';
}

export const SPLASH_BG_VIDEO = '/assets/aistudio/motionsites-background-1ed54127_db250406.mp4';
export const SPLASH_BG_POSTER = '/assets/aistudio/splash-poster.webp';
export const SPLASH_SKIP_ONCE_KEY = 'linkos-splash-skip-once';

/**
 * Full-screen iOS Splash Screen for the home entry route only. Protected and
 * public content routes render immediately without a blocking overlay.
 */
export const SplashScreen: React.FC = () => {
  const { pathname } = useLocation();
  const skipOnce = typeof window !== 'undefined'
    && volatileSessionStorage.getItem(SPLASH_SKIP_ONCE_KEY) === '1';
  const shouldShow = typeof window === 'undefined'
    ? true
    : !skipOnce && volatileSessionStorage.getItem('linkos-splash-seen') !== '1';
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>(() => {
    if (!isLinkosAppRoute(pathname) || !shouldShow) return 'done';
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'done';
    }
    return 'visible';
  });

  useEffect(() => {
    if (skipOnce) volatileSessionStorage.removeItem(SPLASH_SKIP_ONCE_KEY);
    if (phase !== 'visible') return;
    // Show the branded boot animation once per browser session. Keeping it out
    // of every route load prevents protected pages and screenshots from being
    // covered by a stale full-screen loading layer.
    volatileSessionStorage.setItem('linkos-splash-seen', '1');
    // The logo's last glow phase finishes at about 4 seconds. Keep the home
    // route covered until the animation is actually complete.
    const exitTimer = window.setTimeout(() => setPhase('exiting'), 4150);
    return () => window.clearTimeout(exitTimer);
  }, [phase, skipOnce]);

  useEffect(() => {
    if (phase !== 'exiting') return;
    const doneTimer = window.setTimeout(() => setPhase('done'), 650);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      role="presentation"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#02040A] px-6 transition-[opacity,transform] duration-[650ms] ease-out ${
        phase === 'exiting' ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Full-bleed compressed 720p faststart motion video with instant WebP first-frame poster */}
      <video
        src={SPLASH_BG_VIDEO}
        poster={SPLASH_BG_POSTER}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover pointer-events-none"
      />
      {/* Subtle scrim so the crisp white Linkos wordmark & #1044FC blue dot pop cleanly */}
      <div className="absolute inset-0 bg-black/15 pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center">
        <LinkosAnimatedLogo
          tone="light"
          className="w-[230px] sm:w-[310px] h-auto"
        />
      </div>
    </div>
  );
};
