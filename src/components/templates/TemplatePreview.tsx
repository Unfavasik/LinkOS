import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageTemplate } from '../../data/templates';
import { TemplateSite } from '../profile/TemplateSite';
import { buildTemplatePreviewData } from '../../lib/templateDemoData';
import { useTemplateOverrides } from '../../lib/templateService';
import { THEME_PALETTES } from '../../lib/theme';

interface TemplatePreviewProps {
  template: PageTemplate;
  businessName?: string;
  category?: string;
  className?: string;
  showBranding?: boolean;
}

const VIRTUAL_WIDTH = 390;

const DARK_LAYOUTS = new Set([
  'cafe',
  'salon',
  'godi',
  'terminal',
  'aurora',
  'velvet',
  'darkroom',
  'dusk',
  'forest',
]);

const NOOP = () => {};

/**
 * Renders the REAL live TemplateSite mobile screen scaled proportionally
 * to fit inside template gallery cards and phone preview frames.
 */
export const TemplatePreview: React.FC<TemplatePreviewProps> = ({
  template,
  className,
  showBranding = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(168 / VIRTUAL_WIDTH);
  const { data: overrides } = useTemplateOverrides();
  const override = overrides?.[template.id];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / VIRTUAL_WIDTH);
      }
    };

    updateScale();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateScale);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const previewBundle = useMemo(
    () => buildTemplatePreviewData(template, override),
    [template, override],
  );

  const palette = THEME_PALETTES[previewBundle.profile.theme] ?? THEME_PALETTES.neutral;
  const isDarkSurface =
    DARK_LAYOUTS.has(template.layout) ||
    previewBundle.profile.theme === 'dark' ||
    previewBundle.profile.theme === 'midnight' ||
    previewBundle.profile.theme === 'charcoal';

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[9/15] overflow-hidden select-none ${className ?? ''}`}
      style={{
        background: previewBundle.profile.text_colors?.bg || palette.bg,
        contain: 'layout style paint',
      }}
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{
          width: `${VIRTUAL_WIDTH}px`,
          minHeight: `${Math.round((VIRTUAL_WIDTH * 15) / 9)}px`,
          transform: `scale(${scale})`,
          ...previewBundle.siteVars,
          background: 'var(--lk-bg)',
          color: 'var(--lk-text)',
        }}
      >
        <TemplateSite
          profile={previewBundle.profile}
          products={previewBundle.products}
          links={previewBundle.links}
          reviews={previewBundle.reviews}
          onSelectProduct={NOOP}
          onShare={NOOP}
        />
      </div>

      {showBranding && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 px-2 py-1 text-center text-[7px] font-medium tracking-tight border-t backdrop-blur-xs ${
            isDarkSurface
              ? 'bg-black/65 border-white/10 text-white/75'
              : 'bg-white/85 border-black/10 text-zinc-600'
          }`}
        >
          Powered by <span className="font-extrabold tracking-tight">Linkos</span>
        </div>
      )}
    </div>
  );
};
