import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

const BURST_PARTICLES: Array<{
  angleDeg: number;
  distance: number;
  size: number;
  color: string;
  delay: number;
}> = [
  { angleDeg: -90, distance: 46, size: 6, color: '#34C759', delay: 0.16 },
  { angleDeg: -42, distance: 48, size: 5, color: '#007AFF', delay: 0.2 },
  { angleDeg: 0, distance: 46, size: 6, color: '#4ADE80', delay: 0.18 },
  { angleDeg: 42, distance: 48, size: 5, color: '#FFCC00', delay: 0.22 },
  { angleDeg: 90, distance: 45, size: 5, color: '#34C759', delay: 0.19 },
  { angleDeg: 138, distance: 48, size: 5, color: '#007AFF', delay: 0.23 },
  { angleDeg: 180, distance: 46, size: 6, color: '#4ADE80', delay: 0.17 },
  { angleDeg: -138, distance: 48, size: 5, color: '#FFCC00', delay: 0.21 },
];

export const AnimatedSuccessCheckmark: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="relative mx-auto flex h-24 w-24 items-center justify-center select-none"
      data-testid="signup-success-checkmark"
      aria-hidden="true"
    >
      {/* Expanding concentric success rings */}
      {!prefersReducedMotion && (
        <>
          <motion.span
            initial={{ scale: 0.72, opacity: 0.55 }}
            animate={{ scale: 1.52, opacity: 0 }}
            transition={{ duration: 0.85, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-16 w-16 rounded-[20px] border-2 border-[#34C759]/60"
          />
          <motion.span
            initial={{ scale: 0.78, opacity: 0.38 }}
            animate={{ scale: 1.78, opacity: 0 }}
            transition={{ duration: 1.05, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-16 w-16 rounded-[22px] border border-[#34C759]/40"
          />
        </>
      )}

      {/* Celebratory radial burst particles */}
      {!prefersReducedMotion &&
        BURST_PARTICLES.map((particle, idx) => {
          const rad = (particle.angleDeg * Math.PI) / 180;
          const tx = Math.cos(rad) * particle.distance;
          const ty = Math.sin(rad) * particle.distance;
          return (
            <motion.span
              key={idx}
              initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
              animate={{
                x: [0, tx * 0.85, tx],
                y: [0, ty * 0.85, ty],
                scale: [0, 1.15, 0],
                opacity: [0, 0.95, 0],
              }}
              transition={{
                duration: 0.78,
                delay: particle.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="pointer-events-none absolute rounded-full"
              style={{
                width: particle.size,
                height: particle.size,
                backgroundColor: particle.color,
              }}
            />
          );
        })}

      {/* Main iOS green squircle badge with spring pop-in */}
      <motion.div
        initial={prefersReducedMotion ? false : { scale: 0.35, opacity: 0, rotate: -10 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 380, damping: 18, mass: 0.85 }
        }
        className="ios-glass-squircle--success relative flex items-center justify-center overflow-hidden"
      >
        {/* Subtle specular highlight sweep */}
        {!prefersReducedMotion && (
          <motion.span
            initial={{ x: '-140%', opacity: 0 }}
            animate={{ x: '160%', opacity: [0, 0.45, 0] }}
            transition={{ duration: 0.72, delay: 0.46, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-y-0 w-8 -skew-x-12 bg-white/45 blur-[2px]"
          />
        )}

        {/* Animated SVG stroke-draw checkmark */}
        <svg
          className="relative z-10 h-9 w-9 overflow-visible"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
        >
          <motion.path
            d="M8.5 18.8L15.2 25.2L27.8 11.6"
            stroke="#FFFFFF"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={prefersReducedMotion ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    pathLength: { duration: 0.42, delay: 0.22, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.12, delay: 0.2 },
                  }
            }
          />
        </svg>
      </motion.div>
    </div>
  );
};
