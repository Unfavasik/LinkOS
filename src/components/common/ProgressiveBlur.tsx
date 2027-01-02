import React from 'react';
import { useProgressiveBlurConfig } from '../../lib/progressiveBlurStore';

export type ProgressiveBlurEdge =
  | 'viewport-top'
  | 'viewport-bottom'
  | 'top'
  | 'top-compact'
  | 'bottom'
  | 'dock';

export type ProgressiveBlurTone = 'platform' | 'neutral';

interface ProgressiveBlurProps {
  /**
   * Placement mode:
   * - `viewport-top` / `viewport-bottom`: fixed viewport scrims (MUST be rendered
   *   as a sibling outside any `backdrop-filter` ancestor so Chromium/Safari sample
   *   the real scrolling page underneath).
   * - `top` / `top-compact` / `bottom` / `dock`: absolute edge scrims for non-blurred
   *   positioning wrappers or sticky siblings.
   */
  edge?: ProgressiveBlurEdge;
  /** Matches platform canvas tint (#f7f8fa/#000) or neutral transparent glass for custom storefronts. */
  tone?: ProgressiveBlurTone;
  /** Smoothly show/hide the feathered blur. */
  isVisible?: boolean;
  className?: string;
}

const LAYERS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Pure-CSS 7-layer progressive blur scrim (iOS / macOS Liquid Glass style).
 * Transitions smoothly from 0px at the inner edge to `--lk-pblur-max` (default 20px)
 * right at the viewport edge across 7 overlapping masked backdrop-filter bands.
 *
 * IMPORTANT: Always render as a sibling of the glass bar (never inside an element
 * that already has `backdrop-filter`), otherwise browsers create an isolated
 * backdrop root and nothing behind the bar is blurred.
 */
export const ProgressiveBlur: React.FC<ProgressiveBlurProps> = ({
  edge = 'viewport-top',
  tone = 'platform',
  isVisible = true,
  className = '',
}) => {
  const { topEnabled } = useProgressiveBlurConfig();
  const isTopEdge = edge === 'viewport-top' || edge === 'top' || edge === 'top-compact';
  const effectiveVisible = isVisible && (!isTopEdge || topEnabled);

  return (
    <div
      aria-hidden="true"
      className={`lk-pblur lk-pblur--${edge} lk-pblur--${tone} ${effectiveVisible ? 'opacity-100' : 'opacity-0'} ${className}`}
    >
      {LAYERS.map((n) => (
        <div key={n} className={`lk-pblur-layer lk-pblur-l${n}`} />
      ))}
    </div>
  );
};
