import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Globe, ArrowRight, ChevronRight } from 'lucide-react';
import { fetchMyWebsites, resolvePublicCustomDomain, resolvePublicSlug } from '../lib/websites';
import { pickResolvedProducts } from '../lib/publicResolution';
import { StorageService, useActiveUser } from '../lib/storage';
import { useIsAdmin } from '../lib/adminAuth';
import {
  displaySlugUrl,
  fullSlugUrl,
  getAppOrigin,
  isValidPublicSlug,
  normalizePublicSlug,
} from '../lib/siteConfig';
import { TemplateSite } from '../components/profile/TemplateSite';
import { SkeletonPublicSite } from '../components/common/Skeleton';
import { ProductDetailModal } from '../components/profile/ProductDetailModal';
import { ShareModal } from '../components/profile/ShareModal';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon } from '../components/common/IosIcon';
import { getProfileThemeVars, DARK_MODE_VARS } from '../lib/theme';
import { reportError } from '../lib/reportError';
import { DEMO_REVIEWS } from '../data/demoData';
import {
  sanitizeProductForPlan,
  sanitizeProfileForPlan,
  usePlanEntitlements,
} from '../lib/planLimits';
import type { Profile, Product, LinkItem, Review } from '../types';

/** Public renderer for user-created websites (/site/:slug or external custom domains).
 *  Reuses the same TemplateSite renderer as profile pages, fed from the
 *  website's own content snapshot. */
