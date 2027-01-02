import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MessageCircle, Phone, Share2, QrCode as QrIcon, ArrowRight, ChevronRight } from 'lucide-react';
import { Profile, Product, LinkItem, Review } from '../types';
import { StorageService, useActiveUser } from '../lib/storage';
import { useIsAdmin } from '../lib/adminAuth';
import { fetchMyWebsites, resolvePublicSlug } from '../lib/websites';
import { pickResolvedProducts } from '../lib/publicResolution';
import { displaySlugUrl, fullSlugUrl, isValidPublicSlug, normalizePublicSlug } from '../lib/siteConfig';
import { DEMO_REVIEWS } from '../data/demoData';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon } from '../components/common/IosIcon';
import { ProgressiveBlur } from '../components/common/ProgressiveBlur';
import { TemplateSite } from '../components/profile/TemplateSite';
import { SkeletonPublicSite } from '../components/common/Skeleton';
import { ProductDetailModal } from '../components/profile/ProductDetailModal';
import { ShareModal } from '../components/profile/ShareModal';
import { getProfileThemeVars, DARK_MODE_VARS } from '../lib/theme';
import {
  sanitizeProductForPlan,
  sanitizeProfileForPlan,
  usePlanEntitlements,
} from '../lib/planLimits';
import { reportError } from '../lib/reportError';

