import React from 'react';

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

/**
 * Pure-CSS 5-layer progressive blur scrim (iOS / macOS Liquid Glass style).
 * IMPORTANT: Always render as a sibling of the glass bar (never inside an element
 * that already has `backdrop-filter`), otherwise browsers create an isolated
 * backdrop root and nothing behind the bar is blurred.
 */
export const ProgressiveBlur: React.FC<ProgressiveBlurProps> = ({
  edge = 'viewport-top',
  tone = 'platform',
  isVisible = true,
  className = '',
}) => (
  <div
    aria-hidden="true"
    className={`lk-pblur lk-pblur--${edge} lk-pblur--${tone} ${isVisible ? 'opacity-100' : 'opacity-0'} ${className}`}
  >
    <div className="lk-pblur-layer lk-pblur-l1" />
    <div className="lk-pblur-layer lk-pblur-l2" />
    <div className="lk-pblur-layer lk-pblur-l3" />
    <div className="lk-pblur-layer lk-pblur-l4" />
    <div className="lk-pblur-layer lk-pblur-l5" />
  </div>
);