export const PublicWebsitePage: React.FC<{ customDomain?: string }> = ({ customDomain }) => {
  const { slug = '' } = useParams<{ slug: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [reviews] = useState<Review[]>(DEMO_REVIEWS);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isSuspended, setIsSuspended] = useState(false);
  const [isPlanPaused, setIsPlanPaused] = useState(false);
  const [isPlanPausedOwner, setIsPlanPausedOwner] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const activeUser = useActiveUser();
  const isAdmin = useIsAdmin();

  const { entitlements } = usePlanEntitlements(profile);

  const effectiveProfile = useMemo<Profile | null>(() => {
    if (!profile) return null;
    const cleaned = sanitizeProfileForPlan(profile, entitlements);
    cleaned.plan = entitlements.planId;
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

  const cleanSlug = normalizePublicSlug(slug);
  const normalizedDomain = (customDomain || '').trim().toLowerCase().replace(/:\d+$/, '');

  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      setFetchError(null);
      setProfile(null);
      setProducts([]);
      setLinks([]);
      setIsSuspended(false);
      setIsPlanPaused(false);
      setIsPlanPausedOwner(false);
      try {
        if (!normalizedDomain && !isValidPublicSlug(cleanSlug)) {
          return;
        }
        const resolution = normalizedDomain
          ? await resolvePublicCustomDomain(normalizedDomain)
          : await resolvePublicSlug(cleanSlug);
        if (!isMounted) return;
        if (resolution?.kind === 'suspended') {
          setIsSuspended(true);
          return;
        }
        if (resolution?.kind === 'plan_paused') {
          setIsPlanPaused(true);
          const ownerId = (resolution as { owner_id?: string | null; user_id?: string | null }).owner_id
            ?? (resolution as { user_id?: string | null }).user_id
            ?? null;
          if (activeUser?.id && ownerId) {
            setIsPlanPausedOwner(activeUser.id === ownerId);
          } else if (activeUser?.id && cleanSlug) {
            const mine = await fetchMyWebsites().catch(() => []);
            if (isMounted) {
              setIsPlanPausedOwner(
                mine.some((site) => normalizePublicSlug(site.slug) === cleanSlug && Boolean(site.plan_paused)),
              );
            }
          }
          return;
        }
        const site = resolution?.kind === 'website' ? resolution.website : null;
        if (site) {
          const prof = {
            ...site.content,
            id: site.id,
            owner_profile_id: site.content?.id || site.content?.user_id || site.id,
            username: site.slug,
          } as Profile & {
            products?: Product[];
          };
          setProfile(prof);
          const [fetchedProds, fetchedLinks] = await Promise.all([
            StorageService.getProducts(site.id).catch(() => []),
            StorageService.getLinks(site.id).catch(() => []),
          ]);
          const ownerProds =
            fetchedProds.length === 0 &&
            (!Array.isArray(prof.products) || prof.products.length === 0) &&
            prof.owner_profile_id &&
            prof.owner_profile_id !== site.id
              ? await StorageService.getProducts(prof.owner_profile_id).catch(() => [])
              : [];
          if (isMounted) {
            setProducts(pickResolvedProducts(fetchedProds, prof.products, ownerProds));
            setLinks(fetchedLinks);
          }
          StorageService.recordAnalyticsEvent(site.id, 'page_view', {
            referrer: document.referrer || 'direct',
            path: window.location.pathname,
            ...(normalizedDomain ? { custom_domain: normalizedDomain } : {}),
          }).catch(() => {});
        }
      } catch (err) {
        const msg = reportError('PublicWebsitePage.loadSite', err);
        if (isMounted) {
          setFetchError(msg || 'Could not load this page. Please check your connection and try again.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [cleanSlug, normalizedDomain, activeUser?.id, reloadNonce]);

  if (loading) {
    return <SkeletonPublicSite />;
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col items-center justify-center p-5">
        <div role="alert" className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center">
          <div className="flex justify-center">
            <IosIcon icon={Globe} color="orange" size="feature" />
          </div>
          <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Connection Error
          </p>
          <h1 className="mt-1.5 text-[24px] font-bold tracking-[-0.02em] leading-[1.18] text-[#111827]">
            Unable to Load Page
          </h1>
          <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43] break-words [overflow-wrap:anywhere]">
            {fetchError}
          </p>
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!effectiveProfile) {
    const requestedLabel = normalizedDomain || displaySlugUrl(cleanSlug || slug);
    const platformHomeHref = normalizedDomain ? getAppOrigin() || '/' : '/';
    return (
      <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center">
          <div className="flex justify-center">
            <IosIcon icon={Globe} color="gray" size="feature" />
          </div>
          <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            {isSuspended ? 'Site Suspended' : isPlanPaused ? 'Temporarily Offline' : '404 · Site Not Found'}
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold tracking-[-0.02em] leading-[1.18] text-[#111827]">
            {isPlanPaused
              ? 'This Website Is Paused'
              : normalizedDomain
              ? 'Domain Not Connected'
              : 'Website Not Found'}
          </h1>
          <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43] break-words [overflow-wrap:anywhere]">
            {isSuspended
              ? 'This website has been suspended by LinkOS administration. The page is temporarily unavailable.'
              : isPlanPaused
              ? normalizedDomain
                ? `The custom domain "${normalizedDomain}" is temporarily paused because the owner's paid plan expired. All content is safely preserved.`
                : `"${requestedLabel}" is temporarily paused under the owner's current plan limit. If you own this page, reactivate it from your dashboard.`
              : normalizedDomain
              ? `The domain "${normalizedDomain}" is not verified or connected to a live published Linkos website yet.`
              : `No published website lives at "${requestedLabel}" — it may be unpublished, suspended, or the address may be incorrect.`}
          </p>

          <div className="mt-6 space-y-2.5">
            {!normalizedDomain && activeUser && (
              <Link
                to={isAdmin ? '/admin' : isPlanPaused && isPlanPausedOwner ? '/dashboard/websites' : '/dashboard'}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
              >
                <span>{isAdmin ? 'Back to Admin Panel' : isPlanPaused && isPlanPausedOwner ? 'Reactivate in My Websites' : 'Back to Dashboard'}</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </Link>
            )}
            {normalizedDomain ? (
              <a
                href={platformHomeHref}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
              >
                <span>Back to Linkos</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </a>
            ) : (
              <Link
                to="/"
                className={
                  activeUser
                    ? 'flex h-11 w-full items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-4 text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors'
                    : 'flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors'
                }
              >
                <span>Back to Linkos</span>
                {activeUser ? (
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                ) : (
                  <ArrowRight className="w-4 h-4 text-white" />
                )}
              </Link>
            )}
            {!normalizedDomain && (
              <Link
                to="/templates"
                className="flex h-11 w-full items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-4 text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
              >
                <span>Explore Templates</span>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const mode = effectiveProfile.theme_mode || 'light';
  const canonical = normalizedDomain
    ? `https://${normalizedDomain}`
    : fullSlugUrl(cleanSlug || slug);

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
        ogImage={effectiveProfile.logo_url || effectiveProfile.cover_url}
        canonicalUrl={canonical}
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
