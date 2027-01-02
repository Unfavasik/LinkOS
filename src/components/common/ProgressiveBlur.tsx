import React from 'react';
import { EdgeBlur } from '../ui/edge-blur';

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
   * - `viewport-top` / `viewport-bottom`: fixed viewport EdgeBlur overlays (rendered
   *   as a sibling outside any `backdrop-filter` ancestor).
   * - `top` / `top-compact` / `bottom` / `dock`: absolute EdgeBlur overlays for
   *   scrollable drawers or positioning wrappers.
   */
  edge?: ProgressiveBlurEdge;
  /** Kept for backwards compatibility across template/platform callers. */
  tone?: ProgressiveBlurTone;
  /** Smoothly show/hide the blur overlay. */
  isVisible?: boolean;
  className?: string;
}

/**
 * Shared app wrapper over `@cult-ui` EdgeBlur (`src/components/ui/edge-blur.tsx`).
 * Uses pure stacked masked `backdrop-filter: blur()` layers ([1, 2, 3, 6, 12]px)
 * with zero background color tint so underlying cards and text blur cleanly at viewport edges.
 */
export const ProgressiveBlur: React.FC<ProgressiveBlurProps> = ({
  edge = 'viewport-top',
  isVisible = true,
  className = '',
}) => {
  const isTopEdge = edge === 'viewport-top' || edge === 'top' || edge === 'top-compact';
  const positioning = edge === 'viewport-top' || edge === 'viewport-bottom' ? 'fixed' : 'absolute';

  return (
    <EdgeBlur
      position={isTopEdge ? 'top' : 'bottom'}
      height={75}
      maxBlur={12}
      positioning={positioning}
      isVisible={isVisible}
      className={className}
    />
  );
};
