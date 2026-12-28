import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

function useHasScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const check = () => {
      setScrolled(window.scrollY > threshold);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [threshold]);

  return scrolled;
}

export const PricingReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className, delay = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const hasScrolled = useHasScrolled();
  const enterInView = useInView(ref, {
    once: false,
    amount: 0.12,
    margin: '0px 0px -6% 0px',
  });
  const anyInView = useInView(ref, {
    once: false,
    amount: 0,
  });
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!anyInView) {
      setRevealed(false);
    } else if (hasScrolled && enterInView) {
      setRevealed(true);
    }
  }, [anyInView, enterInView, hasScrolled]);

  const show = Boolean(reduce) || focused || revealed;

  return (
    <motion.div
      ref={ref}
      className={className}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      initial={reduce ? false : 'hidden'}
      animate={show ? 'visible' : 'hidden'}
      variants={{
        hidden: {
          opacity: 0,
          y: 48,
          filter: 'blur(12px)',
          transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
        },
        visible: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
          transitionEnd: { filter: 'none', transform: 'none' },
        },
      }}
    >
      {children}
    </motion.div>
  );
};

export const RollingPrice: React.FC<{ value: number }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const hasScrolled = useHasScrolled();
  const inView = useInView(ref, {
    once: false,
    amount: 1,
    margin: '0px 0px -12% 0px',
  });
  const anyInView = useInView(ref, {
    once: false,
    amount: 0,
  });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!anyInView) {
      setStarted(false);
    } else if (hasScrolled && inView) {
      setStarted(true);
    }
  }, [anyInView, inView, hasScrolled]);

  const start = Boolean(reduce) || started;
  const [counted, setCounted] = useState(false);

  useEffect(() => {
    if (!start) {
      setCounted(false);
      return;
    }
    const t = window.setTimeout(() => setCounted(true), 1800);
    return () => window.clearTimeout(t);
  }, [start]);

  const text = value.toLocaleString('en-IN');
  const chars = text.split('');

  return (
    <span ref={ref} className="inline-flex">
      <span className="sr-only">{text}</span>
      {chars.map((char, i) => {
        const key = chars.length - i;
        if (!/\d/.test(char)) {
          return (
            <span key={key} aria-hidden="true">
              {char}
            </span>
          );
        }
        const digit = start ? Number(char) : 0;
        return (
          <span
            key={key}
            aria-hidden="true"
            className="inline-block h-[1em] overflow-hidden leading-none"
          >
            <motion.span
              className="flex flex-col"
              initial={false}
              animate={{ y: `-${digit}em` }}
              transition={
                reduce
                  ? { duration: 0 }
                  : !start
                    ? { duration: 0 }
                    : counted
                      ? { type: 'spring', stiffness: 140, damping: 20 }
                      : {
                          duration: 1.2,
                          delay: 0.35 + i * 0.1,
                          ease: [0.22, 1, 0.36, 1],
                        }
              }
            >
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n} className="block h-[1em] leading-none">
                  {n}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
};
