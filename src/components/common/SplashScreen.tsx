import {
  browserSessionStorage,
  SPLASH_SEEN_STORAGE_KEY,
  SPLASH_SKIP_ONCE_STORAGE_KEY,
} from '../../lib/volatileStorage';
import React, { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { LINKOS_LETTER_PATHS, LINKOS_LOGO_DOT } from './LinkOsLogo';

interface LinkosAnimatedLogoProps {
  /** 'dark' renders #050505 wordmark for light backgrounds; 'light' renders #FFFFFF wordmark for dark backgrounds. */
  tone?: 'dark' | 'light';
  className?: string;
}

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

const MIN_VISIBLE_MS = 1800;
const REVEAL_DURATION_MS = 900;

type SplashPhase = 'loading' | 'revealing' | 'done';

/**
 * Full-screen dark intro loader showing "linkos" and a slim loading bar.
 * Stays visible for at least 1.8s AND until the window finishes loading, then
 * punches an expanding transparent circle from the center (900ms) and unmounts.
 */
export const SplashScreen: React.FC = () => {
  const maskId = `linkos-intro-mask-${useId().replace(/:/g, '')}`;
  const circleRef = useRef<SVGCircleElement | null>(null);

  const [phase, setPhase] = useState<SplashPhase>(() => {
    if (typeof window === 'undefined') return 'done';
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) {
      try {
        browserSessionStorage.setItem(SPLASH_SEEN_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      return 'done';
    }
    try {
      if (browserSessionStorage.getItem(SPLASH_SKIP_ONCE_STORAGE_KEY) === '1') {
        browserSessionStorage.removeItem(SPLASH_SKIP_ONCE_STORAGE_KEY);
        return 'done';
      }
      if (browserSessionStorage.getItem(SPLASH_SEEN_STORAGE_KEY) === '1') {
        return 'done';
      }
    } catch {
      return 'done';
    }
    return 'loading';
  });

  const [progress, setProgress] = useState(12);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => {
    if (typeof window === 'undefined') return { w: 1280, h: 720 };
    return { w: window.innerWidth, h: window.innerHeight };
  });

  useEffect(() => {
    if (phase === 'done') return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });

    let minElapsed = false;
    let pageLoaded = document.readyState === 'complete';
    let revealStarted = false;
    let revealTimer: number | undefined;
    let progressRaf: number | undefined;
    const startTs = performance.now();

    const maybeStartReveal = () => {
      if (revealStarted || !minElapsed || !pageLoaded) return;
      revealStarted = true;
      setProgress(100);
      setPhase('revealing');
      try {
        browserSessionStorage.setItem(SPLASH_SEEN_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      revealTimer = window.setTimeout(() => {
        setPhase('done');
      }, REVEAL_DURATION_MS + 60);
    };

    const tickProgress = (now: number) => {
      const elapsed = now - startTs;
      const ratio = Math.min(elapsed / MIN_VISIBLE_MS, 1);
      // Smooth progress up to 92% while loading, reaching 100% when ready to reveal
      const target = pageLoaded ? Math.min(100, ratio * 100) : Math.min(92, ratio * 92);
      setProgress((prev) => (target > prev ? target : prev));
      if (!revealStarted) {
        progressRaf = window.requestAnimationFrame(tickProgress);
      }
    };
    progressRaf = window.requestAnimationFrame(tickProgress);

    const minTimer = window.setTimeout(() => {
      minElapsed = true;
      maybeStartReveal();
    }, MIN_VISIBLE_MS);

    const onLoad = () => {
      pageLoaded = true;
      maybeStartReveal();
    };

    if (!pageLoaded) {
      window.addEventListener('load', onLoad, { once: true });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onLoad);
      window.clearTimeout(minTimer);
      if (revealTimer !== undefined) window.clearTimeout(revealTimer);
      if (progressRaf !== undefined) window.cancelAnimationFrame(progressRaf);
    };
  }, [phase === 'done']);

  // Expand the transparent center circle smoothly across all browsers (including Safari/WebView).
  useEffect(() => {
    if (phase !== 'revealing') return;
    const circle = circleRef.current;
    if (!circle) return;

    const endRadius = Math.hypot(viewport.w / 2, viewport.h / 2) * 1.15;
    const start = performance.now();
    let rafId = 0;

    // Standard ease-in-out curve
    const easeInOut = (t: number) =>
      t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / REVEAL_DURATION_MS));
      circle.setAttribute('r', (easeInOut(t) * endRadius).toFixed(2));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, viewport.w, viewport.h]);

  if (phase === 'done') return null;

  const isRevealing = phase === 'revealing';
  const cx = viewport.w / 2;
  const cy = viewport.h / 2;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading linkos"
      data-testid="intro-loader"
      data-phase={phase}
      className="fixed inset-0 z-[9999] pointer-events-auto select-none"
      style={{
        pointerEvents: isRevealing ? 'none' : 'auto',
      }}
    >
      {/* Full-screen dark overlay with expanding center transparent circle mask */}
      <svg
        className="absolute inset-0 w-full h-full block"
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            <circle ref={circleRef} cx={cx} cy={cy} r={0} fill="black" />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill="#0B0B0F"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Center Wordmark & Slim Loading Bar */}
      <div
        className={`relative z-10 w-full h-full flex flex-col items-center justify-center px-6 transition-all duration-300 ease-out ${
          isRevealing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-center"
        >
          <h1 className="text-[36px] sm:text-[52px] font-bold tracking-[-0.04em] text-white leading-none">
            linkos<span className="text-[#0A84FF]">.</span>
          </h1>
          <div className="mt-6 mx-auto w-44 sm:w-56 h-[3px] rounded-full bg-white/12 overflow-hidden relative">
            <div
              className="h-full rounded-full bg-[#0A84FF] relative overflow-hidden transition-[width] duration-150 ease-out"
              style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
            >
              <span className="lk-loader-sheen absolute inset-0" aria-hidden="true" />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
