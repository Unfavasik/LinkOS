import React, { useState } from 'react';
import {
  Cabinet,
  Dish,
  Drawer,
  Exploded,
  Hub,
  Padlock,
  Phone,
  Plot,
  Query,
  Riffle,
  Router,
  Settle,
  Terrain,
  Vault,
  type HairlineProps,
} from '@lucasmarkes/hairline/react';

export type HairlineFigureKey =
  | 'cabinet'
  | 'dish'
  | 'drawer'
  | 'exploded'
  | 'hub'
  | 'padlock'
  | 'phone'
  | 'plot'
  | 'query'
  | 'riffle'
  | 'router'
  | 'settle'
  | 'terrain'
  | 'vault';

const FIGURE_MAP: Record<HairlineFigureKey, React.ComponentType<HairlineProps>> = {
  cabinet: Cabinet,
  dish: Dish,
  drawer: Drawer,
  exploded: Exploded,
  hub: Hub,
  padlock: Padlock,
  phone: Phone,
  plot: Plot,
  query: Query,
  riffle: Riffle,
  router: Router,
  settle: Settle,
  terrain: Terrain,
  vault: Vault,
};

interface HairlineAccentProps {
  figure: HairlineFigureKey;
  label?: string;
  intensity?: number;
  play?: boolean;
  surface?: 'white' | 'muted' | 'dark';
  className?: string;
  showReadout?: boolean;
  caption?: string;
}

/**
 * Reusable pointer-reactive Hairline figure host with exact plate matching.
 * Shares Hairline's single page-wide requestAnimationFrame loop.
 */
export const HairlineAccent: React.FC<HairlineAccentProps> = ({
  figure,
  label,
  intensity = 0.55,
  play = true,
  surface = 'white',
  className = '',
  showReadout = false,
  caption,
}) => {
  const [readout, setReadout] = useState('');
  const Component = FIGURE_MAP[figure];
  const surfaceCls =
    surface === 'dark'
      ? 'hairline-surface-dark bg-[#101318]'
      : surface === 'muted'
        ? 'hairline-surface-muted bg-[#F7F7FA]'
        : 'hairline-surface-white bg-white';

  return (
    <div className={`${surfaceCls} ${className}`}>
      <Component
        intensity={intensity}
        play={play}
        theme={surface === 'dark' ? 'dark' : 'light'}
        label={label}
        onRead={showReadout ? setReadout : undefined}
        className="w-full select-none"
      />
      {(showReadout || caption) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#6B7280]">
          {caption ? <span className="truncate">{caption}</span> : <span />}
          {showReadout && (
            <span className="font-mono tabular-nums shrink-0" aria-live="polite">
              {readout || 'ready'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
