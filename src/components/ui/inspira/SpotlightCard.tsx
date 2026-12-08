import React, { useRef } from 'react';

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  spotColor?: string;
  className?: string;
}

/**
 * Inspira UI SpotlightCard — pointer-tracking soft radial sheen over crisp hairline cards.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  spotColor = 'rgba(0, 122, 255, 0.09)',
  className = '',
  onMouseMove,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
      el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      style={{ '--spot-color': spotColor } as React.CSSProperties}
      className={`inspira-spotlight-card relative overflow-hidden ${className}`}
      {...rest}
    >
      <div aria-hidden="true" className="inspira-spotlight-overlay" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

export default SpotlightCard;
