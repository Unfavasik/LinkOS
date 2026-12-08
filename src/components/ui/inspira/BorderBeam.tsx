import React from 'react';

export interface BorderBeamProps {
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
  className?: string;
}

/**
 * Inspira UI BorderBeam — subtle 1.5px luminous accent beam orbiting a container border.
 * Parent element must have `position: relative` and a border-radius.
 */
export const BorderBeam: React.FC<BorderBeamProps> = ({
  duration = 7,
  colorFrom = '#007AFF',
  colorTo = '#38BDF8',
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      style={
        {
          '--beam-duration': `${duration}s`,
          '--beam-from': colorFrom,
          '--beam-to': colorTo,
        } as React.CSSProperties
      }
      className={`inspira-border-beam ${className}`}
    />
  );
};

export default BorderBeam;
