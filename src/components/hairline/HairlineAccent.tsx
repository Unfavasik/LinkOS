import React from 'react';
import { GlassCapabilityVisual } from '../ui/GlassCapabilityVisual';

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
 * Shared Apple iOS Classic Glass product UI preview host.
 * Replaces legacy wireframe graphics everywhere HairlineAccent is rendered.
 */
export const HairlineAccent: React.FC<HairlineAccentProps> = ({
  figure,
  label,
  className = '',
  caption,
}) => {
  return (
    <div className={`w-full overflow-hidden rounded-2xl ${className}`} aria-label={label}>
      <GlassCapabilityVisual figureId={figure} size="card" className="rounded-2xl border border-white/85" />
      {caption && (
        <p className="mt-2 px-1 text-[11.5px] font-medium text-[#6B7280] truncate">{caption}</p>
      )}
    </div>
  );
};
