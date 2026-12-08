import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface FlipWordsProps {
  words: string[];
  duration?: number;
  className?: string;
}

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Inspira UI FlipWords — smooth animated phrase switcher with crisp blur-settle
 * and zero layout jump, respecting prefers-reduced-motion.
 */
export const FlipWords: React.FC<FlipWordsProps> = ({
  words,
  duration = 2800,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || words.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((curr) => (curr + 1) % words.length);
    }, duration);
    return () => window.clearInterval(id);
  }, [words.length, duration, prefersReducedMotion]);

  const currentWord = words[index] ?? words[0] ?? '';

  if (prefersReducedMotion) {
    return <span className={`inline-block ${className}`}>{words[0]}</span>;
  }

  return (
    <span className="inline-grid align-baseline overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={currentWord}
          initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
          animate={{
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            transitionEnd: { filter: 'none' },
          }}
          exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
          transition={{ duration: 0.38, ease: SMOOTH_EASE }}
          className={`inline-block ${className}`}
        >
          {currentWord}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

export default FlipWords;