export const PublicProfilePage: React.FC = () => {
  const { username = 'anant' } = useParams<{ username: string }>();
  const cleanSlug = normalizePublicSlug(username);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isSuspended, setIsSuspended] = useState(false);
  const [isPlanPaused, setIsPlanPaused] = useState(false);
  const [isPlanPausedOwner, setIsPlanPausedOwner] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [reviews] = useState<Review[]>(DEMO_REVIEWS);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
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

  // Page's light/dark mode follows the owner's saved choice (My Page → Design)
  const mode = effectiveProfile?.theme_mode || 'light';

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      setProfile(null);
      setProducts([]);
      setLinks([]);
      setIsSuspended(false);
      setIsPlanPaused(false);
      setIsPlanPausedOwner(false);
      if (!isValidPublicSlug(cleanSlug)) {
        if (isMounted) setLoading(false);
        return;
      }
      try {
        const resolved = await resolvePublicSlug(cleanSlug);
        if (!isMounted || !resolved) return;

        if (resolved.kind === 'website') {
          const site = resolved.website;
          const siteProf = {
            ...site.content,
            id: site.id,
            owner_profile_id: site.content?.id || site.content?.user_id || site.id,
            username: site.slug,
          } as Profile & { products?: Product[] };
          setProfile(siteProf);
          const [fetchedProds, fetchedLinks] = await Promise.all([
            StorageService.getProducts(site.id).catch(() => []),
            StorageService.getLinks(site.id).catch(() => []),
          ]);
          const ownerProds =
            fetchedProds.length === 0 &&
            (!Array.isArray(siteProf.products) || siteProf.products.length === 0) &&
            siteProf.owner_profile_id &&
            siteProf.owner_profile_id !== site.id
              ? await StorageService.getProducts(siteProf.owner_profile_id).catch(() => [])
              : [];
          if (isMounted) {
            setProducts(pickResolvedProducts(fetchedProds, siteProf.products, ownerProds));
            setLinks(fetchedLinks);
            StorageService.recordAnalyticsEvent(site.id, 'page_view', {
              referrer: document.referrer || 'direct',
              path: window.location.pathname,
            }).catch(() => {});
          }
          return;
        }

        if (resolved.kind === 'suspended') {
          setIsSuspended(true);
          return;
        }

        if (resolved.kind === 'plan_paused') {
          setIsPlanPaused(true);
          const ownerId = (resolved as { owner_id?: string | null; user_id?: string | null }).owner_id
            ?? (resolved as { user_id?: string | null }).user_id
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

        const prof = resolved.profile;
        setProfile(prof);
        const [prods, lnks] = await Promise.all([
          StorageService.getProducts(prof.id),
          StorageService.getLinks(prof.id),
        ]);
        if (isMounted) {
          setProducts(prods);
          setLinks(lnks);
          // Record Page View
          StorageService.recordAnalyticsEvent(prof.id, 'page_view', {
            referrer: document.referrer || 'direct',
            path: window.location.pathname,
          }).catch(() => {});
        }
      } catch (err) {
        const msg = reportError('PublicProfilePage.loadData', err);
        if (isMounted) setFetchError(msg || 'Could not load this page. Please check your connection and try again.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    setFetchError(null);
    setLoading(true);
    loadData();

    return () => {
      isMounted = false;
    };
  }, [cleanSlug, activeUser?.id, reloadNonce]);

  if (loading) {
    return <SkeletonPublicSite />;
  }

  if (fetchError && !effectiveProfile) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col items-center justify-center p-5">
        <div role="alert" className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center">
          <div className="flex justify-center">
            <IosIcon icon={QrIcon} color="gray" size="feature" />
          </div>
          <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.04em] text-[#FF3B30]">
            Connection Error
          </p>
          <h1 className="mt-1.5 text-[24px] font-bold tracking-[-0.02em] leading-[1.18] text-[#111827]">
            Unable to load page
          </h1>
          <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43] break-words">
            {fetchError}
          </p>
          <div className="mt-6 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-5 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              Try Again
            </button>
            <Link
              to="/"
              className="flex h-11 items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-5 text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!effectiveProfile) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center">
          <div className="flex justify-center">
            <IosIcon icon={QrIcon} color="gray" size="feature" />
          </div>
          <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            {isSuspended ? 'Site Suspended' : isPlanPaused ? 'Temporarily Offline' : '404 · Site Not Found'}
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold tracking-[-0.02em] leading-[1.18] text-[#111827]">
            {isSuspended ? 'Business Page Suspended' : isPlanPaused ? 'Website Temporarily Paused' : 'Business Page Not Found'}
          </h1>
          <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43] break-words [overflow-wrap:anywhere]">
            {isSuspended
              ? 'This business page has been suspended by LinkOS administration. The page is temporarily unavailable.'
              : isPlanPaused
              ? <>&ldquo;<span className="font-mono text-[#1C1C1E] break-all">{displaySlugUrl(cleanSlug || username)}</span>&rdquo; is temporarily paused because the owner&apos;s plan expired. All content is safely preserved.</>
              : <>No published site lives at &ldquo;<span className="font-mono text-[#1C1C1E] break-all">{displaySlugUrl(cleanSlug || username)}</span>&rdquo; yet, or it may be unpublished or suspended.</>}
          </p>

          <div className="mt-6 space-y-2.5">
            {activeUser && (
              <Link
                to={isAdmin ? '/admin' : isPlanPaused && isPlanPausedOwner ? '/dashboard/websites' : '/dashboard'}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
              >
                <span>{isAdmin ? 'Back to Admin Panel' : isPlanPaused && isPlanPausedOwner ? 'Reactivate in My Websites' : 'Back to Dashboard'}</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </Link>
            )}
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
            {!isSuspended && !isPlanPaused && !activeUser && isValidPublicSlug(cleanSlug) && <Link
              to={`/signup?username=${encodeURIComponent(cleanSlug)}`}
              className="flex h-11 w-full items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-4 text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <span className="truncate">Claim {displaySlugUrl(cleanSlug)}</span>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
            </Link>}
          </div>
        </div>
      </div>
    );
  }

  const pageTitle = `${effectiveProfile.business_name} — ${effectiveProfile.category || 'Official Business Page'}`;
  const pageDescription = effectiveProfile.description || `Official page for ${effectiveProfile.business_name}. Browse products, location, WhatsApp, and contact details.`;
  const canonical = fullSlugUrl(effectiveProfile.username);

  return (
    <div
      className={`min-h-screen bg-[var(--lk-bg,#F4F4F5)] text-[var(--lk-text,#18181B)] flex justify-center selection:bg-zinc-900 selection:text-white pb-24 ${mode === 'dark' ? 'lk-dark' : ''}`}
      style={{ ...getProfileThemeVars(effectiveProfile), ...(mode === 'dark' ? DARK_MODE_VARS : {}) }}
    >
      <SeoHead
        title={pageTitle}
        description={pageDescription}
        ogImage={effectiveProfile.logo_url || effectiveProfile.cover_url}
        canonicalUrl={canonical}
      />

      <main
        className="w-full max-w-lg min-h-screen bg-[var(--lk-surface,#fff)] shadow-xl sm:my-6 sm:rounded-3xl border-x sm:border border-[var(--lk-border,#E4E4E7)] overflow-hidden flex flex-col relative"
        style={{ fontFamily: 'var(--lk-font, inherit)' }}
      >
        <TemplateSite
          profile={effectiveProfile}
          products={effectiveProducts}
          links={effectiveLinks}
          reviews={effectiveReviews}
          onSelectProduct={(p) => setSelectedProduct(p)}
          onShare={() => setIsShareOpen(true)}
        />

        {/* Mobile Sticky Quick Action Bar */}
        <ProgressiveBlur edge="viewport-bottom" tone="neutral" className="sm:hidden z-30" />
        <div className="fixed bottom-0 left-0 right-0 z-40 p-3 bg-white/75 dark:bg-[#0B1120]/70 backdrop-blur-xl border-t border-zinc-200/60 dark:border-white/10 sm:hidden flex gap-2">
          {effectiveProfile.phone && (
            <a
              href={`tel:${effectiveProfile.phone.replace(/[^0-9+]/g, '')}`}
              onClick={() => StorageService.recordAnalyticsEvent(effectiveProfile.id, 'call_click', { source: 'mobile_sticky_bar' })}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#111B2E] font-semibold text-xs text-zinc-800 dark:text-zinc-100 active:scale-98 transition-all"
            >
              <Phone className="w-4 h-4" />
              <span>Call</span>
            </a>
          )}

          {entitlements.canUseBookingAndWhatsappCta && effectiveProfile.whatsapp && (
            <a
              href={`https://wa.me/${effectiveProfile.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                effectiveProfile.whatsapp_message || `Hi ${effectiveProfile.business_name}, I am reaching out from your LinkOS page!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => StorageService.recordAnalyticsEvent(effectiveProfile.id, 'whatsapp_click', { source: 'mobile_sticky_bar' })}
              className="flex-2 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#25D366] text-white font-semibold text-xs active:scale-98 shadow-sm transition-all"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              <span>Chat on WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            aria-label="Share page"
            className="p-3 rounded-xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#111B2E] text-zinc-700 dark:text-zinc-200 active:scale-98"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </main>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        profile={effectiveProfile}
        onClose={() => setSelectedProduct(null)}
      />

      {/* Share Dialog */}
      <ShareModal
        profile={effectiveProfile}
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />
    </div>
  );
};
