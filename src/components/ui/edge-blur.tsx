'use client';

export const DEFAULT_EDGE_BLUR_LAYERS = [1, 2, 3, 6, 12] as const;

export function scaleEdgeBlurLayers(maxBlur = 12): number[] {
  const safeMax = Number.isFinite(maxBlur) ? Math.max(0, maxBlur) : 12;
  const factor = safeMax / 12;
  return DEFAULT_EDGE_BLUR_LAYERS.map((blur) => Math.round(blur * factor * 100) / 100);
}

export interface EdgeBlurProps {
  position?: 'top' | 'bottom';
  height?: number;
  /** Optional override for the strongest layer blur radius in px (default 12 => [1, 2, 3, 6, 12]). */
  maxBlur?: number;
  /** Use `absolute` when pinning inside a scrollable/positioned wrapper instead of the viewport. */
  positioning?: 'fixed' | 'absolute';
  /** Smoothly show/hide the blur overlay without unmounting. */
  isVisible?: boolean;
  className?: string;
}

export function EdgeBlur({
  position = 'bottom',
  height = 75,
  maxBlur = 12,
  positioning = 'fixed',
  isVisible = true,
  className = '',
}: EdgeBlurProps) {
  const blurLayers = maxBlur === 12 ? [...DEFAULT_EDGE_BLUR_LAYERS] : scaleEdgeBlurLayers(maxBlur);
  const isTop = position === 'top';
  const hasZOverride = /\bz-/.test(className);
  const direction = isTop ? 'bottom' : 'top';
  const mask = `linear-gradient(to ${direction}, black, transparent)`;

  return (
    <div
      aria-hidden="true"
      data-edge-blur={position}
      className={`${positioning} inset-x-0 isolate pointer-events-none transition-opacity duration-250 motion-reduce:transition-none ${
        hasZOverride ? '' : 'z-40'
      } ${isTop ? 'top-0' : 'bottom-0'} ${isVisible ? 'opacity-100' : 'opacity-0'} ${className}`}
      style={{ height }}
    >
      {blurLayers.map((blur, index) => (
        <div
          key={DEFAULT_EDGE_BLUR_LAYERS[index]}
          data-edge-blur-layer=""
          className="absolute inset-0"
          style={{
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            maskImage: mask,
            WebkitMaskImage: mask,
          }}
        />
      ))}
    </div>
  );
}

// Convenience exports for specific positions
export function TopBlur({ height = 75 }: { height?: number }) {
  return <EdgeBlur position="top" height={height} />;
}

export function BottomBlur({ height = 75 }: { height?: number }) {
  return <EdgeBlur position="bottom" height={height} />;
}

export default EdgeBlur;
