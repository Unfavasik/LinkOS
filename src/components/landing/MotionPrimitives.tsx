import React, { useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const KEYNOTE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface KeynoteRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
}

/**
 * Calm Apple-keynote vertical fade-rise reveal (runs once, GPU-composited).
 */
export const KeynoteReveal: React.FC<KeynoteRevealProps> = ({
  children,
  className = '',
  delay = 0,
  distance = 20,
}) => {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.56, delay, ease: KEYNOTE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface SpotlightSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'dark' | 'light';
}

/**
 * Zero-rerender pointer-follow specular sheen driven via CSS custom properties.
 */
export const SpotlightSurface: React.FC<SpotlightSurfaceProps> = ({
  children,
  variant = 'dark',
  className = '',
  onPointerMove,
  ...rest
}) => {
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
      onPointerMove?.(e);
    },
    [onPointerMove],
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      className={`lk-kn-spotlight ${variant === 'light' ? 'lk-kn-spotlight--light' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
