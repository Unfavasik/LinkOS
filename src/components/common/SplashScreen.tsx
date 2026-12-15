import {
  browserSessionStorage,
  SPLASH_SEEN_STORAGE_KEY,
  SPLASH_SKIP_ONCE_STORAGE_KEY,
} from '../../lib/volatileStorage';
import React, { useId } from 'react';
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
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="black" />
          <stop offset="10%" stopColor="white" />
          <stop offset="100%" stopColor="white" />
        </linearGradient>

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
              delay: 0.7,
              duration: 0.9,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </mask>
      </defs>

      <motion.circle
        cx={LINKOS_LOGO_DOT.cx}
        cy={LINKOS_LOGO_DOT.cy}
        r={LINKOS_LOGO_DOT.r}
        fill={LINKOS_LOGO_DOT.fill}
        className="linkos-logo-dot"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        initial={{ opacity: 0, y: -64, scale: 0.5 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.55,
          ease: [0.34, 1.48, 0.64, 1],
        }}
      />

      <g fill={wordmarkFill}>
        {LETTER_ORDER.map((letter, idx) => (
          <motion.path
            key={`letter-${letter}`}
            fillRule="evenodd"
            d={LINKOS_LETTER_PATHS[letter]}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.1 + idx * 0.06,
              duration: 0.45,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        ))}
      </g>

      <g fill={wordmarkFill} mask={`url(#${maskId})`}>
        {LETTER_ORDER.map((letter, idx) => (
          <motion.path
            key={`bridge-${letter}`}
            d={PRE_SLICE_BRIDGES[letter]}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.1 + idx * 0.06,
              duration: 0.45,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        ))}
      </g>
    </svg>
  );
};

function isLinkosAppRoute(pathname: string): boolean {
  return pathname === '/';
}

export const SPLASH_SKIP_ONCE_KEY = SPLASH_SKIP_ONCE_STORAGE_KEY;

export function shouldShowEntrySplash(
  pathname: string,
  sessionStore: Pick<Storage, 'getItem'>,
  prefersReducedMotion = false,
): boolean {
  if (!isLinkosAppRoute(pathname) || prefersReducedMotion) return false;
  try {
    if (sessionStore.getItem(SPLASH_SKIP_ONCE_STORAGE_KEY) === '1') return false;
    return sessionStore.getItem(SPLASH_SEEN_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

/**
 * Disabled blocking entry splash so the website opens directly to live content
 * without replaying splash posters or artificial full-screen loading overlays.
 */
export const SplashScreen: React.FC = () => {
  try {
    browserSessionStorage.setItem(SPLASH_SEEN_STORAGE_KEY, '1');
  } catch {
    // Ignore storage access errors in restricted private contexts.
  }
  return null;
};
