import React, { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

export interface ScrollCountUpProps {
  /** Target numeric value to count up to. */
  to: number;
  /** Starting numeric value (default 0). */
  from?: number;
  /** Number of decimal places to display (default 0). */
  decimals?: number;
  /** Format integer part with thousands commas (e.g. 10,400). */
  useGrouping?: boolean;
  /** Prefix rendered before the number (e.g. "< "). */
  prefix?: string;
  /** Suffix rendered after the number (e.g. "+", "M+", "×", " min"). */
  suffix?: string;
  /** Animation duration in seconds (default 1.25). */
  duration?: number;
  /** Delay before starting the count in seconds (default 0). */
  delay?: number;
  /** If true, animates only the first time it scrolls into view (default false so scrolling back replays it). */
  once?: boolean;
  /** Viewport visibility threshold to trigger (default 0.45). */
  amount?: number;
  /** Optional IntersectionObserver root margin. */
  margin?: string;
  className?: string;
}

// Smooth easeOutCubic: keeps early numbers (0, 1, 2...) clearly visible instead of jumping past 80% immediately.
const COUNT_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];

function formatNumber(value: number, decimals: number, useGrouping: boolean): string {
  const fixed = decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value);
  return fixed.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping,
  });
}

/**
 * Scroll-triggered counting number component.
 * Always starts visibly at `from` (default 0) and smoothly counts up to `to`
 * whenever scrolled into view, using tabular numerals to prevent layout shift.
 */
export const ScrollCountUp: React.FC<ScrollCountUpProps> = ({
  to,
  from = 0,
  decimals = 0,
  useGrouping = true,
  prefix = '',
  suffix = '',
  duration = 1.9,
  delay = 0.18,
  once = false,
  amount = 0.45,
  margin = '-24px 0px -24px 0px',
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, { once, amount, margin: margin as `${number}px` });
  const [displayValue, setDisplayValue] = useState<string>(() =>
    formatNumber(prefersReducedMotion ? to : from, decimals, useGrouping)
  );

  const finalText = `${prefix}${formatNumber(to, decimals, useGrouping)}${suffix}`;

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(formatNumber(to, decimals, useGrouping));
      return;
    }

    if (!isInView) {
      if (!once) {
        setDisplayValue(formatNumber(from, decimals, useGrouping));
      }
      return;
    }

    setDisplayValue(formatNumber(from, decimals, useGrouping));

    let controls: { stop: () => void } | null = null;
    const timer = window.setTimeout(() => {
      controls = animate(from, to, {
        duration,
        ease: COUNT_EASE,
        onUpdate: (latest) => {
          setDisplayValue(formatNumber(latest, decimals, useGrouping));
        },
        onComplete: () => {
          setDisplayValue(formatNumber(to, decimals, useGrouping));
        },
      });
    }, Math.max(0, Math.round(delay * 1000)));

    return () => {
      window.clearTimeout(timer);
      controls?.stop();
    };
  }, [isInView, from, to, decimals, useGrouping, duration, delay, once, prefersReducedMotion]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`} aria-label={finalText}>
      <span aria-hidden="true">
        {prefix}
        {displayValue}
        {suffix}
      </span>
    </span>
  );
};

export default ScrollCountUp;
