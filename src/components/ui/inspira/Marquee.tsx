import React from 'react';

export interface MarqueeProps {
  children: React.ReactNode;
  reverse?: boolean;
  duration?: number;
  gap?: string;
  className?: string;
}

/**
 * Inspira UI Marquee — seamless pause-on-hover horizontal ticker with soft edge fade masks.
 */
export const Marquee: React.FC<MarqueeProps> = ({
  children,
  reverse = false,
  duration = 34,
  gap = '1rem',
  className = '',
}) => {
  const style = {
    '--inspira-duration': `${duration}s`,
    '--inspira-gap': gap,
  } as React.CSSProperties;

  return (
    <div
      style={style}
      className={`inspira-marquee-group inspira-marquee-mask flex overflow-hidden select-none gap-[var(--inspira-gap)] ${className}`}
    >
      <div className={`inspira-marquee-track ${reverse ? 'inspira-marquee-track--reverse' : ''}`}>
        {children}
      </div>
      <div
        aria-hidden="true"
        className={`inspira-marquee-track ${reverse ? 'inspira-marquee-track--reverse' : ''}`}
      >
        {children}
      </div>
    </div>
  );
};

export default Marquee;
