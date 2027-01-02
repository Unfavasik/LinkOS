import React from 'react';

export type ProgressiveBlurEdge = 'top' | 'top-compact' | 'bottom' | 'dock';
export type ProgressiveBlurTone = 'platform' | 'neutral';

interface ProgressiveBlurProps {
  /** Which edge the blur attaches to relative to its sticky/fixed parent bar. */
  edge?: ProgressiveBlurEdge;
  /** Matches platform canvas tint (#f7f8fa/#000) or neutral transparent glass for custom storefronts. */
  tone?: ProgressiveBlurTone;
  /** Smoothly show/hide the feathered blur (e.g., show on scroll so top hero stays razor-sharp). */
  isVisible?: boolean;
  className?: string;
}

/**
 * Pure-CSS multi-layer progressive blur scrim (iOS / macOS Liquid Glass style).
 * Mount directly inside a sticky/fixed header or bottom dock so scrolling content
 * feathers softly under the bar without creating a hard cutoff line.
 */
export const ProgressiveBlur: React.FC<ProgressiveBlurProps> = ({
  edge = 'top',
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
  </div>
);
