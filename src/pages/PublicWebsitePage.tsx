import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { fetchLiveWebsiteBySlug } from '../lib/websites';
import { StorageService } from '../lib/storage';
import { TemplateSite } from '../components/profile/TemplateSite';
import { ProductDetailModal } from '../components/profile/ProductDetailModal';
import { ShareModal } from '../components/profile/ShareModal';
import { SeoHead } from '../components/common/SeoHead';
import { getProfileThemeVars, DARK_MODE_VARS } from '../lib/theme';
import { DEMO_REVIEWS } from '../data/demoData';
import {
  sanitizeProductForPlan,
  sanitizeProfileForPlan,
  usePlanEntitlements,
} from '../lib/planLimits';
import type { Profile, Product, LinkItem, Review } from '../types';

/** Public renderer for user-created websites (websites table, /site/:slug).
 *  Reuses the same TemplateSite renderer as profile pages, fed from the
 *  website's own content snapshot. */
export const PublicWebsitePage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [links] = useState<LinkItem[]>([]);
  const [reviews] = useState<Review[]>(DEMO_REVIEWS);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const { entitlements } = usePlanEntitlements(profile?.plan);

  const effectiveProfile = useMemo<Profile | null>(() => {
    if (!profile) return null;
    const cleaned = sanitizeProfileForPlan(profile, entitlements);
    if (!entitlements.canUseBookingAndWhatsappCta) {
      cleaned.whatsapp = '';
    }
    if (!entitlements.canUseContactLocation) {
      cleaned.address = '';
    }
    return cleaned;
  }, [profile, entitlements]);

  const effectiveProducts = useMemo<Product[]>(() => {
    const capped =
      entitlements.productLimit !== null
        ? products.slice(0, entitlements.productLimit)
        : products;
    return capped.map((p) => sanitizeProductForPlan(p, entitlements));
  }, [products, entitlements]);

  const effectiveLinks = useMemo<LinkItem[]>(
    () => (entitlements.canUseSocialLinks ? links : []),
    [links, entitlements.canUseSocialLinks],
  );

  const effectiveReviews = useMemo<Review[]>(() => {
    if (!entitlements.canUseReviews) return [];
    if (profile?.reviews && profile.reviews.length > 0) return profile.reviews;
    return reviews;
  }, [entitlements.canUseReviews, profile?.reviews, reviews]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      const site = await fetchLiveWebsiteBySlug(slug);
      if (site && isMounted) {
        const prof = { ...site.content, id: site.id, username: site.slug } as Profile & {
          products?: Product[];
        };
        setProfile(prof);
        const fetchedProds = await StorageService.getProducts(site.id).catch(() => []);
        const resolvedProds =
          fetchedProds.length > 0
            ? fetchedProds
            : Array.isArray(prof.products)
              ? prof.products
              : [];
        if (isMounted) setProducts(resolvedProds);
        StorageService.recordAnalyticsEvent(site.id, 'page_view', {
          referrer: document.referrer || 'direct',
          path: window.location.pathname,
        }).catch(() => {});
      }
      if (isMounted) setLoading(false);
    })();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 rounded-full bg-zinc-200 animate-pulse mb-4" />
        <div className="h-5 w-44 bg-zinc-200 animate-pulse rounded-md mb-2" />
        <div className="h-3.5 w-28 bg-zinc-200 animate-pulse rounded-md" />
      </div>
    );
  }

  if (!effectiveProfile) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center mb-4 text-zinc-400">
          <Globe className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-zinc-900 mb-1">Website Not Found</h1>
        <p className="text-sm text-zinc-500 max-w-sm mb-6">
          No published website lives at <span className="font-mono text-zinc-800">linkos.app/{slug}</span> — it may be a draft or the address may be wrong.
        </p>
        <Link
          to="/templates"
          className="px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors"
        >
          Browse Templates
        </Link>
      </div>
    );
  }

  const mode = effectiveProfile.theme_mode || 'light';

  return (
    <div
      style={{
        ...(getProfileThemeVars(effectiveProfile) as React.CSSProperties),
        ...(mode === 'dark' ? (DARK_MODE_VARS as React.CSSProperties) : {}),
      }}
      className="min-h-screen"
    >
      <SeoHead
        title={`${effectiveProfile.business_name} — ${effectiveProfile.category || 'Official Business Page'}`}
        description={effectiveProfile.description || `Official page for ${effectiveProfile.business_name}.`}
        canonicalUrl={`${window.location.origin}/site/${slug}`}
      />
      <TemplateSite
        profile={effectiveProfile}
        products={effectiveProducts}
        links={effectiveLinks}
        reviews={effectiveReviews}
        onSelectProduct={setSelectedProduct}
        onShare={() => setIsShareOpen(true)}
      />
      {selectedProduct && (
        <ProductDetailModal profile={effectiveProfile} product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
      {isShareOpen && (
        <ShareModal profile={effectiveProfile} isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
      )}
    </div>
  );
};
