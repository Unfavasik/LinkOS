import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Pencil, ExternalLink } from 'lucide-react';
import { fetchWebsite, type WebsiteRecord } from '../../lib/websites';
import { pickResolvedProducts } from '../../lib/publicResolution';
import { StorageService } from '../../lib/storage';
import { TemplateSite } from '../profile/TemplateSite';
import { ProductDetailModal } from '../profile/ProductDetailModal';
import { SkeletonPublicSite } from '../common/Skeleton';
import { getProfileThemeVars, DARK_MODE_VARS } from '../../lib/theme';
import { DEMO_REVIEWS } from '../../data/demoData';
import { displaySlugUrl } from '../../lib/siteConfig';
import type { Profile, Product, LinkItem, Review } from '../../types';

/** Live preview of a user website (draft or live) rendered with the same
 *  TemplateSite renderer the public /site/:slug page uses, fed from the
 *  website's own content snapshot. Shown in a phone frame so the preview
 *  matches what visitors actually see on mobile. */
export const WebsitePreviewModal: React.FC<{
  websiteId: string;
  onClose: () => void;
}> = ({ websiteId, onClose }) => {
  const [site, setSite] = useState<WebsiteRecord | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      const record = await fetchWebsite(websiteId);
      if (record && isMounted) {
        setSite(record);
        const prods = await StorageService.getProducts(record.id).catch(() => []);
        const snapshotProducts = (record.content as (Profile & { products?: Product[] }) | undefined)?.products;
        if (isMounted) setProducts(pickResolvedProducts(prods, snapshotProducts));
      }
      if (isMounted) setLoading(false);
    })();
    return () => {
      isMounted = false;
    };
  }, [websiteId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const profile = site ? ({ ...site.content, id: site.id, username: site.slug } as Profile) : null;
  const links: LinkItem[] = [];
  const reviews: Review[] = DEMO_REVIEWS;
  const mode = profile?.theme_mode || 'light';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${site?.name ?? 'Website'} live preview`}
      onClick={onClose}
    >
      <div
        className="d21-settings-card ios-modal-solid relative w-full max-w-md bg-white dark:bg-[#141416] rounded-[24px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#e5e8ed] dark:border-white/[0.08] bg-white dark:bg-[#141416] shrink-0">
          <div className="min-w-0">
            <p className="d21-display text-[15px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white truncate">{site?.name || 'Preview'}</p>
            <p className="text-[12px] text-[#007AFF] dark:text-[#0A84FF] font-mono truncate">{site?.slug ? displaySlugUrl(site.slug) : ''}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {site && (
              <Link
                to={`/dashboard/websites/${site.id}/edit`}
                className="d21-btn-primary inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] text-[12px] font-semibold text-white"
              >
                <Pencil className="w-3.5 h-3.5 text-white" />
                Edit
              </Link>
            )}
            {site?.status === 'live' && (
              <a
                href={`/site/${site.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[12px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                Visit
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 rounded-full text-[#646b78] dark:text-[#8e8e93] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] hover:text-[#17181c] dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Phone-frame preview */}
        <div className="flex-1 overflow-y-auto bg-[#f7f8fa] dark:bg-[#000000] p-4">
          {loading ? (
            <SkeletonPublicSite compact />
          ) : profile ? (
            <div className="mx-auto w-full max-w-[390px] rounded-[2rem] border-[6px] border-[#17181c] dark:border-[#2c2c2e] overflow-hidden shadow-xl bg-white">
              <div
                style={{
                  ...(getProfileThemeVars(profile) as React.CSSProperties),
                  ...(mode === 'dark' ? (DARK_MODE_VARS as React.CSSProperties) : {}),
                }}
              >
                <TemplateSite
                  profile={profile}
                  products={products}
                  links={links}
                  reviews={reviews}
                  onSelectProduct={setSelectedProduct}
                  onShare={() => {}}
                />
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[420px] flex items-center justify-center text-sm text-[#646b78] dark:text-[#8e8e93]">
              Preview unavailable.
            </div>
          )}
        </div>
      </div>

      {selectedProduct && profile && (
        <ProductDetailModal profile={profile} product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </div>
  );
};
