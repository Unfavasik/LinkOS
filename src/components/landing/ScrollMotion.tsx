import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowUp } from 'lucide-react';
import ScrollAnimation, { type Direction } from '../ui/scroll-animation';
import { getLastNavigationType } from '../../lib/navigationRestore';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

// Lightweight shared scroll-direction tracker so auto-direction ScrollReveal knows
// whether the user is scrolling down or scrolling back up.
let currentDirection: 'down' | 'up' = 'down';
let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
const directionListeners = new Set<(dir: 'down' | 'up') => void>();
let scrollBound = false;

function ensureScrollDirectionListener() {
  if (scrollBound || typeof window === 'undefined') return;
  scrollBound = true;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (Math.abs(y - lastScrollY) < 4) return;
      const next: 'down' | 'up' = y > lastScrollY ? 'down' : 'up';
      lastScrollY = y;
      if (next !== currentDirection) {
        currentDirection = next;
        directionListeners.forEach((cb) => cb(next));
      }
    },
    { passive: true }
  );
}

function useScrollDirection(): 'down' | 'up' {
  const [dir, setDir] = useState<'down' | 'up'>(currentDirection);
  useEffect(() => {
    ensureScrollDirectionListener();
    setDir(currentDirection);
    directionListeners.add(setDir);
    return () => {
      directionListeners.delete(setDir);
    };
  }, []);
  return dir;
}

/**
 * 2px top reading-progress bar linked directly to window scroll (grows scrolling
 * down, retracts smoothly scrolling up).
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 z-[60] h-[2px] bg-[#007AFF] pointer-events-none"
    />
  );
};

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  amount?: number;
  margin?: string;
  direction?: Direction;
  once?: boolean;
}

/**
 * Blur + directional bi-directional scroll reveal powered by ScrollAnimation.
 * - Explicit direction ('left' | 'right' | 'up' | 'down') slides from that side.
 * - Omitted direction follows scroll direction automatically (down -> up, up -> down).
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  distance = 36,
  amount = 0.06,
  margin = '0px 0px 40px 0px',
  direction,
  once = true,
}) => {
  const scrollDir = useScrollDirection();
  const resolvedDirection: Direction = direction ?? scrollDir;
  const skipInitialHide = getLastNavigationType() === 'POP';

  return (
    <ScrollAnimation
      direction={resolvedDirection}
      distance={distance}
      delay={delay}
      viewport={{ once, amount, margin }}
      skipInitialHide={skipInitialHide}
      className={className}
    >
      {children}
    </ScrollAnimation>
  );
};

interface ScrollParallaxProps {
  children: React.ReactNode;
  className?: string;
  offset?: number;
}

/**
 * Continuous scroll-linked vertical parallax (moves smoothly as you scroll both
 * down and back up).
 */
export const ScrollParallax: React.FC<ScrollParallaxProps> = ({
  children,
  className = '',
  offset = 26,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const rawY = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const y = useSpring(rawY, { stiffness: 160, damping: 28, mass: 0.35 });

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
};

/**
 * Subtle floating "Back to top" button that fades in smoothly when scrolled down
 * and disappears automatically near the top of the page.
 */
export const ScrollToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll back to top"
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.22, ease: SMOOTH_EASE }}
          className="ios-glass-popover fixed right-6 bottom-6 z-40 hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full text-[#111827] hover:text-[#007AFF] transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
