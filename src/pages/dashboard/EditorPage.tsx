import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { useSWRConfig } from 'swr';
import { iosToast } from '../../lib/iosToastStore';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import {
  ArrowLeft,
  MoreVertical,
  Eye,
  Copy,
  Check,
  ExternalLink,
  X,
  Camera,
  ChevronDown,
  Pencil,
  Plus,
  MessageCircle,
  Phone,
  Mail,
  Link2,
  MapPin,
  Instagram,
  Facebook,
  Youtube,
  Globe,
  Star,
  Save,
  FileText,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Trash2,
  Wrench,
  PlusCircle,
  GripVertical,
  Package,
  Coffee,
  Lock,
  Crown,
  Sparkles,
  Palette,
  Type,
  RotateCcw,
  Smartphone,
  AlertCircle,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  LifeBuoy,
} from 'lucide-react';
import { LinkOsLogo, LinkosBrand } from '../../components/common/LinkOsLogo';
import { StorageService } from '../../lib/storage';
import { getAppHost, displaySlugUrl } from '../../lib/siteConfig';
import { getTemplateById } from '../../data/templates';
import { coverFor } from '../../data/templateCovers';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  updateTemplate,
  PROMO_BADGES,
  templatePromoBadge,
  withPromoBadge,
  isProTemplate,
  DEFAULT_TEMPLATE_PERMISSIONS,
  resolveTemplatePermissions,
  syncTemplateToWebsites,
  useTemplateOverrides,
  type TemplateOverride,
  type TemplateServices,
  type TemplateEditPermissions,
} from '../../lib/templateService';
import {
  fetchWebsite,
  updateWebsite,
  deleteWebsite,
  isSlugAvailable,
  suggestSlugs,
  slugify,
} from '../../lib/websites';
import { isSiteEffectivelySuspended } from '../../lib/suspension';
import { Profile, Product, ProfileTextColors, ProfileCustomTexts } from '../../types';
import { DEMO_REVIEWS } from '../../data/demoData';
import { useUploadProgress, UploadProgressBar } from '../../components/UploadProgressBar';
import { Skeleton } from '../../components/common/Skeleton';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { PlanLimitError, usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock, PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { planDrawer } from '../../lib/planDrawerStore';
import { InlineEditablePreview } from '../../components/editor/InlineEditablePreview';
import { THEME_PALETTES, FONT_STACKS, getContrastText } from '../../lib/theme';
import { useSmartBack } from '../../hooks/useSmartBack';

const CATEGORY_OPTIONS = [
  'Café & Restaurant',
  'Car & Bike Service',
  'Salon & Spa',
  'Retail Shop',
  'Gym & Fitness',
  'Consulting',
  'Other',
];

const Toggle: React.FC<{ on: boolean; onChange: () => void; label: string }> = ({ on, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={onChange}
    className={`relative w-10 rounded-full transition-colors shrink-0 ${on ? 'bg-[#34C759]' : 'bg-[#E5E5EA]'}`}
    style={{ height: 22 }}
  >
    <span
      className={`absolute top-0.5 rounded-full bg-white shadow transition-[left] ${on ? 'left-[20px]' : 'left-0.5'}`}
      style={{ width: 18, height: 18 }}
    />
  </button>
);

const SectionCard: React.FC<{ title: string; children: React.ReactNode; onEdit?: () => void }> = ({
  title,
  children,
  onEdit,
}) => (
  <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{title}</h3>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-2.5 py-1 text-[13px] font-medium text-[#1C1C1E] hover:bg-[#E5E5EA] transition-colors"
        >
          <Pencil className="w-3.5 h-3.5 text-[#007AFF]" /> Edit
        </button>
      )}
    </div>
    {children}
  </section>
);

const inputCls =
  'w-full rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] px-3.5 py-2.5 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors';

export const EditorPage: React.FC<{ templateMode?: boolean; websiteMode?: boolean }> = ({
  templateMode = false,
  websiteMode = false,
}) => {
  const outletCtx = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  } | null>();
  const { templateId, websiteId } = useParams<{ templateId: string; websiteId: string }>();
  const navigate = useNavigate();
  const goBack = useSmartBack(
    templateMode ? '/admin/templates' : websiteMode ? '/dashboard/websites' : '/dashboard',
  );
  const { mutate: globalMutate } = useSWRConfig();

  const [searchParams, setSearchParams] = useSearchParams();
  const [resolvedWebsiteId, setResolvedWebsiteId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const rawTabParam = searchParams.get('tab');
  const activeTab: 'content' | 'design' | 'settings' | 'preview' =
    rawTabParam === 'design' || rawTabParam === 'settings' || rawTabParam === 'preview'
      ? rawTabParam
      : 'content';
  const setActiveTab = (next: 'content' | 'design' | 'settings' | 'preview') => {
    const updated = new URLSearchParams(searchParams);
    if (next === 'content') {
      updated.delete('tab');
    } else {
      updated.set('tab', next);
    }
    setSearchParams(updated, { replace: true });
  };
  const activeStep = searchParams.get('step') || 'business';
  const jumpToStep = (stepKey: string) => {
    const updated = new URLSearchParams(searchParams);
    updated.delete('tab');
    updated.set('step', stepKey);
    setSearchParams(updated, { replace: true });
    window.requestAnimationFrame(() => {
      document.getElementById(`editor-step-${stepKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerToast = (
    title: string,
    description?: string,
    type: 'success' | 'error' = 'success'
  ) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (type === 'error') {
      iosToast.error(title, description);
    } else if (/unpublish/i.test(title)) {
      iosToast.unpublished(title, description);
    } else if (/publish/i.test(title)) {
      iosToast.published(title, description);
    } else if (/save/i.test(title)) {
      iosToast.saved(title, description);
    } else if (/copi/i.test(title)) {
      iosToast.copied(title, description);
    } else {
      iosToast.success(title, description);
    }
    setSavedToast(true);
    toastTimerRef.current = setTimeout(() => {
      setSavedToast(false);
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const [copied, setCopied] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);

  // Template-mode metadata (library-only fields, saved to the templates table)
  const [tplMeta, setTplMeta] = useState({
    category: '',
    popularity: 0,
    is_pro: false,
    is_active: true,
    badge: '',
    rawTags: [] as string[],
    sort_order: undefined as number | undefined,
  });
  const [tplPermissions, setTplPermissions] = useState<TemplateEditPermissions>({
    ...DEFAULT_TEMPLATE_PERMISSIONS,
  });
  const [tplSyncOptions, setTplSyncOptions] = useState({
    autoSync: true,
    syncDesign: true,
    syncHeadings: true,
    syncMedia: false,
  });
  const [syncingWebsites, setSyncingWebsites] = useState(false);
  const [tplMissing, setTplMissing] = useState(false);
  const { data: templateOverrides } = useTemplateOverrides();
  const [savedSnapshot, setSavedSnapshot] = useState<{ profile: Profile; products: Product[] } | null>(null);

  // Website-mode state: editing a user-owned website from the websites table
  const [websiteSlug, setWebsiteSlug] = useState('');
  const [initialWebsiteSlug, setInitialWebsiteSlug] = useState('');
  const [initialProfileUsername, setInitialProfileUsername] = useState('');
  const [handleStatus, setHandleStatus] = useState<'same' | 'short' | 'checking' | 'free' | 'taken'>('same');
  const [handleSuggestions, setHandleSuggestions] = useState<string[]>([]);
  const [websiteStatus, setWebsiteStatus] = useState<'draft' | 'live' | null>(null);
  const [websiteSuspended, setWebsiteSuspended] = useState<{ id: string; name: string; slug: string } | null>(null);
  const [confirmingSuspendedDelete, setConfirmingSuspendedDelete] = useState(false);
  const [deletingSuspended, setDeletingSuspended] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // inline "add" forms
  const [showAddService, setShowAddService] = useState(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcImage, setNewSvcImage] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newQueueSvcName, setNewQueueSvcName] = useState('');
  const [newQueueSvcPrice, setNewQueueSvcPrice] = useState('');
  const [newQueueSvcMins, setNewQueueSvcMins] = useState('30');
  const [showAddButton, setShowAddButton] = useState(false);
  const [newBtnTitle, setNewBtnTitle] = useState('');
  const [newBtnUrl, setNewBtnUrl] = useState('');
  const [addHoursIdx, setAddHoursIdx] = useState(false);

  // visibility toggles (defaults derived from data)
  const [contactVis, setContactVis] = useState({ whatsapp: true, call: true, email: false, website: true, location: true });
  const [socialVis, setSocialVis] = useState({ instagram: true, facebook: true, youtube: false });
  const [seoVisible, setSeoVisible] = useState(true);
  // Hooks must run unconditionally — this sits above the early returns below.
  const up = useUploadProgress();
  const { entitlements } = usePlanEntitlements(
    outletCtx?.profile || formData || StorageService.getActiveUser()
  );
  const enforcePlan = !templateMode;
  const canUseContactLocation = !enforcePlan || entitlements.canUseContactLocation;
  const canUsePhotoGallery = !enforcePlan || entitlements.canUsePhotoGallery;
  const canUseAdvancedCustomization = !enforcePlan || entitlements.canUseAdvancedCustomization;
  const canUseBookingAndWhatsapp = !enforcePlan || entitlements.canUseBookingAndWhatsappCta;
  const canUseDiscounts = !enforcePlan || entitlements.canUseDiscounts;
  const canUseReviews = !enforcePlan || entitlements.canUseReviews;
  const canUseSocialLinks = !enforcePlan || entitlements.canUseSocialLinks;
  const canUseCustomDomain = !enforcePlan || entitlements.canUseCustomDomain;
  const canRemoveBranding = !enforcePlan || entitlements.canRemoveBranding;
  const productLimit = enforcePlan ? entitlements.productLimit : null;
  const atProductLimit = productLimit !== null && products.length >= productLimit;

  const coverInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (websiteMode && websiteId) {
      // Load the user-owned website's own content snapshot — the template
      // library row is never touched.
      let cancelled = false;
      (async () => {
        const site = await fetchWebsite(websiteId);
        if (cancelled) return;
        if (!site) {
          navigate('/dashboard/websites');
          return;
        }
        const ownerProfile = outletCtx?.profile ?? (await StorageService.getCurrentUserProfile());
        if (isSiteEffectivelySuspended(site, ownerProfile)) {
          setWebsiteSuspended({ id: site.id, name: site.name, slug: site.slug });
          return;
        }
        setWebsiteSuspended(null);
        setResolvedWebsiteId(site.id);
        const catalogId = ownerProfile?.id ?? site.id;
        const contentSnapshot = site.content as (Profile & { products?: Product[] }) | null;
        const hasSavedProductsArray = Array.isArray(contentSnapshot?.products);
        const snapshotProducts = hasSavedProductsArray
          ? contentSnapshot!.products!.map((p) => ({
              ...p,
              profile_id: p.profile_id || catalogId,
            }))
          : [];
        const initialProf = { ...site.content, id: catalogId } as Profile;
        setFormData(initialProf);
        setWebsiteSlug(site.slug);
        setInitialWebsiteSlug(site.slug);
        setWebsiteStatus(site.status);
        if (hasSavedProductsArray) {
          setProducts(snapshotProducts);
          setSavedSnapshot({ profile: structuredClone(initialProf), products: structuredClone(snapshotProducts) });
        } else {
          StorageService.getProducts(catalogId)
            .then((prods) => {
              setProducts(prods);
              setSavedSnapshot({ profile: structuredClone(initialProf), products: structuredClone(prods) });
            })
            .catch(() => {
              setSavedSnapshot({ profile: structuredClone(initialProf), products: [] });
            });
        }
      })();
      return () => {
        cancelled = true;
      };
    }
    if (templateMode && templateId) {
      // Seed the same Profile-shaped editor from the template library row
      let cancelled = false;
      (async () => {
        const base = getTemplateById(templateId);
        if (!base) {
          if (!cancelled) setTplMissing(true);
          return;
        }
        let o: TemplateOverride | null = null;
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.from('templates').select('*').eq('id', templateId).maybeSingle();
          o = (data as TemplateOverride) ?? null;
        }
        if (cancelled) return;
        const svc = (o?.services ?? null) as TemplateServices | null;
        const isSalonBase = base.layout === 'salon';
        const effectiveCategory = (o?.category as string) || base.category;
        const effectiveTags = Array.isArray(o?.tags) ? o.tags : base.tags;
        const effectiveIsPro = o ? isProTemplate(o) : isProTemplate(base);
        const loadedProfile: Profile = {
          id: `tpl_${base.id}`,
          user_id: 'admin',
          business_name: o?.name || base.name,
          username: base.id,
          category: effectiveCategory,
          description: o?.description || base.description,
          logo_url: o?.preview_url || (isSalonBase ? '/images/salon/logo.jpg' : ''),
          avatar_url: o?.preview_url || (isSalonBase ? '/images/salon/logo.jpg' : ''),
          phone: svc?.phone || '',
          whatsapp: svc?.whatsapp || '',
          email: svc?.email || '',
          website: svc?.website || '',
          address: svc?.address || '',
          city: svc?.city || '',
          state: svc?.state || '',
          instagram: svc?.instagram || '',
          country: 'India',
          bio: svc?.bio || o?.description || base.description,
          theme: (o?.theme as Profile['theme']) || base.theme,
          theme_mode: svc?.theme_mode || (isSalonBase ? 'dark' : 'light'),
          accent_color: o?.accent_color || base.accent_color,
          button_style: (o?.button_style as Profile['button_style']) || base.button_style,
          font_family: (o?.font_family as Profile['font_family']) || base.font_family,
          text_colors: svc?.text_colors || {},
          custom_texts: svc?.custom_texts || {},
          template_id: base.id,
          cover_url: o?.cover_url || coverFor(base.id, effectiveCategory),
          gallery:
            svc?.gallery && svc.gallery.length > 0
              ? svc.gallery
              : isSalonBase
                ? ['/images/salon/haircut.jpg', '/images/salon/beard.jpg', '/images/salon/spa.jpg']
                : [],
          business_hours: svc?.business_hours || [],
          service_tags: svc?.tags || [],
          queue_enabled: Boolean(base.queue_type || svc?.queue_services?.length),
          services: svc?.queue_services?.length ? svc.queue_services : base.services || [],
          plan: 'pro',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        const loadedProducts = Array.isArray(svc?.items) ? svc!.items : [];
        setFormData(loadedProfile);
        setProducts(loadedProducts);
        setSavedSnapshot({ profile: structuredClone(loadedProfile), products: structuredClone(loadedProducts) });
        setTplMeta({
          category: effectiveCategory,
          popularity: o?.popularity ?? base.popularity,
          is_pro: effectiveIsPro,
          is_active: o?.is_active ?? true,
          badge: templatePromoBadge({ tags: effectiveTags }) || '',
          rawTags: effectiveTags,
          sort_order: typeof svc?.sort_order === 'number' ? svc.sort_order : undefined,
        });
        setTplPermissions(resolveTemplatePermissions(o));
        setTplSyncOptions((prev) => ({
          ...prev,
          autoSync: svc?.auto_sync_websites !== false,
        }));
      })();
      return () => {
        cancelled = true;
      };
    }
    if (outletCtx?.profile) {
      const initialProf = { ...outletCtx.profile };
      setFormData(initialProf);
      setInitialProfileUsername(outletCtx.profile.username || '');
      StorageService.getProducts(outletCtx.profile.id)
        .then((prods) => {
          setProducts(prods);
          setSavedSnapshot({ profile: structuredClone(initialProf), products: structuredClone(prods) });
        })
        .catch(() => {
          setSavedSnapshot({ profile: structuredClone(initialProf), products: [] });
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateMode, templateId, outletCtx?.profile?.id]);

  // Live Supabase availability check for page address / URL slug in Settings tab
  const activeHandleValue = websiteMode ? websiteSlug : (formData?.username || '');
  useEffect(() => {
    if (templateMode || !canUseCustomDomain || !formData) {
      setHandleStatus('same');
      setHandleSuggestions([]);
      return;
    }
    const raw = activeHandleValue.trim().toLowerCase();
    const clean = websiteMode
      ? (raw ? slugify(raw) : '')
      : raw.replace(/^-+|-+$/g, '');
    const baseline = (websiteMode ? initialWebsiteSlug : initialProfileUsername).trim().toLowerCase();
    if (!clean || clean === baseline) {
      setHandleStatus('same');
      setHandleSuggestions([]);
      return;
    }
    if (clean.length < 4) {
      setHandleStatus('short');
      setHandleSuggestions([]);
      return;
    }
    let cancelled = false;
    setHandleStatus('checking');
    const timer = window.setTimeout(async () => {
      const free = websiteMode
        ? await isSlugAvailable(clean, {
            excludeWebsiteId: resolvedWebsiteId || websiteId,
            currentSlug: initialWebsiteSlug,
            excludeProfileId: outletCtx?.profile?.id,
          })
        : await StorageService.checkUsernameAvailability(clean, outletCtx?.profile?.id || formData.id);
      if (cancelled) return;
      setHandleStatus(free ? 'free' : 'taken');
      if (!free) {
        const nextSuggestions = websiteMode
          ? await suggestSlugs(clean, {
              excludeWebsiteId: resolvedWebsiteId || websiteId,
              excludeProfileId: outletCtx?.profile?.id,
            })
          : await StorageService.suggestAvailableUsernames(clean, outletCtx?.profile?.id || formData.id);
        if (!cancelled) setHandleSuggestions(nextSuggestions);
      } else {
        setHandleSuggestions([]);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    activeHandleValue,
    templateMode,
    canUseCustomDomain,
    websiteMode,
    websiteId,
    initialWebsiteSlug,
    initialProfileUsername,
    outletCtx?.profile?.id,
    formData?.id,
  ]);

  if (tplMissing) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Template not found</p>
        <button type="button" onClick={() => goBack('/admin/templates')} className="mt-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold text-white transition-colors">
          Back to Templates
        </button>
      </div>
    );
  }

  if (websiteMode && websiteSuspended) {
    const supportHref = `/help/contact?subject=${encodeURIComponent(
      `Suspended website: ${websiteSuspended.name} (/${websiteSuspended.slug})`,
    )}`;
    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-6">
        <button
          type="button"
          onClick={() => goBack('/dashboard/websites')}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] hover:text-[#0066D6]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Websites
        </button>

        <div className="mt-4 rounded-2xl border border-[#FF3B30]/45 bg-[#FFF5F5] p-6 shadow-[0_1px_4px_rgba(255,59,48,0.08)]">
          <div className="flex items-start gap-3.5">
            <IosIcon icon={ShieldAlert} color="red" size="feature" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FF3B30] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Suspended
                </span>
                <span className="font-mono text-[12px] text-[#B91C1C]">/{websiteSuspended.slug}</span>
              </div>
              <h1 className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#991B1B]">
                {websiteSuspended.name}
              </h1>
              <p className="mt-1.5 text-[14px] leading-[1.45] text-[#B91C1C]">
                This website is suspended and cannot be edited or published. Contact support for review or delete this website.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {confirmingSuspendedDelete ? (
              <>
                <button
                  type="button"
                  disabled={deletingSuspended}
                  onClick={async () => {
                    setDeletingSuspended(true);
                    try {
                      const ok = await deleteWebsite(websiteSuspended.id);
                      if (!ok) {
                        triggerToast('Delete Failed', 'Could not delete website. Please try again.', 'error');
                        return;
                      }
                      await globalMutate('my-websites');
                      navigate('/dashboard/websites');
                    } catch (err) {
                      console.error('[LinkOS:EditorPage.deleteSuspendedWebsite]', err);
                      triggerToast('Delete Failed', 'Could not delete website. Please try again.', 'error');
                    } finally {
                      setDeletingSuspended(false);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-xl bg-[#FF3B30] text-[14px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  {deletingSuspended ? 'Deleting...' : 'Confirm Delete Website'}
                </button>
                <button
                  type="button"
                  disabled={deletingSuspended}
                  onClick={() => setConfirmingSuspendedDelete(false)}
                  className="inline-flex items-center justify-center px-4 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <Link
                  to={supportHref}
                  className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                >
                  <LifeBuoy className="w-4 h-4" />
                  Contact Support
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmingSuspendedDelete(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-xl border border-[#FF3B30]/40 bg-white text-[14px] font-semibold text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Website
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="mx-auto max-w-lg pb-10 space-y-4" role="status" aria-label="Loading editor">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="w-9 h-9 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-36 rounded-md" />
              <Skeleton className="h-3 w-28 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
        <div className="rounded-2xl border border-[#E5E5EA] bg-white p-5 space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <div className="flex items-center gap-3">
            <Skeleton className="w-16 h-16 rounded-2xl shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-40 rounded-md" />
              <Skeleton className="h-3.5 w-52 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const set = (field: keyof Profile, value: any) =>
    setFormData((prev) => (prev ? { ...prev, [field]: value } : null));

  const liveUrl = websiteMode && websiteSlug ? displaySlugUrl(websiteSlug) : displaySlugUrl(formData.username || '');

  const handleBlocked =
    !templateMode &&
    canUseCustomDomain &&
    (handleStatus === 'taken' || handleStatus === 'short' || handleStatus === 'checking');

  const handlePublish = async () => {
    const targetId = resolvedWebsiteId || websiteId;
    if (!targetId || !formData) return;
    if (handleBlocked) {
      triggerToast('Address Unavailable', 'Please choose an available page address before publishing.', 'error');
      return;
    }
    setPublishing(true);
    try {
      const nextSlug = canUseCustomDomain && websiteSlug.trim() ? slugify(websiteSlug) : initialWebsiteSlug;
      // Publish always saves current edits first (including product images & pricing)
      const updated = await updateWebsite(targetId, {
        content: { ...formData, products } as Profile,
        name: formData.business_name?.trim() || undefined,
        slug: nextSlug || undefined,
        status: websiteStatus === 'live' ? 'draft' : 'live',
      });
      if (!updated) {
        triggerToast('Publish Failed', 'Could not update website status. Please try again.', 'error');
        return;
      }
      if (updated.slug) {
        setWebsiteSlug(updated.slug);
        setInitialWebsiteSlug(updated.slug);
        setHandleStatus('same');
      }
      setWebsiteStatus(websiteStatus === 'live' ? 'draft' : 'live');
      void globalMutate('my-websites');
      void globalMutate(['website', websiteId]);
      triggerToast(
        websiteStatus === 'live' ? 'Unpublished' : 'Website Published!',
        websiteStatus === 'live' ? 'Your website is now a draft.' : `Your website is live at ${displaySlugUrl(updated.slug || websiteSlug)}`,
      );
    } catch (err: any) {
      if (err instanceof PlanLimitError) {
        triggerToast('Live Website Limit', err.message, 'error');
        planDrawer.open({
          title: 'Live Website Limit Reached',
          description: err.message,
          currentPlan: (formData?.plan as 'free' | 'starter' | 'pro' | undefined) || 'free',
          requiredPlan: err.requiredPlan === 'pro' ? 'pro' : 'starter',
          source: 'editor-publish',
        });
      } else if (err instanceof Error && /already taken|at least 4 characters/i.test(err.message)) {
        setHandleStatus('taken');
        triggerToast('Address Taken', err.message, 'error');
      } else {
        triggerToast('Publish Failed', err?.message || 'Could not publish website.', 'error');
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleSave = async () => {
    if (handleBlocked) {
      triggerToast('Address Unavailable', 'Please choose an available page address before saving.', 'error');
      return;
    }
    setSaving(true);
    try {
      const targetId = resolvedWebsiteId || websiteId;
      if (websiteMode && targetId && formData) {
        const nextSlug = canUseCustomDomain && websiteSlug.trim() ? slugify(websiteSlug) : initialWebsiteSlug;
        // Save to the user's own website row (including product images & pricing).
        const res = await updateWebsite(targetId, {
          content: { ...formData, products } as Profile,
          name: formData.business_name?.trim() || undefined,
          slug: nextSlug || undefined,
        });
        if (!res) {
          triggerToast('Save Failed', 'Could not save changes. Please try again.', 'error');
          return;
        }
        setWebsiteSlug(res.slug);
        setInitialWebsiteSlug(res.slug);
        setHandleStatus('same');
        setSavedSnapshot({ profile: structuredClone(formData), products: structuredClone(products) });
        void globalMutate('my-websites');
        void globalMutate(['website', websiteId]);
        triggerToast('Saved Successfully!', 'Your changes are saved. Publish to make them live.');
        return;
      }
      if (templateMode && templateId) {
        const svc: TemplateServices = {
          tags: serviceTags,
          items: products,
          queue_services: formData.services || [],
          gallery: formData.gallery || [],
          business_hours: formData.business_hours || [],
          phone: formData.phone || undefined,
          whatsapp: formData.whatsapp || undefined,
          email: formData.email || undefined,
          website: formData.website || undefined,
          address: formData.address || undefined,
          city: formData.city || undefined,
          state: formData.state || undefined,
          instagram: formData.instagram || undefined,
          bio: formData.bio || undefined,
          theme_mode: formData.theme_mode,
          text_colors: formData.text_colors,
          custom_texts: formData.custom_texts,
          permissions: tplPermissions,
          auto_sync_websites: tplSyncOptions.autoSync,
          ...(typeof tplMeta.sort_order === 'number' ? { sort_order: tplMeta.sort_order } : {}),
        };
        const nextTags = withPromoBadge(tplMeta.rawTags, tplMeta.badge || null);
        const res = await updateTemplate(templateId, {
          name: formData.business_name.trim() || null,
          description: formData.description?.trim() || formData.bio?.trim() || null,
          category: tplMeta.category || formData.category || null,
          theme: formData.theme,
          accent_color: formData.accent_color,
          button_style: formData.button_style,
          font_family: formData.font_family,
          preview_url: formData.avatar_url || formData.logo_url || null,
          cover_url: formData.cover_url || null,
          services: svc,
          tags: nextTags,
          popularity: Number.isFinite(tplMeta.popularity) ? tplMeta.popularity : 0,
          is_pro: tplMeta.is_pro,
          is_active: tplMeta.is_active,
        });
        if (res.error) {
          triggerToast('Failed to Save', typeof res.error === 'string' ? res.error : 'Please check your connection and try again.', 'error');
          return;
        }
        setTplMeta((m) => ({ ...m, rawTags: nextTags }));
        setSavedSnapshot({ profile: structuredClone(formData), products: structuredClone(products) });

        let syncedCount: number | null = null;
        if (tplSyncOptions.autoSync) {
          const syncRes = await syncTemplateToWebsites(templateId, {
            syncDesign: tplSyncOptions.syncDesign,
            syncHeadings: tplSyncOptions.syncHeadings,
            syncMedia: tplSyncOptions.syncMedia,
          });
          if (!syncRes.error) syncedCount = syncRes.updatedCount;
        }

        await Promise.all([
          globalMutate('template-overrides'),
          globalMutate('admin-templates'),
        ]);
        triggerToast(
          'Template Saved & Published!',
          syncedCount !== null
            ? `Updated template & synced improvements to ${syncedCount} live website${syncedCount === 1 ? '' : 's'}.`
            : 'All user previews and template cards now show your updated version.',
        );
        return;
      }
      // Persist the layout defaults when the owner never touched the tags,
      // so the live page keeps showing the same list after a save
      const payload = formData.service_tags?.length ? formData : { ...formData, service_tags: defaultTags };
      const updated = await StorageService.saveProfile(payload);
      setInitialProfileUsername(updated.username || '');
      setHandleStatus('same');
      outletCtx?.setProfile(updated);
      setSavedSnapshot({ profile: structuredClone(updated), products: structuredClone(products) });
      triggerToast('Saved Successfully!', 'Your changes are now live and updated.');
    } catch (err: any) {
      console.error('[v0] Failed to save profile:', err);
      if (err instanceof PlanLimitError) {
        triggerToast('Plan Limit Reached', err.message, 'error');
      } else if (err instanceof Error && /already taken|at least 4 characters/i.test(err.message)) {
        setHandleStatus('taken');
        triggerToast('Address Taken', err.message, 'error');
      } else {
        triggerToast('Save Failed', 'Could not save changes. Please try again.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSyncTemplateNow = async () => {
    if (!templateMode || !templateId) return;
    setSyncingWebsites(true);
    try {
      const res = await syncTemplateToWebsites(templateId, {
        syncDesign: tplSyncOptions.syncDesign,
        syncHeadings: tplSyncOptions.syncHeadings,
        syncMedia: tplSyncOptions.syncMedia,
      });
      if (res.error) {
        triggerToast('Sync Failed', res.error, 'error');
        return;
      }
      triggerToast(
        'Websites Improved!',
        `Applied this template's updates to ${res.updatedCount} existing website${res.updatedCount === 1 ? '' : 's'}.`,
      );
    } finally {
      setSyncingWebsites(false);
    }
  };

  const handleResetUnsaved = () => {
    if (!savedSnapshot) return;
    setFormData(structuredClone(savedSnapshot.profile));
    setProducts(structuredClone(savedSnapshot.products));
    triggerToast('Changes Reverted', 'Restored to the last saved version.');
  };

  const copyUrl = () => {
    navigator.clipboard?.writeText(`https://${liveUrl}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const upload = async (file: File, apply: (url: string) => void) => {
    try {
      const url = await up.run('Processing image…', (report) => StorageService.uploadImage(file, 'products', report));
      apply(url);
    } catch (err: any) {
      console.error('[v0] Image upload failed:', err);
      triggerToast(
        'Upload Failed',
        err instanceof Error && err.message ? err.message : 'Could not upload image. Please try another file.',
        'error',
      );
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const safeUpdates = !canUseDiscounts
      ? { ...updates, offer_price: undefined, discount_pct: undefined }
      : updates;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const merged = { ...p, ...safeUpdates };
        if (canUseDiscounts && ('offer_price' in safeUpdates || 'price' in safeUpdates)) {
          const base = Number(merged.price) || 0;
          const offer = Number(merged.offer_price) || 0;
          merged.discount_pct =
            offer > 0 && base > 0 && offer < base
              ? Math.round((1 - offer / base) * 100)
              : undefined;
        }
        return merged;
      })
    );
    if (!templateMode && !websiteMode && formData) {
      const existing = products.find((p) => p.id === id);
      if (existing) {
        const merged = { ...existing, ...safeUpdates };
        if (canUseDiscounts && ('offer_price' in safeUpdates || 'price' in safeUpdates)) {
          const base = Number(merged.price) || 0;
          const offer = Number(merged.offer_price) || 0;
          merged.discount_pct =
            offer > 0 && base > 0 && offer < base
              ? Math.round((1 - offer / base) * 100)
              : undefined;
        }
        await StorageService.saveProduct(merged).catch(() => {});
      }
    }
  };

  const uploadProductPhoto = async (productId: string, file: File) => {
    try {
      const url = await up.run('Processing image…', (report) => StorageService.uploadImage(file, 'products', report));
      if (productId === 'draft_initial') {
        handleProductChange('draft_initial', { image_url: url });
      } else {
        updateProduct(productId, { image_url: url });
      }
    } catch (err: any) {
      console.error('Failed to upload product image', err);
    }
  };

  const handleAddNewProduct = async () => {
    if (!formData) return;
    if (atProductLimit) {
      triggerToast(
        'Product Limit Reached',
        `Your ${entitlements.planName} plan allows up to ${productLimit} products/services. Upgrade to add more.`,
        'error'
      );
      return;
    }
    const newProd: Product = {
      id: `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profile_id: formData.id,
      name: '',
      description: '',
      price: 0,
      offer_price: undefined,
      currency: '₹',
      image_url: '',
      category: '',
      available: true,
      featured: false,
      sort_order: products.length + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    try {
      const saved = templateMode || websiteMode ? newProd : await StorageService.saveProduct(newProd);
      setProducts((prev) => [...prev, saved]);
    } catch (err) {
      triggerToast(
        'Product Limit Reached',
        err instanceof PlanLimitError ? err.message : 'Could not add product.',
        'error'
      );
    }
  };

  const handleProductChange = async (id: string, updates: Partial<Product>) => {
    if (!canUseDiscounts && ('offer_price' in updates || 'discount_pct' in updates)) {
      triggerToast('Pro Feature', 'Discounts & offer pricing are available on the Pro plan.', 'error');
      return;
    }
    if (id === 'draft_initial') {
      const newProd: Product = {
        id: `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        profile_id: formData?.id || '',
        name: '',
        description: '',
        price: 0,
        offer_price: undefined,
        currency: '₹',
        image_url: '',
        category: '',
        available: true,
        featured: false,
        sort_order: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...updates,
      };
      try {
        const saved = templateMode || websiteMode ? newProd : await StorageService.saveProduct(newProd);
        setProducts([saved]);
      } catch (err) {
        triggerToast(
          'Product Limit Reached',
          err instanceof PlanLimitError ? err.message : 'Could not save product.',
          'error'
        );
      }
      return;
    }
    updateProduct(id, updates);
  };

  const addService = async () => {
    if (!newSvcName.trim() || !formData) return;
    if (atProductLimit) {
      triggerToast(
        'Product Limit Reached',
        `Your ${entitlements.planName} plan allows up to ${productLimit} products/services.`,
        'error'
      );
      return;
    }
    const p: Product = {
      id: `svc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profile_id: formData.id,
      name: newSvcName.trim(),
      description: newSvcDesc.trim(),
      price: Number(newSvcPrice.replace(/[^0-9.]/g, '')) || 0,
      currency: '₹',
      image_url: newSvcImage,
      category: 'Services',
      available: true,
      featured: false,
      sort_order: products.length + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    try {
      const saved = templateMode || websiteMode ? p : await StorageService.saveProduct(p);
      setProducts((prev) => [...prev, saved]);
      setNewSvcName('');
      setNewSvcPrice('');
      setNewSvcDesc('');
      setNewSvcImage('');
      setShowAddService(false);
    } catch (err) {
      triggerToast(
        'Product Limit Reached',
        err instanceof PlanLimitError ? err.message : 'Could not add service.',
        'error'
      );
    }
  };

  const uploadServiceImage = async (file: File) => {
    try {
      const url = await up.run('Processing image…', (report) => StorageService.uploadImage(file, 'products', report));
      setNewSvcImage(url);
    } catch (err: any) {
      console.error('[v0] Service image upload failed:', err);
    }
  };

  // Services feed the live page's "Our Services" carousel (garage/service layouts)
  const services = products.filter((p) => p.category === 'Services');

  // Service tags — the checklist shown in the live page's "Our Services" card (cafe/restaurant layouts)
  const SERVICE_SUGGESTIONS = [
    'Dine-in',
    'Takeaway',
    'Home Delivery',
    'Birthday & Event Bookings',
    'Custom Orders',
    'Free WiFi',
    'Table Reservation',
    'Outdoor Seating',
    'Catering Service',
    'Family Section',
    'Parking Available',
    'Live Music Nights',
  ];
  // Defaults shown on the live page when the owner hasn't picked tags yet —
  // the editor prefills these so what you edit matches what visitors see.
  const DEFAULT_TAGS_BY_LAYOUT: Record<string, string[]> = {
    cafe: ['Dine-in', 'Takeaway', 'Home Delivery', 'Birthday & Event Bookings', 'Custom Orders', 'Free WiFi'],
    garage: ['Engine Diagnostics', 'Oil Change', 'Brake Service', 'Wheel Alignment', 'Car Wash & Detailing', 'AC Service'],
    salon: ['Precision Haircuts', 'Beard Styling', 'Keratin & Hair Spa', 'Bridal & Groom Prep', 'Hot Towel Shave', 'Sanitized Tools'],
    'clothing-rail': ['Tailored Fit & Alterations', 'Express Dispatch', 'Gift Packaging', 'Easy 7-Day Exchange'],
  };
  const templateLayout = getTemplateById(formData.template_id || '')?.layout;
  const defaultTags = DEFAULT_TAGS_BY_LAYOUT[templateLayout || ''] || DEFAULT_TAGS_BY_LAYOUT.cafe;
  const serviceTags = formData.service_tags?.length ? formData.service_tags : defaultTags;
  const addTag = (t: string) => {
    const v = t.trim();
    if (!v || serviceTags.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    set('service_tags', [...serviceTags, v]);
  };
  const removeTag = (t: string) => set('service_tags', serviceTags.filter((x) => x !== t));
  const tagSuggestions = SERVICE_SUGGESTIONS.filter((s) => !serviceTags.some((x) => x.toLowerCase() === s.toLowerCase()));

  const removeProduct = async (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (!templateMode && !websiteMode) await StorageService.deleteProduct(id).catch(() => {});
  };

  const addCustomButton = () => {
    if (!newBtnTitle.trim() || !newBtnUrl.trim()) return;
    const link = {
      id: `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: newBtnTitle.trim(),
      url: newBtnUrl.startsWith('http') ? newBtnUrl : `https://${newBtnUrl}`,
      icon: 'globe',
      enabled: true,
      sort_order: (formData.custom_links?.length || 0) + 1,
    };
    set('custom_links', [...(formData.custom_links || []), link]);
    setNewBtnTitle('');
    setNewBtnUrl('');
    setShowAddButton(false);
  };

  const reviews = DEMO_REVIEWS;
  const review = reviews[reviewIdx % reviews.length];

  const setTextColor = (key: keyof ProfileTextColors, value: string) =>
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            text_colors: {
              ...(prev.text_colors || {}),
              [key]: value || undefined,
            },
          }
        : null,
    );

  const setCustomText = (key: keyof ProfileCustomTexts, value: string) =>
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            custom_texts: {
              ...(prev.custom_texts || {}),
              [key]: value,
            },
          }
        : null,
    );

  const previewPalette = THEME_PALETTES[formData.theme] || THEME_PALETTES.neutral;
  const previewAccent = formData.accent_color || '#007AFF';
  const previewProfile: Profile = {
    ...formData,
    logo_url: formData.avatar_url || formData.logo_url,
    service_tags: serviceTags,
  };
  const previewVars = {
    '--lk-bg': formData.text_colors?.bg || previewPalette.bg,
    '--lk-surface': formData.text_colors?.surface || previewPalette.surface,
    '--lk-text': formData.text_colors?.body || previewPalette.text,
    '--lk-heading': formData.text_colors?.heading || formData.text_colors?.body || previewPalette.text,
    '--lk-sub': formData.text_colors?.muted || previewPalette.sub,
    '--lk-border': previewPalette.border,
    '--lk-accent': previewAccent,
    '--lk-accent-text': formData.text_colors?.button_text || getContrastText(previewAccent),
    fontFamily: FONT_STACKS[formData.font_family] || FONT_STACKS.inter,
  } as React.CSSProperties;

  const activePermissions: TemplateEditPermissions = templateMode
    ? tplPermissions
    : resolveTemplatePermissions(
        formData.template_id ? templateOverrides?.[formData.template_id] : undefined,
      );

  const isDirty = Boolean(
    savedSnapshot && JSON.stringify({ profile: formData, products }) !== JSON.stringify(savedSnapshot),
  );
  useUnsavedChanges(isDirty);

  const fullPreviewHref = templateMode
    ? `/templates/preview/${templateId}`
    : websiteMode
      ? `/${websiteSlug}`
      : `/${formData.username}`;

  const renderLiveDevicePreview = () => (
    <InlineEditablePreview
      profile={previewProfile}
      products={products}
      previewVars={previewVars}
      isAdminMode={templateMode}
      permissions={activePermissions}
      fullPreviewHref={fullPreviewHref}
      onUpdateProfile={(patch) =>
        setFormData((prev) => (prev ? { ...prev, ...patch } : null))
      }
      onUpdateCustomText={(key, value) => setCustomText(key, value)}
      onUpdateProduct={(productId, patch) => handleProductChange(productId, patch)}
    />
  );

  return (
    <div className="mx-auto pb-28 max-w-6xl">
      <UploadProgressBar
        {...up}
        tone="light"
        className="fixed bottom-4 left-1/2 z-50 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-xl p-3 shadow-xl"
      />

      {/* ── Header ── */}
      {templateMode ? (
        <div className="sticky top-[68px] z-20 mb-5 rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-xl px-3.5 py-3 shadow-[0_4px_18px_rgba(15,23,42,0.05)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => goBack('/admin/templates')}
              aria-label="Back to templates"
              className="w-9 h-9 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] flex items-center justify-center text-[#1C1C1E] transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[16px] font-bold tracking-[-0.015em] text-[#1C1C1E] truncate">
                  {formData.business_name || templateId}
                </h1>
                {tplMeta.is_pro ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FF9500]/15 text-[#B45309] text-[11px] font-bold">
                    <Crown className="w-3 h-3" /> Pro
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#34C759]/12 text-[#15803D] text-[11px] font-bold">
                    Free
                  </span>
                )}
                {tplMeta.badge && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#007AFF]/12 text-[#007AFF] text-[11px] font-bold">
                    <Sparkles className="w-3 h-3" /> {tplMeta.badge}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#6B7280] truncate">
                Admin Template Studio · ID: {templateId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`/templates/preview/${templateId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[13px] font-semibold text-[#1C1C1E] transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[#007AFF]" />
              <span className="hidden sm:inline">Preview</span>
            </a>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[13px] font-semibold text-white shadow-xs transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving…' : tplSyncOptions.autoSync ? 'Save & Sync Template' : 'Save Template'}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goBack()}
              aria-label="Go back"
              className="p-2 rounded-full text-[#1C1C1E] hover:bg-black/5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <LinkOsLogo size="sm" tone="dark" />
          </div>
          <div className="flex items-center gap-2">
            <a
              href={fullPreviewHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E5EA] bg-white px-3 py-1.5 text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <IosIcon icon={Eye} color="blue" size="compact" /> Preview
            </a>
            <button type="button" aria-label="More options" className="p-2 rounded-full text-[#6B7280] hover:bg-black/5 hover:text-[#1C1C1E] transition-colors">
              <MoreVertical className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
            </button>
          </div>
        </div>
      )}

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-6 xl:items-start">
        <div className="min-w-0">
          {/* ── Segmented Tabs ── */}
          <div className={`grid gap-1 rounded-2xl bg-[#E5E5EA]/80 p-1 ${templateMode ? 'grid-cols-3 xl:grid-cols-2' : 'grid-cols-4 xl:grid-cols-3'}`}>
            {(templateMode
              ? [
                  { id: 'content' as const, label: 'Texts & Media', icon: Type, hideOnXl: false },
                  { id: 'design' as const, label: 'Colors & Style', icon: Palette, hideOnXl: false },
                  { id: 'preview' as const, label: 'Live Preview', icon: Smartphone, hideOnXl: true },
                ]
              : [
                  { id: 'content' as const, label: 'content', icon: null, hideOnXl: false },
                  { id: 'design' as const, label: 'design', icon: null, hideOnXl: false },
                  { id: 'settings' as const, label: 'settings', icon: null, hideOnXl: false },
                  { id: 'preview' as const, label: 'Preview', icon: Smartphone, hideOnXl: true },
                ]
            ).map((t) => {
              const locked = t.id === 'design' && (!canUseAdvancedCustomization || (!templateMode && !activePermissions.allow_design_edit));
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-2 rounded-xl text-[13px] sm:text-[14px] font-semibold capitalize transition-all inline-flex items-center justify-center gap-1.5 ${
                    t.hideOnXl ? 'xl:hidden' : ''
                  } ${
                    activeTab === t.id ? 'bg-white text-[#1C1C1E] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                  {t.label}
                  {locked && <Lock className="w-3.5 h-3.5 text-[#8E8E93]" aria-label="Locked" />}
                </button>
              );
            })}
          </div>

          {savedToast && (
            <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#34C759]/30 bg-[#34C759]/10 px-3.5 py-2.5 text-[14px] font-semibold text-[#15803D]">
              <IosIcon icon={Check} color="green" size="compact" /> {templateMode ? 'Template updated & synced to previews' : 'Changes saved & live'}
            </div>
          )}

          {/* ══════════ MOBILE/TABLET LIVE PREVIEW TAB ══════════ */}
          {activeTab === 'preview' && (
            <div className="mt-4 xl:hidden">
              {renderLiveDevicePreview()}
            </div>
          )}

      {/* ══════════ CONTENT TAB ══════════ */}
      {activeTab === 'content' && (
        <div className="mt-4 space-y-4">
          {/* Guided Section Bar (mirrors Setup Website 7 steps + URL ?step= sync) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { key: 'business', label: 'Business' },
              { key: 'photos', label: 'Photos & Bio' },
              { key: 'contact', label: 'Contact & Location' },
              { key: 'products', label: 'Products' },
              { key: 'services', label: 'Services' },
              { key: 'reviews', label: 'Reviews' },
              { key: 'social', label: 'Social Links' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => jumpToStep(item.key)}
                className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  activeStep === item.key
                    ? 'bg-[#007AFF] text-white border-[#007AFF]'
                    : 'bg-white text-[#3C3C43] border-[#E5E5EA] hover:bg-[#F2F2F7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Page Status */}
          {!templateMode && (
          <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IosIcon icon={Globe} color="green" size="row" />
                <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Page Status</h3>
              </div>
              <span className="text-[13px] font-semibold text-[#34C759]">
                Published
              </span>
            </div>
            <p className="mt-2 text-[13px] text-[#6B7280]">Your page is live at</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button type="button" onClick={copyUrl} className="flex items-center gap-1.5 text-[14px] font-semibold text-[#007AFF] hover:underline transition-colors">
                {liveUrl}
                {copied ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <Copy className="w-3.5 h-3.5 text-[#8E8E93]" />}
              </button>
              <a
                href={`/${formData.username}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 h-9 text-[14px] font-semibold text-white transition-colors shrink-0"
              >
                Visit Page <ExternalLink className="w-3.5 h-3.5 text-white" />
              </a>
            </div>
          </section>
          )}

          {/* Template Publishing, Tier & Badges (admin template mode) */}
          {templateMode && (
            <SectionCard title="Template Tier, Badge & Gallery Settings">
              {/* Pro / Premium Toggle Banner */}
              <div
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                  tplMeta.is_pro
                    ? 'bg-[#FF9500]/10 border-[#FF9500]/35'
                    : 'bg-[#F2F2F7] border-[#E5E5EA]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <IosIcon icon={Crown} color={tplMeta.is_pro ? 'orange' : 'gray'} size="row" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#1C1C1E]">
                      {tplMeta.is_pro ? 'Pro / Premium Template' : 'Free Template'}
                    </p>
                    <p className="text-[12px] text-[#6B7280]">
                      {tplMeta.is_pro
                        ? 'Unlocked automatically for users on Starter & Pro plans.'
                        : 'Available to all users including Free accounts.'}
                    </p>
                  </div>
                </div>
                <Toggle
                  on={tplMeta.is_pro}
                  label="Pro template"
                  onChange={() => setTplMeta((m) => ({ ...m, is_pro: !m.is_pro }))}
                />
              </div>

              {/* Promo Badges: Bestseller, New, Hot, Popular, Trending */}
              <div className="mt-3.5">
                <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-2">
                  Promotional Badge (Shown on Templates Page)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['', ...PROMO_BADGES] as const).map((b) => {
                    const active = tplMeta.badge === b;
                    return (
                      <button
                        key={b || 'none'}
                        type="button"
                        onClick={() => setTplMeta((m) => ({ ...m, badge: b }))}
                        className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors inline-flex items-center gap-1 ${
                          active
                            ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-2xs'
                            : 'bg-[#F2F2F7] border-[#E5E5EA] text-[#3C3C43] hover:bg-[#E5E5EA]'
                        }`}
                      >
                        {b && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                        {b || 'None'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tpl-category" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Category</label>
                  <select
                    id="tpl-category"
                    value={tplMeta.category}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTplMeta((m) => ({ ...m, category: val }));
                      set('category', val);
                    }}
                    className={inputCls}
                  >
                    {['Business', 'Food & Cafe', 'Retail', 'Services', 'Beauty & Spa', 'Fitness', 'Creative', 'Real Estate', 'Education', 'Events', 'Health', 'Tech'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tpl-popularity" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Popularity Score</label>
                  <input
                    id="tpl-popularity"
                    type="number"
                    min={0}
                    max={100}
                    value={tplMeta.popularity}
                    onChange={(e) => setTplMeta((m) => ({ ...m, popularity: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-[#E5E5EA] flex items-center justify-between">
                <div>
                  <p className="text-[14px] font-medium text-[#1C1C1E]">Visible in Templates Gallery</p>
                  <p className="text-[12px] text-[#6B7280]">Turn off to hide this template from users</p>
                </div>
                <Toggle on={tplMeta.is_active} label="Template active" onChange={() => setTplMeta((m) => ({ ...m, is_active: !m.is_active }))} />
              </div>
            </SectionCard>
          )}

          {/* Admin: User Edit Permissions */}
          {templateMode && (
            <SectionCard title="User Edit Permissions (What Users Can Edit)">
              <p className="text-[12px] text-[#6B7280] -mt-1 mb-3">
                Control which sections merchants/owners can edit when using this template. Locked fields stay protected in both form inputs and tap-to-edit preview.
              </p>
              <div className="divide-y divide-[#E5E5EA]">
                {(
                  [
                    { key: 'allow_text_edit', label: 'Edit Headings & Texts', desc: 'Business name, bio, section titles & descriptions' },
                    { key: 'allow_media_edit', label: 'Edit Photos & Cover Media', desc: 'Cover image, logo/avatar & gallery photos' },
                    { key: 'allow_design_edit', label: 'Edit Colors, Fonts & Layout', desc: 'Appearance mode, palette, accent & typography' },
                    { key: 'allow_products_edit', label: 'Edit Catalog & Prices', desc: 'Products, services, menu items & pricing' },
                    { key: 'allow_contact_edit', label: 'Edit Contact & Socials', desc: 'Phone, WhatsApp, email, address & social links' },
                    { key: 'allow_cta_edit', label: 'Edit Buttons & Actions', desc: 'Custom CTA buttons, quick actions & booking links' },
                  ] as const
                ).map((perm) => (
                  <div key={perm.key} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1C1C1E] flex items-center gap-1.5">
                        {tplPermissions[perm.key] ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#34C759] shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-[#FF9500] shrink-0" />
                        )}
                        {perm.label}
                      </p>
                      <p className="text-[12px] text-[#6B7280]">{perm.desc}</p>
                    </div>
                    <Toggle
                      on={tplPermissions[perm.key]}
                      label={perm.label}
                      onChange={() =>
                        setTplPermissions((prev) => ({ ...prev, [perm.key]: !prev[perm.key] }))
                      }
                    />
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Admin: Improve All Websites Using This Template */}
          {templateMode && (
            <SectionCard title="Improve All Websites Using This Template">
              <p className="text-[12px] text-[#6B7280] -mt-1 mb-3">
                Push template design, layout, and heading improvements to every existing website built on{' '}
                <span className="font-semibold text-[#1C1C1E]">{templateId}</span> without overwriting merchant names, contacts, or products.
              </p>
              <div className="divide-y divide-[#E5E5EA]">
                <div className="py-2.5 first:pt-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#1C1C1E]">Sync Design &amp; Layout</p>
                    <p className="text-[12px] text-[#6B7280]">Theme, palette, colors, fonts &amp; button styles</p>
                  </div>
                  <Toggle
                    on={tplSyncOptions.syncDesign}
                    label="Sync Design & Layout"
                    onChange={() => setTplSyncOptions((s) => ({ ...s, syncDesign: !s.syncDesign }))}
                  />
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#1C1C1E]">Sync Section Headings</p>
                    <p className="text-[12px] text-[#6B7280]">Custom section labels &amp; CTA button titles</p>
                  </div>
                  <Toggle
                    on={tplSyncOptions.syncHeadings}
                    label="Sync Section Headings"
                    onChange={() => setTplSyncOptions((s) => ({ ...s, syncHeadings: !s.syncHeadings }))}
                  />
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#1C1C1E]">Sync Cover Media</p>
                    <p className="text-[12px] text-[#6B7280]">Replace default cover/avatar across websites</p>
                  </div>
                  <Toggle
                    on={tplSyncOptions.syncMedia}
                    label="Sync Cover Media"
                    onChange={() => setTplSyncOptions((s) => ({ ...s, syncMedia: !s.syncMedia }))}
                  />
                </div>
                <div className="py-2.5 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#1C1C1E]">Auto-sync on Save</p>
                    <p className="text-[12px] text-[#6B7280]">Automatically update all websites whenever you save</p>
                  </div>
                  <Toggle
                    on={tplSyncOptions.autoSync}
                    label="Auto-sync on Save"
                    onChange={() => setTplSyncOptions((s) => ({ ...s, autoSync: !s.autoSync }))}
                  />
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#E5E5EA] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-[#6B7280]">
                  Safe sync: keeps owner business name, phone, email, catalog &amp; orders intact.
                </span>
                <button
                  type="button"
                  onClick={handleSyncTemplateNow}
                  disabled={syncingWebsites || saving}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1C1C1E] hover:bg-black text-[13px] font-semibold text-white transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingWebsites ? 'animate-spin' : ''}`} />
                  {syncingWebsites ? 'Syncing…' : 'Sync to All Websites Now'}
                </button>
              </div>
            </SectionCard>
          )}

          {/* Owner: Template Permission Notice if Admin locked any editing capabilities */}
          {!templateMode && Object.values(activePermissions).some((v) => !v) && (
            <div className="rounded-2xl border border-[#FF9500]/30 bg-[#FF9500]/8 px-3.5 py-2.5 flex items-start gap-2.5 text-[12px] text-[#92400E]">
              <Lock className="w-4 h-4 text-[#FF9500] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold text-[#78350F]">Some template sections are locked by admin</p>
                <p className="mt-0.5 text-[#92400E]">
                  Locked:{' '}
                  {[
                    !activePermissions.allow_text_edit && 'Texts',
                    !activePermissions.allow_media_edit && 'Media',
                    !activePermissions.allow_design_edit && 'Design',
                    !activePermissions.allow_products_edit && 'Catalog',
                    !activePermissions.allow_contact_edit && 'Contacts',
                    !activePermissions.allow_cta_edit && 'Buttons',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>
          )}

          {/* Cover Image */}
          <div id="editor-step-photos" className="scroll-mt-20">
          <SectionCard title={templateMode ? 'Template Cover Image (Templates Page & Hero)' : 'Cover Image'}>
            {formData.cover_url?.trim() ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E5E5EA] bg-[#18181B]">
                <img src={formData.cover_url.trim()} alt="Cover preview" className="h-44 w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <button
                  type="button"
                  onClick={() => set('cover_url', '')}
                  aria-label="Remove cover image"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 backdrop-blur text-white flex items-center justify-center hover:bg-black/80"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-xl bg-black/70 backdrop-blur border border-white/20 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-black/85 transition-colors"
                >
                  <Camera className="w-4 h-4" /> Change Cover Image
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="w-full rounded-xl border border-dashed border-[#C7C7CC] bg-[#F2F2F7] py-8 flex flex-col items-center gap-1.5 text-[#6B7280] hover:text-[#1C1C1E] hover:border-[#007AFF] transition-colors"
              >
                <Camera className="w-5 h-5 text-[#007AFF]" />
                <span className="text-[14px] font-medium">Upload Cover Image</span>
              </button>
            )}
            {templateMode && (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  value={formData.cover_url || ''}
                  onChange={(e) => set('cover_url', e.target.value)}
                  placeholder="Or paste cover image URL (https://…)"
                  className={`${inputCls} flex-1 text-[13px] py-2`}
                />
                {templateId && (
                  <button
                    type="button"
                    onClick={() => set('cover_url', coverFor(templateId, tplMeta.category || formData.category))}
                    title="Reset to default cover"
                    className="h-9 px-2.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[12px] font-medium text-[#3C3C43] shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
            <p className="mt-2 text-center text-[12px] text-[#6B7280]">
              {templateMode
                ? 'This cover appears on the Templates gallery card, detail page, and template hero.'
                : 'Recommended size: 1200 × 630'}
            </p>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => set('cover_url', url))}
            />
          </SectionCard>
          </div>

          {/* Basic Information */}
          <div id="editor-step-business" className="scroll-mt-20">
          <SectionCard title="Basic Information">
            <div className="flex gap-3">
              <div className="flex-1 space-y-3">
                <div>
                  <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Business Name</label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
                    <input
                      type="text"
                      maxLength={60}
                      value={formData.business_name}
                      onChange={(e) => set('business_name', e.target.value)}
                      className={`${inputCls} pl-9 pr-12`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#8E8E93]">{formData.business_name.length}/60</span>
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Short Description</label>
                  <div className="relative">
                    <textarea
                      rows={2}
                      maxLength={120}
                      value={formData.description}
                      onChange={(e) => set('description', e.target.value)}
                      className={`${inputCls} resize-none pb-5`}
                    />
                    <span className="absolute right-3 bottom-2 text-[11px] text-[#8E8E93]">{formData.description.length}/120</span>
                  </div>
                </div>
              </div>
              <div className="relative w-24 shrink-0 self-start">
                <div className="h-28 w-full rounded-xl overflow-hidden border border-[#E5E5EA] bg-[#F2F2F7]">
                  {(formData.avatar_url?.trim() || formData.logo_url?.trim()) ? (
                    <img src={(formData.avatar_url?.trim() || formData.logo_url?.trim())} alt="Logo preview" className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="absolute bottom-1.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-lg bg-black/75 backdrop-blur px-2 py-1 text-[11px] font-semibold text-white hover:bg-black/90 transition-colors whitespace-nowrap"
                >
                  <Camera className="w-3 h-3" /> Change
                </button>
              </div>
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => set('avatar_url', url))}
            />
            <div className="mt-3">
              <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Category</label>
              <div className="relative">
                <Coffee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#FF9500] pointer-events-none" aria-hidden="true" />
                <select
                  value={formData.category}
                  onChange={(e) => set('category', e.target.value)}
                  className={`${inputCls} appearance-none pl-9 pr-9`}
                >
                  {[...new Set([formData.category, ...CATEGORY_OPTIONS])].filter(Boolean).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none" />
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Hero Tagline</label>
              <input
                type="text"
                maxLength={120}
                value={formData.custom_texts?.tagline || ''}
                onChange={(e) => setCustomText('tagline', e.target.value)}
                placeholder="e.g. Freshly brewed coffee & artisan pastries"
                className={inputCls}
              />
            </div>
            <div className="mt-3">
              <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">About / Full Bio</label>
              <textarea
                rows={3}
                maxLength={300}
                value={formData.bio || ''}
                onChange={(e) => set('bio', e.target.value)}
                placeholder="Tell visitors your story, specialties, and what makes your business unique."
                className={`${inputCls} resize-none`}
              />
            </div>
          </SectionCard>
          </div>

          {/* Website Section Texts & Labels (Admin Template Mode) */}
          {templateMode && (
            <SectionCard title="Website Text Labels & Headings">
              <p className="text-[12px] text-[#6B7280] mb-3">
                Customize hero eyebrow, button label, and section headings across the template. Leave blank to keep default text.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Hero Tagline / Eyebrow
                  </label>
                  <input
                    type="text"
                    value={formData.custom_texts?.tagline || ''}
                    onChange={(e) => setCustomText('tagline', e.target.value)}
                    placeholder="e.g. Hair Salon & Grooming Studio"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Primary Button Text
                  </label>
                  <input
                    type="text"
                    value={formData.custom_texts?.cta_label || ''}
                    onChange={(e) => setCustomText('cta_label', e.target.value)}
                    placeholder="e.g. Book Chair & Get Token"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Services / Catalog Title
                  </label>
                  <input
                    type="text"
                    value={formData.custom_texts?.services_heading || ''}
                    onChange={(e) => setCustomText('services_heading', e.target.value)}
                    placeholder="e.g. Signature Services"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Booking / Queue Title
                  </label>
                  <input
                    type="text"
                    value={formData.custom_texts?.booking_heading || ''}
                    onChange={(e) => setCustomText('booking_heading', e.target.value)}
                    placeholder="e.g. Live Chair Queue"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Gallery Section Title
                  </label>
                  <input
                    type="text"
                    value={formData.custom_texts?.gallery_heading || ''}
                    onChange={(e) => setCustomText('gallery_heading', e.target.value)}
                    placeholder="e.g. Studio Gallery"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Hours / Contact Title
                  </label>
                  <input
                    type="text"
                    value={formData.custom_texts?.hours_heading || ''}
                    onChange={(e) => setCustomText('hours_heading', e.target.value)}
                    placeholder="e.g. Opening Hours & Visit"
                    className={inputCls}
                  />
                </div>
              </div>
            </SectionCard>
          )}

          {/* Contact Information */}
          <div id="editor-step-contact" className="scroll-mt-20">
          <SectionCard title="Contact Information">
            <div className="divide-y divide-[#E5E5EA]">
              {([
                { key: 'whatsapp', icon: MessageCircle, color: 'green' as IosIconColor, label: 'WhatsApp', value: formData.whatsapp, setVal: (v: string) => set('whatsapp', v), locked: !canUseBookingAndWhatsapp, req: 'Pro', featureKey: 'booking_whatsapp' as const },
                { key: 'call', icon: Phone, color: 'blue' as IosIconColor, label: 'Call', value: formData.phone, setVal: (v: string) => set('phone', v), locked: false, req: '', featureKey: null },
                { key: 'email', icon: Mail, color: 'teal' as IosIconColor, label: 'Email', value: formData.email, setVal: (v: string) => set('email', v), locked: false, req: '', featureKey: null },
                { key: 'website', icon: Link2, color: 'blue' as IosIconColor, label: 'Website', value: formData.website, setVal: (v: string) => set('website', v), locked: false, req: '', featureKey: null },
                { key: 'location', icon: MapPin, color: 'orange' as IosIconColor, label: 'Location', value: [formData.city, formData.state].filter(Boolean).join(', '), setVal: (v: string) => set('city', v), locked: !canUseContactLocation, req: 'Starter+', featureKey: 'contact_location' as const },
              ] as const).map((row) => (
                <div key={row.key} className={`flex items-center gap-3 py-2.5 first:pt-0 last:pb-0 ${row.locked ? 'opacity-80' : ''}`}>
                  <IosIcon icon={row.icon} color={row.color} size="row" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[14px] font-semibold text-[#1C1C1E]">{row.label}</p>
                      {row.locked && row.featureKey && (
                        <button
                          type="button"
                          onClick={() =>
                            planDrawer.openForFeature(row.featureKey, {
                              currentPlan: entitlements.planId,
                              source: `editor-contact-${row.key}`,
                            })
                          }
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#FF9500] hover:underline cursor-pointer"
                        >
                          <Lock className="w-3 h-3" /> {row.req}
                        </button>
                      )}
                    </div>
                    {row.locked && row.featureKey ? (
                      <button
                        type="button"
                        onClick={() =>
                          planDrawer.openForFeature(row.featureKey, {
                            currentPlan: entitlements.planId,
                            source: `editor-contact-${row.key}`,
                          })
                        }
                        className="w-full text-left bg-transparent text-[13.5px] text-[#8E8E93] hover:text-[#007AFF] transition-colors cursor-pointer"
                      >
                        Tap to unlock on {row.req} plan
                      </button>
                    ) : (
                      <input
                        type="text"
                        value={row.value || ''}
                        onChange={(e) => row.setVal(e.target.value)}
                        placeholder={`Enter ${row.label.toLowerCase()}`}
                        className="w-full bg-transparent text-[14px] text-[#3C3C43] placeholder:text-[#8E8E93] outline-none border-b border-transparent focus:border-[#007AFF] transition-colors"
                      />
                    )}
                  </div>
                  <Toggle
                    on={!row.locked && contactVis[row.key]}
                    label={`${row.label} visible`}
                    onChange={() => {
                      if (row.locked && row.featureKey) {
                        planDrawer.openForFeature(row.featureKey, {
                          currentPlan: entitlements.planId,
                          source: `editor-contact-toggle-${row.key}`,
                        });
                        return;
                      }
                      setContactVis((v) => ({ ...v, [row.key]: !v[row.key] }));
                    }}
                  />
                </div>
              ))}
            </div>
            {canUseContactLocation && (
              <div className="mt-3 pt-3 border-t border-[#E5E5EA] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                      Street Address
                    </label>
                    <input
                      type="text"
                      value={formData.address || ''}
                      onChange={(e) => set('address', e.target.value)}
                      placeholder="123 Main Street"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={formData.city || ''}
                      onChange={(e) => set('city', e.target.value)}
                      placeholder="Mumbai"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      value={formData.state || ''}
                      onChange={(e) => set('state', e.target.value)}
                      placeholder="Maharashtra"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={formData.country || ''}
                      onChange={(e) => set('country', e.target.value)}
                      placeholder="India"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">
                    Google Maps Link
                  </label>
                  <input
                    type="url"
                    value={formData.google_maps_url || ''}
                    onChange={(e) => set('google_maps_url', e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </SectionCard>
          </div>

          {/* Social Media */}
          <div id="editor-step-social" className="scroll-mt-20">
          <SectionCard title="Social Media">
            {!canUseSocialLinks ? (
              <PlanLimitBanner
                compact
                title="Social media links require Pro"
                description="Upgrade to the Pro plan to display Instagram, Facebook, and YouTube links on your storefront."
                currentPlan={entitlements.planId}
                requiredPlan="pro"
              />
            ) : (
            <div className="grid grid-cols-3 gap-2">
              {([
                { key: 'instagram', icon: Instagram, color: 'purple' as IosIconColor, label: '@urbanbrew', value: formData.instagram, setVal: (v: string) => set('instagram', v) },
                { key: 'facebook', icon: Facebook, color: 'blue' as IosIconColor, label: 'Facebook', value: formData.facebook, setVal: (v: string) => set('facebook', v) },
                { key: 'youtube', icon: Youtube, color: 'red' as IosIconColor, label: 'YouTube', value: formData.youtube, setVal: (v: string) => set('youtube', v) },
              ] as const).map((s) => (
                <div key={s.key} className="rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] p-2.5 flex flex-col items-center gap-2">
                  <div className="flex w-full items-start justify-between">
                    <IosIcon icon={s.icon} color={s.color} size="row" />
                    <button type="button" aria-label={`${s.label} options`} className="text-[#8E8E93] hover:text-[#1C1C1E]">
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={s.value || ''}
                    onChange={(e) => s.setVal(e.target.value)}
                    placeholder="username"
                    className="w-full bg-transparent text-center text-[13px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none border-b border-transparent focus:border-[#007AFF]"
                  />
                  <Toggle on={socialVis[s.key]} label={`${s.label} visible`} onChange={() => setSocialVis((v) => ({ ...v, [s.key]: !v[s.key] }))} />
                </div>
              ))}
            </div>
            )}
          </SectionCard>
          </div>

          {/* Business Hours */}
          <SectionCard title="Business Hours">
            {!canUseContactLocation ? (
              <PlanLimitBanner
                compact
                title="Business hours & location require Starter"
                description="Upgrade to Starter or Pro to publish opening hours and location details on your page."
                currentPlan={entitlements.planId}
                requiredPlan="starter"
              />
            ) : (
            <>
            <div className="space-y-2">
              {(formData.business_hours || []).map((h, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={h.days}
                    onChange={(e) => {
                      const next = [...(formData.business_hours || [])];
                      next[i] = { ...next[i], days: e.target.value };
                      set('business_hours', next);
                    }}
                    className={`${inputCls} flex-1`}
                  />
                  <input
                    type="text"
                    value={h.hours}
                    onChange={(e) => {
                      const next = [...(formData.business_hours || [])];
                      next[i] = { ...next[i], hours: e.target.value };
                      set('business_hours', next);
                    }}
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="button"
                    aria-label="Remove hours row"
                    onClick={() => set('business_hours', (formData.business_hours || []).filter((_, j) => j !== i))}
                    className="p-1.5 text-[#8E8E93] hover:text-[#FF3B30] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {addHoursIdx ? (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Days (e.g. Mon - Fri)"
                  value={newBtnTitle}
                  onChange={(e) => setNewBtnTitle(e.target.value)}
                  className={`${inputCls} flex-1`}
                />
                <input
                  type="text"
                  placeholder="9:00 AM – 8:00 PM"
                  value={newBtnUrl}
                  onChange={(e) => setNewBtnUrl(e.target.value)}
                  className={`${inputCls} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBtnTitle.trim()) return;
                    set('business_hours', [...(formData.business_hours || []), { days: newBtnTitle.trim(), hours: newBtnUrl.trim() || 'Closed' }]);
                    setNewBtnTitle('');
                    setNewBtnUrl('');
                    setAddHoursIdx(false);
                  }}
                  className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 py-2.5 text-[14px] font-semibold text-white transition-colors"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddHoursIdx(true)}
                className="mt-2 w-full rounded-xl border border-dashed border-[#C7C7CC] bg-[#F2F2F7]/60 py-2.5 text-[13px] font-medium text-[#6B7280] hover:text-[#1C1C1E] hover:border-[#007AFF] transition-colors"
              >
                + Add Hours Row
              </button>
            )}
            </>
            )}
          </SectionCard>

          {/* Gallery */}
          <SectionCard title="Gallery">
            {!canUsePhotoGallery ? (
              <PlanLimitBanner
                compact
                title="Photo gallery requires Starter"
                description="Upgrade to Starter or Pro to showcase your shop and product gallery."
                currentPlan={entitlements.planId}
                requiredPlan="starter"
              />
            ) : (
            <>
            <div className="grid grid-cols-4 gap-2">
              {(formData.gallery || []).map((src, i) => (
                src?.trim() ? (
                  <div key={i} className="relative rounded-lg overflow-hidden border border-[#E5E5EA]">
                    <img src={src.trim()} alt={`Gallery photo ${i + 1}`} className="h-16 w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Remove gallery photo ${i + 1}`}
                      onClick={() => set('gallery', (formData.gallery || []).filter((_, j) => j !== i))}
                      className="absolute top-1 right-1 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90"
                      style={{ width: 18, height: 18 }}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ) : null
              ))}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="h-16 rounded-lg border border-dashed border-[#C7C7CC] bg-[#F2F2F7] flex flex-col items-center justify-center gap-0.5 text-[#6B7280] hover:text-[#007AFF] hover:border-[#007AFF] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="text-[11px] font-medium">Add Photos</span>
              </button>
            </div>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => set('gallery', [...(formData.gallery || []), url]))}
            />
            </>
            )}
          </SectionCard>

          {/* Our Services — feeds the live page's "Our Services" card & carousel */}
          <div id="editor-step-services" className="scroll-mt-20" />
          <SectionCard title="Our Services">
            {/* Service tags — checklist on the live page */}
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Service Tags</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {serviceTags.map((t, idx) => (
                <span key={`${t}-${idx}`} className="inline-flex items-center gap-1 rounded-full bg-[#007AFF]/10 border border-[#007AFF]/20 px-2.5 py-1 text-[13px] font-medium text-[#007AFF]">
                  {t}
                  <button type="button" aria-label={`Remove ${t}`} onClick={() => removeTag(t)} className="text-[#007AFF]/70 hover:text-[#FF3B30] transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {serviceTags.length === 0 && (
                <p className="text-[13px] text-[#6B7280]">No tags yet — pick from the suggestions below or add your own.</p>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                placeholder="Add a service tag"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag(newTag);
                    setNewTag('');
                  }
                }}
                className={`${inputCls} flex-1`}
              />
              <button
                type="button"
                onClick={() => { addTag(newTag); setNewTag(''); }}
                className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 py-2.5 text-[14px] font-semibold text-white transition-colors"
              >
                Add
              </button>
            </div>
            {tagSuggestions.length > 0 && (
              <div className="mt-3">
                <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Suggestions</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {tagSuggestions.slice(0, 8).map((s, idx) => (
                    <button
                      key={`${s}-${idx}`}
                      type="button"
                      onClick={() => addTag(s)}
                      className="rounded-full border border-dashed border-[#C7C7CC] bg-[#F2F2F7] px-2.5 py-1 text-[13px] font-medium text-[#3C3C43] hover:border-[#007AFF] hover:text-[#007AFF] transition-colors"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Priced services — carousel on garage/service layouts */}
            <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Priced Services</p>
            <div className="mt-1.5 space-y-2">
              {services.map((p) => (
                <div key={p.id} className="flex items-center gap-3 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] p-2">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-[#E5E5EA] shrink-0">
                    {p.image_url?.trim() ? (
                      <img src={p.image_url.trim()} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8E8E93]"><Wrench className="w-4 h-4" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{p.name}</p>
                    {p.description && <p className="text-[12px] text-[#6B7280] truncate">{p.description}</p>}
                    <p className="text-[13px] text-[#007AFF] font-semibold">{p.currency === '₹' ? '₹' : ''}{p.price}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => removeProduct(p.id)}
                    className="p-1.5 text-[#8E8E93] hover:text-[#FF3B30] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {services.length === 0 && (
                <p className="text-[13px] text-[#6B7280] py-1">No services yet — add the services your business offers (shown on your live page).</p>
              )}
            </div>
            {showAddService ? (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Service name (e.g. Oil Change)"
                    value={newSvcName}
                    onChange={(e) => setNewSvcName(e.target.value)}
                    className={`${inputCls} flex-1`}
                  />
                  <input
                    type="text"
                    placeholder="₹ Price"
                    value={newSvcPrice}
                    onChange={(e) => setNewSvcPrice(e.target.value)}
                    className={`${inputCls} w-24`}
                  />
                </div>
                <input
                  type="text"
                  placeholder="Short description (optional)"
                  value={newSvcDesc}
                  onChange={(e) => setNewSvcDesc(e.target.value)}
                  className={`${inputCls} w-full`}
                />
                <div className="flex items-center gap-2">
                  <label className="flex-1 rounded-xl border border-dashed border-[#C7C7CC] bg-[#F2F2F7] px-3 py-2.5 text-[13px] text-[#6B7280] cursor-pointer hover:border-[#007AFF] transition-colors truncate">
                    {newSvcImage?.trim() ? 'Image added — tap to change' : 'Upload service photo (optional)'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadServiceImage(f); }} />
                  </label>
                  {newSvcImage?.trim() ? (
                    <img src={newSvcImage.trim()} alt="Service preview" className="w-10 h-10 rounded-lg object-cover border border-[#E5E5EA]" />
                  ) : null}
                  <button type="button" onClick={addService} className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 py-2.5 text-[14px] font-semibold text-white transition-colors">
                    Add
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddService(true)}
                className="mt-2 w-full rounded-xl border border-dashed border-[#007AFF]/40 bg-[#007AFF]/5 py-2.5 text-[14px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/10 transition-colors"
              >
                + Add Service
              </button>
            )}
          </SectionCard>

          {/* Live Queue & Bookable Salon Services */}
          {(templateMode || templateLayout === 'salon' || formData.queue_enabled || (formData.services?.length || 0) > 0) && (
            <SectionCard title="Live Queue & Booking Services">
              <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[#E5E5EA]">
                <div>
                  <p className="text-[14px] font-semibold text-[#1C1C1E]">Enable Live Queue Booking</p>
                  <p className="text-[12px] text-[#6B7280]">
                    Let customers pick a service, upload their photo, and see their live turn number.
                  </p>
                </div>
                <Toggle
                  on={Boolean(formData.queue_enabled)}
                  label="Toggle Live Queue"
                  onChange={() => set('queue_enabled', !formData.queue_enabled)}
                />
              </div>

              <div className="space-y-2">
                {(formData.services || []).map((svc, idx) => (
                  <div
                    key={`${svc.name}-${idx}`}
                    className="grid grid-cols-[minmax(0,1fr)_76px_68px_32px] items-center gap-2 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] p-2"
                  >
                    <input
                      type="text"
                      value={svc.name}
                      onChange={(e) => {
                        const next = [...(formData.services || [])];
                        next[idx] = { ...next[idx], name: e.target.value };
                        set('services', next);
                      }}
                      placeholder="Service name"
                      className="rounded-lg bg-white border border-[#E5E5EA] px-2.5 py-1.5 text-[13px] font-medium text-[#1C1C1E] outline-none focus:border-[#007AFF]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={svc.price}
                      onChange={(e) => {
                        const next = [...(formData.services || [])];
                        next[idx] = { ...next[idx], price: Number(e.target.value) || 0 };
                        set('services', next);
                      }}
                      placeholder="₹"
                      aria-label="Service price"
                      className="rounded-lg bg-white border border-[#E5E5EA] px-2 py-1.5 text-[13px] text-[#1C1C1E] tabular-nums outline-none focus:border-[#007AFF]"
                    />
                    <input
                      type="number"
                      min={5}
                      value={svc.minutes}
                      onChange={(e) => {
                        const next = [...(formData.services || [])];
                        next[idx] = { ...next[idx], minutes: Number(e.target.value) || 15 };
                        set('services', next);
                      }}
                      placeholder="Min"
                      aria-label="Duration minutes"
                      className="rounded-lg bg-white border border-[#E5E5EA] px-2 py-1.5 text-[13px] text-[#1C1C1E] tabular-nums outline-none focus:border-[#007AFF]"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${svc.name}`}
                      onClick={() =>
                        set(
                          'services',
                          (formData.services || []).filter((_, j) => j !== idx),
                        )
                      }
                      className="p-1.5 text-[#8E8E93] hover:text-[#FF3B30] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_76px_68px_auto] items-center gap-2">
                <input
                  type="text"
                  placeholder="e.g. Haircut & Styling"
                  value={newQueueSvcName}
                  onChange={(e) => setNewQueueSvcName(e.target.value)}
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  placeholder="₹299"
                  value={newQueueSvcPrice}
                  onChange={(e) => setNewQueueSvcPrice(e.target.value)}
                  className={inputCls}
                />
                <input
                  type="number"
                  min={5}
                  placeholder="30m"
                  value={newQueueSvcMins}
                  onChange={(e) => setNewQueueSvcMins(e.target.value)}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newQueueSvcName.trim()) return;
                    set('services', [
                      ...(formData.services || []),
                      {
                        name: newQueueSvcName.trim(),
                        price: Number(newQueueSvcPrice) || 0,
                        minutes: Number(newQueueSvcMins) || 30,
                      },
                    ]);
                    set('queue_enabled', true);
                    setNewQueueSvcName('');
                    setNewQueueSvcPrice('');
                    setNewQueueSvcMins('30');
                  }}
                  className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3 py-2.5 text-[13px] font-semibold text-white transition-colors shrink-0"
                >
                  Add
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-[#8E8E93]">
                Columns: Service Name · Price (₹) · Duration (minutes). Changes update your booking menu immediately.
              </p>
            </SectionCard>
          )}

          {/* Products & Services */}
          <div id="editor-step-products" className="scroll-mt-20" />
          <SectionCard title="Products / Menu Items">
            {/* Products List */}
            <div className="space-y-4">
              {(products.length > 0
                ? products
                : [
                    {
                      id: 'draft_initial',
                      profile_id: formData?.id || '',
                      name: '',
                      description: '',
                      price: 0,
                      offer_price: undefined,
                      currency: '₹',
                      image_url: '',
                      category: '',
                      available: true,
                      featured: false,
                      sort_order: 1,
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                    },
                  ]
              ).map((p) => {
                const hasOffer = typeof p.offer_price === 'number' && p.offer_price > 0;
                const isAvailable = p.available !== false;

                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]/70 p-4 sm:p-5 text-[#1C1C1E] space-y-3.5 transition-colors"
                  >
                    {/* Row 1: Drag handle + Photo upload + Name + Price */}
                    <div className="flex items-start gap-2.5 sm:gap-3">
                      {/* Drag handle */}
                      <div
                        className="pt-2 text-[#8E8E93] hover:text-[#1C1C1E] cursor-grab active:cursor-grabbing shrink-0"
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>

                      {/* Photo Box */}
                      <label className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-2xl border-2 border-dashed border-[#C7C7CC] hover:border-[#007AFF] bg-white flex items-center justify-center shrink-0 cursor-pointer overflow-hidden group transition-colors">
                        {p.image_url?.trim() ? (
                          <>
                            <img
                              src={p.image_url.trim()}
                              alt={p.name || 'Product'}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[11px] font-semibold">
                              <Camera className="w-5 h-5" />
                            </span>
                          </>
                        ) : (
                          <Camera className="w-6 h-6 text-[#8E8E93] group-hover:text-[#007AFF] transition-colors" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              uploadProductPhoto(p.id, e.target.files[0]);
                            }
                          }}
                        />
                      </label>

                      {/* Product Name & Price Column */}
                      <div className="flex-1 min-w-0 flex items-center gap-3">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Product name"
                            value={p.name}
                            onChange={(e) => handleProductChange(p.id, { name: e.target.value })}
                            className="w-full h-11 sm:h-12 rounded-xl border border-[#E5E5EA] bg-white px-3.5 text-[14px] font-medium text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                          />
                        </div>

                        <div className="w-24 sm:w-28 shrink-0">
                          <label className="block text-[12px] font-medium text-[#6B7280] mb-1">
                            Price (₹)
                          </label>
                          <input
                            type="text"
                            placeholder="₹0"
                            value={p.price || ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9.]/g, '');
                              handleProductChange(p.id, { price: val ? Number(val) : 0 });
                            }}
                            className="w-full h-9 rounded-xl border border-[#E5E5EA] bg-white px-3 text-[14px] font-semibold text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Offer Price + Toggle + Delete */}
                    <div className="flex items-center justify-between gap-3 pl-6 sm:pl-7">
                      <div>
                        <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] mb-1">
                          Offer Price (₹)
                          {!canUseDiscounts && (
                            <button
                              type="button"
                              onClick={() =>
                                planDrawer.openForFeature('discounts_offers', {
                                  currentPlan: entitlements.planId,
                                  source: 'editor-offer-price',
                                })
                              }
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#FF9500] hover:underline cursor-pointer"
                            >
                              <Lock className="w-3 h-3" /> Pro
                            </button>
                          )}
                        </label>
                        <div className="flex items-center gap-2.5">
                          {canUseDiscounts ? (
                            <input
                              type="text"
                              placeholder="-"
                              value={p.offer_price ?? ''}
                              onChange={(e) => {
                                const val = e.target.value.replace(/[^0-9.]/g, '');
                                handleProductChange(p.id, {
                                  offer_price: val ? Number(val) : undefined,
                                });
                              }}
                              className="w-28 h-9 rounded-xl border border-[#E5E5EA] bg-white px-3 text-[14px] font-medium text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                planDrawer.openForFeature('discounts_offers', {
                                  currentPlan: entitlements.planId,
                                  source: 'editor-offer-price',
                                })
                              }
                              className="w-28 h-9 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:border-[#FF9500]/60 px-3 text-[13px] font-medium text-[#8E8E93] flex items-center justify-between transition-colors cursor-pointer"
                            >
                              <span>Pro plan</span>
                              <Lock className="w-3 h-3 text-[#FF9500]" />
                            </button>
                          )}

                          {/* Offer Price Toggle */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={canUseDiscounts && hasOffer}
                            aria-label="Toggle offer price discount"
                            onClick={() => {
                              if (!canUseDiscounts) {
                                planDrawer.openForFeature('discounts_offers', {
                                  currentPlan: entitlements.planId,
                                  source: 'editor-offer-toggle',
                                });
                                return;
                              }
                              if (hasOffer) {
                                handleProductChange(p.id, { offer_price: undefined });
                              } else {
                                handleProductChange(p.id, {
                                  offer_price: p.price ? Math.round(p.price * 0.9) : 0,
                                });
                              }
                            }}
                            className={`relative w-10 rounded-full transition-colors shrink-0 cursor-pointer ${
                              !canUseDiscounts
                                ? 'bg-[#D1D1D6] opacity-65'
                                : hasOffer
                                ? 'bg-[#007AFF]'
                                : 'bg-[#D1D1D6]'
                            }`}
                            style={{ height: 22 }}
                          >
                            <span
                              className={`absolute top-0.5 rounded-full bg-white shadow transition-[left] ${
                                canUseDiscounts && hasOffer ? 'left-[20px]' : 'left-0.5'
                              }`}
                              style={{ width: 18, height: 18 }}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => {
                          if (p.id !== 'draft_initial') {
                            removeProduct(p.id);
                          }
                        }}
                        className="p-2 text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 rounded-lg transition-colors"
                        title="Delete product"
                        aria-label={`Delete ${p.name || 'product'}`}
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Row 3: Category / Unit input */}
                    <div className="pl-6 sm:pl-7">
                      <input
                        type="text"
                        placeholder="Category (e.g. Starters, Desserts)"
                        value={p.category || ''}
                        onChange={(e) => handleProductChange(p.id, { category: e.target.value })}
                        className="w-48 sm:w-56 h-9 rounded-xl border border-[#E5E5EA] bg-white px-3 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                      />
                    </div>

                    {/* Row 4: Short description + Available Switch */}
                    <div className="flex items-center gap-3 pl-6 sm:pl-7">
                      <input
                        type="text"
                        placeholder="Short description"
                        value={p.description || ''}
                        onChange={(e) => handleProductChange(p.id, { description: e.target.value })}
                        className="flex-1 h-9 rounded-xl border border-[#E5E5EA] bg-white px-3 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                      />

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[13px] font-medium text-[#3C3C43]">Available</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isAvailable}
                          aria-label="Toggle availability"
                          onClick={() => handleProductChange(p.id, { available: !isAvailable })}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                            isAvailable ? 'bg-[#34C759]' : 'bg-[#D1D1D6]'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-[left] ${
                              isAvailable ? 'left-[22px]' : 'left-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Direct child button: Add New Product */}
            {atProductLimit ? (
              <div className="mt-4">
                <PlanLimitBanner
                  compact
                  title={`Product limit reached (${products.length}/${productLimit})`}
                  description={`Your ${entitlements.planName} plan includes up to ${productLimit} products/services. Upgrade to Starter or Pro for unlimited items.`}
                  currentPlan={entitlements.planId}
                  requiredPlan="starter"
                  usageText={`${products.length} / ${productLimit}`}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddNewProduct}
                className="mt-4 w-full rounded-2xl border-2 border-dashed border-[#007AFF]/35 bg-[#007AFF]/5 hover:bg-[#007AFF]/10 py-5 px-4 flex flex-col items-center justify-center text-center transition-colors group cursor-pointer"
              >
                <div className="flex items-center justify-center gap-2 text-[#007AFF] font-semibold text-[15px]">
                  <PlusCircle className="w-5 h-5 text-[#007AFF]" />
                  <span>Add New Product {productLimit !== null ? `(${products.length}/${productLimit})` : ''}</span>
                </div>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Upload image, add details and make your menu look amazing.
                </p>
              </button>
            )}

            {/* 3 Tip cards below */}
            <div className="mt-4 space-y-2.5">
              <div className="rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]/70 p-3.5 flex items-center gap-3.5">
                <IosIcon icon={Camera} color="blue" size="feature" />
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    High quality photos
                  </h4>
                  <p className="text-[13px] text-[#6B7280] mt-0.5">
                    Use clear, attractive images
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]/70 p-3.5 flex items-center gap-3.5">
                <IosIcon icon={Star} color="orange" size="feature" />
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    Highlight best items
                  </h4>
                  <p className="text-[13px] text-[#6B7280] mt-0.5">
                    Mark popular items
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]/70 p-3.5 flex items-center gap-3.5">
                <IosIcon icon={Package} color="purple" size="feature" />
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Offer discounts</h4>
                  <p className="text-[13px] text-[#6B7280] mt-0.5">
                    Show special prices
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Custom Buttons */}
          <SectionCard title="Custom Buttons">
            <div className="divide-y divide-[#E5E5EA]">
              {(formData.custom_links || []).map((l) => (
                <div key={l.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <IosIcon icon={Globe} color="teal" size="row" />
                  <p className="flex-1 text-[14px] font-medium text-[#1C1C1E] truncate">{l.title}</p>
                  <Toggle
                    on={l.enabled !== false}
                    label={`${l.title} visible`}
                    onChange={() =>
                      set(
                        'custom_links',
                        (formData.custom_links || []).map((x) => (x.id === l.id ? { ...x, enabled: x.enabled === false } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${l.title}`}
                    onClick={() => set('custom_links', (formData.custom_links || []).filter((x) => x.id !== l.id))}
                    className="p-1 text-[#8E8E93] hover:text-[#FF3B30] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {showAddButton ? (
              <div className="mt-2 space-y-2">
                <input type="text" placeholder="Button title (e.g. Book a Table)" value={newBtnTitle} onChange={(e) => setNewBtnTitle(e.target.value)} className={inputCls} />
                <div className="flex items-center gap-2">
                  <input type="text" placeholder="https://…" value={newBtnUrl} onChange={(e) => setNewBtnUrl(e.target.value)} className={`${inputCls} flex-1`} />
                  <button type="button" onClick={addCustomButton} className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 py-2.5 text-[14px] font-semibold text-white transition-colors">
                    Add
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddButton(true)}
                className="mt-2 w-full rounded-xl border border-dashed border-[#007AFF]/40 bg-[#007AFF]/5 py-2.5 text-[14px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/10 transition-colors"
              >
                + Add Button
              </button>
            )}
          </SectionCard>

          {/* Reviews */}
          <div id="editor-step-reviews" className="scroll-mt-20" />
          <SectionCard title="Reviews">
            {!canUseReviews ? (
              <PlanLimitBanner
                compact
                title="Customer reviews require Pro"
                description="Upgrade to the Pro plan to showcase verified customer reviews on your page."
                currentPlan={entitlements.planId}
                requiredPlan="pro"
              />
            ) : (
            <div className="relative rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] p-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#007AFF]/12 border border-[#007AFF]/20 flex items-center justify-center text-[13px] font-semibold text-[#007AFF] shrink-0">
                  {review.author_name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{review.author_name}</p>
                    <span className="text-[12px] text-[#6B7280] shrink-0">{review.date}</span>
                  </div>
                  <div className="flex mt-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-[#FF9500] fill-[#FF9500]' : 'text-[#D1D1D6] fill-[#D1D1D6]'}`} />
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-2.5 text-[14px] leading-[1.45] text-[#3C3C43] text-pretty">“{review.text}”</p>
              <button
                type="button"
                aria-label="Previous review"
                onClick={() => setReviewIdx((i) => (i - 1 + reviews.length) % reviews.length)}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border border-[#E5E5EA] text-[#3C3C43] flex items-center justify-center hover:bg-[#F2F2F7] shadow-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next review"
                onClick={() => setReviewIdx((i) => (i + 1) % reviews.length)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border border-[#E5E5EA] text-[#3C3C43] flex items-center justify-center hover:bg-[#F2F2F7] shadow-xs"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <div className="mt-3 flex justify-center gap-1.5">
                {reviews.map((_, i) => (
                  <span key={i} className={`w-1.5 h-1.5 rounded-full ${i === reviewIdx % reviews.length ? 'bg-[#007AFF]' : 'bg-[#C7C7CC]'}`} />
                ))}
              </div>
            </div>
            )}
          </SectionCard>

          {/* SEO & Settings */}
          {!templateMode && (
          <SectionCard title="SEO &amp; Settings">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[14px] font-medium text-[#1C1C1E] shrink-0">Custom URL</p>
              <button type="button" onClick={copyUrl} className="flex flex-1 items-center justify-end gap-1.5 text-[14px] font-semibold text-[#007AFF] hover:underline transition-colors min-w-0">
                <span className="truncate">{liveUrl}</span>
                {copied ? <Check className="w-3.5 h-3.5 text-[#34C759] shrink-0" /> : <Copy className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" />}
              </button>
            </div>
            <div className="mt-3 pt-3 border-t border-[#E5E5EA] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-[#1C1C1E]">Search Engine Visibility</p>
                <p className="text-[12px] text-[#6B7280]">{seoVisible ? 'Visible to search engines' : 'Hidden from search engines'}</p>
              </div>
              <Toggle on={seoVisible} label="Search engine visibility" onChange={() => setSeoVisible((v) => !v)} />
            </div>
          </SectionCard>
          )}

          {/* About Us */}
          <SectionCard title="About Us">
            <div className="relative">
              <textarea
                rows={3}
                maxLength={300}
                value={formData.bio || ''}
                onChange={(e) => set('bio', e.target.value)}
                placeholder="Tell customers about your business…"
                className={`${inputCls} resize-none pb-5`}
              />
              <span className="absolute right-3 bottom-2 text-[11px] text-[#8E8E93]">{(formData.bio || '').length}/300</span>
            </div>
          </SectionCard>

          {/* Save + Publish + View Live */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] h-11 text-[15px] font-semibold text-white transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-white" /> {saving ? 'Saving…' : templateMode ? 'Save to Template Library' : 'Save Changes'}
            </button>
            {websiteMode && (
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl h-11 text-[15px] font-semibold text-white transition-colors disabled:opacity-50 ${
                  websiteStatus === 'live' ? 'bg-[#8E8E93] hover:bg-[#7A7A80]' : 'bg-[#34C759] hover:bg-[#2DB24D]'
                }`}
              >
                <Globe className="w-4 h-4 text-white" /> {publishing ? 'Publishing…' : websiteStatus === 'live' ? 'Unpublish Website' : 'Publish Changes'}
              </button>
            )}
            <a
              href={templateMode ? `/templates/preview/${templateId}` : websiteMode ? `/${websiteSlug}` : `/${formData.username}`}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] h-11 text-[15px] font-semibold text-[#1C1C1E] transition-colors"
            >
              {templateMode ? 'Preview Template' : 'View Live Page'} <ExternalLink className="w-4 h-4 text-[#007AFF]" />
            </a>
          </div>
        </div>
      )}

      {/* ══════════ DESIGN TAB ══════════ */}
      {activeTab === 'design' && (
        <div className="mt-4 space-y-4">
          {!templateMode && !activePermissions.allow_design_edit ? (
            <SectionCard title="Design Locked by Template Admin">
              <div className="flex items-start gap-3 py-2">
                <IosIcon icon={Lock} color="orange" size="row" />
                <div>
                  <p className="text-[14px] font-semibold text-[#1C1C1E]">
                    Colors, fonts &amp; layout are managed by the template
                  </p>
                  <p className="text-[13px] text-[#6B7280] mt-1">
                    The template administrator locked design customization for this template so brand styling stays consistent.
                  </p>
                </div>
              </div>
            </SectionCard>
          ) : !canUseAdvancedCustomization ? (
            <PlanFeatureLock
              title="Unlock Advanced Design Customization"
              description="Custom light/dark appearance, theme palettes, brand accent colors, button shapes, and typography are included on the Pro plan."
              requiredPlan="pro"
              currentPlan={entitlements.planId}
              highlights={['Light & Dark Mode', 'Custom Theme Palettes', 'Brand Accent Colors', 'Fonts & Button Styles']}
            />
          ) : (
          <>
          <SectionCard title="Appearance Mode">
            <div className="grid grid-cols-2 gap-2.5">
              {([
                { id: 'light', name: 'Light', icon: Sun, color: 'orange' as IosIconColor },
                { id: 'dark', name: 'Dark', icon: Moon, color: 'indigo' as IosIconColor },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => set('theme_mode', m.id)}
                  className={`rounded-xl border p-3 flex items-center gap-2.5 transition-colors ${
                    (formData.theme_mode || 'light') === m.id ? 'border-[#007AFF] bg-[#007AFF]/8' : 'border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/60'
                  }`}
                >
                  <IosIcon icon={m.icon} color={m.color} size="row" />
                  <span className="text-[14px] font-semibold text-[#1C1C1E]">{m.name}</span>
                  {(formData.theme_mode || 'light') === m.id && <Check className="w-4 h-4 text-[#007AFF] ml-auto" />}
                </button>
              ))}
            </div>
            <p className="text-[13px] text-[#6B7280] mt-2.5">Visitors also get a light/dark toggle on your live page.</p>
          </SectionCard>

          <SectionCard title="Theme">
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'neutral', name: 'Neutral White', bg: '#FAFAFA' },
                { id: 'cream', name: 'Warm Cream', bg: '#FDFBF7' },
                { id: 'charcoal', name: 'Charcoal', bg: '#18181B' },
                { id: 'dark', name: 'Midnight', bg: '#0A0A0C' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => set('theme', t.id)}
                  className={`rounded-xl border p-3 flex items-center gap-2.5 transition-colors ${
                    formData.theme === t.id ? 'border-[#007AFF] bg-[#007AFF]/8' : 'border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/60'
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg border border-black/15 shrink-0" style={{ background: t.bg }} />
                  <span className="text-[14px] font-semibold text-[#1C1C1E]">{t.name}</span>
                  {formData.theme === t.id && <Check className="w-4 h-4 text-[#007AFF] ml-auto" />}
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Brand Accent Color">
            <div className="flex flex-wrap items-center gap-2.5">
              {['#2563EB', '#059669', '#EA580C', '#DC2626', '#7C3AED', '#C8A165', '#E11D48', '#18181B'].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Accent ${c}`}
                  onClick={() => set('accent_color', c)}
                  className={`w-9 h-9 rounded-full border-2 transition-transform ${formData.accent_color === c ? 'border-[#1C1C1E] ring-2 ring-[#007AFF]/40 scale-110' : 'border-black/10'}`}
                  style={{ background: c }}
                />
              ))}
              <label className="inline-flex items-center gap-2 h-9 px-2.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] cursor-pointer">
                <input
                  type="color"
                  aria-label="Custom accent color"
                  value={formData.accent_color || '#007AFF'}
                  onChange={(e) => set('accent_color', e.target.value)}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="text-[12px] font-mono font-semibold text-[#1C1C1E] uppercase">
                  {formData.accent_color || '#007AFF'}
                </span>
              </label>
            </div>
          </SectionCard>

          <SectionCard title="All Text, Background & Button Colors">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-[12px] text-[#6B7280]">
                Customize heading, paragraph, subtitle, background, card, and button colors.
              </p>
              {Object.values(formData.text_colors || {}).some(Boolean) && (
                <button
                  type="button"
                  onClick={() => set('text_colors', {})}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[11px] font-semibold text-[#3C3C43] shrink-0"
                >
                  <RotateCcw className="w-3 h-3" /> Reset All
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {([
                { key: 'heading', label: 'Heading Text Color', defaultHex: '#18181B' },
                { key: 'body', label: 'Body Text Color', defaultHex: '#3F3F46' },
                { key: 'muted', label: 'Subtitle / Muted Text', defaultHex: '#71717A' },
                { key: 'bg', label: 'Page Background', defaultHex: '#FAFAFA' },
                { key: 'surface', label: 'Card Surface Color', defaultHex: '#FFFFFF' },
                { key: 'button_bg', label: 'Button Background', defaultHex: formData.accent_color || '#007AFF' },
                { key: 'button_text', label: 'Button Text Color', defaultHex: '#FFFFFF' },
              ] as const).map((item) => {
                const current = formData.text_colors?.[item.key] || '';
                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-[#E5E5EA] bg-[#F9FAFB] p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="color"
                        aria-label={item.label}
                        value={current || item.defaultHex}
                        onChange={(e) => setTextColor(item.key, e.target.value)}
                        className="w-8 h-8 rounded-lg border border-black/15 cursor-pointer bg-white p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[#1C1C1E] truncate">{item.label}</p>
                        <input
                          type="text"
                          value={current}
                          placeholder="Default"
                          onChange={(e) => setTextColor(item.key, e.target.value)}
                          className="w-24 bg-transparent text-[11px] font-mono text-[#6B7280] outline-none focus:text-[#007AFF]"
                        />
                      </div>
                    </div>
                    {current && (
                      <button
                        type="button"
                        onClick={() => setTextColor(item.key, '')}
                        title={`Reset ${item.label}`}
                        className="p-1.5 rounded-lg text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#E5E5EA]/70 shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Button Style">
            <div className="grid grid-cols-3 gap-2">
              {(['pill', 'rounded', 'sharp'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set('button_style', s)}
                  className={`py-2.5 text-[14px] font-semibold capitalize transition-colors ${
                    formData.button_style === s ? 'bg-[#007AFF] text-white' : 'bg-[#F2F2F7] border border-[#E5E5EA] text-[#3C3C43] hover:text-[#1C1C1E]'
                  } ${s === 'pill' ? 'rounded-full' : s === 'sharp' ? 'rounded-sm' : 'rounded-xl'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Font">
            <div className="grid grid-cols-2 gap-2">
              {(['inter', 'serif', 'mono', 'playfair'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => set('font_family', f)}
                  className={`py-2.5 rounded-xl text-[14px] font-semibold capitalize transition-colors ${
                    formData.font_family === f ? 'bg-[#007AFF] text-white' : 'bg-[#F2F2F7] border border-[#E5E5EA] text-[#3C3C43] hover:text-[#1C1C1E]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </SectionCard>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] h-11 text-[15px] font-semibold text-white transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-white" /> {saving ? 'Saving…' : 'Save Changes'}
          </button>
          </>
          )}
        </div>
      )}

      {/* ══════════ SETTINGS TAB ══════════ */}
      {activeTab === 'settings' && (
        <div className="mt-4 space-y-4">
          {!templateMode && (
            <SectionCard title="Page Address">
              {!canUseCustomDomain && (
                <div className="mb-3">
                  <PlanLimitBanner
                    compact
                    title="Custom page address requires Starter"
                    description="Upgrade to Starter or Pro to edit your page handle."
                    currentPlan={entitlements.planId}
                    requiredPlan="starter"
                  />
                </div>
              )}
              <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">
                {websiteMode ? 'URL Slug (your website URL)' : 'Username (your page URL)'}
              </label>
              <div
                className={`flex items-center rounded-xl border overflow-hidden transition-colors ${
                  !canUseCustomDomain
                    ? 'border-[#E5E5EA] bg-[#F2F2F7] opacity-70'
                    : handleStatus === 'taken'
                    ? 'border-[#FF3B30] bg-white focus-within:ring-2 focus-within:ring-[#FF3B30]/20'
                    : handleStatus === 'free'
                    ? 'border-[#34C759]/60 bg-white focus-within:ring-2 focus-within:ring-[#007AFF]/20'
                    : 'border-[#E5E5EA] bg-white focus-within:ring-2 focus-within:ring-[#007AFF]/20 focus-within:border-[#007AFF]'
                }`}
              >
                <span className="px-3 h-11 inline-flex items-center bg-[#F2F2F7] text-[#6B7280] text-[13px] font-mono border-r border-[#E5E5EA] shrink-0">
                  {getAppHost()}/
                </span>
                <input
                  type="text"
                  value={websiteMode ? websiteSlug : formData.username}
                  disabled={!canUseCustomDomain}
                  onChange={(e) => {
                    if (!canUseCustomDomain) return;
                    if (websiteMode) {
                      const cleaned = e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, '')
                        .replace(/--+/g, '-')
                        .slice(0, 30);
                      setWebsiteSlug(cleaned);
                    } else {
                      const cleaned = e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9_-]/g, '')
                        .replace(/--+/g, '-')
                        .slice(0, 30);
                      set('username', cleaned);
                    }
                  }}
                  onBlur={() => {
                    if (websiteMode && websiteSlug.trim()) {
                      setWebsiteSlug(slugify(websiteSlug));
                    }
                  }}
                  className="flex-1 min-w-0 px-3 h-11 font-mono text-[14px] text-[#1C1C1E] bg-transparent outline-none disabled:cursor-not-allowed"
                />
              </div>

              {canUseCustomDomain && (
                <div className="mt-2 space-y-2">
                  <div className="min-h-[18px] text-[12px]">
                    {handleStatus === 'checking' && (
                      <span className="text-[#8E8E93] inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Checking availability...
                      </span>
                    )}
                    {handleStatus === 'free' && (
                      <span className="text-[#34C759] font-semibold inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        Available
                      </span>
                    )}
                    {handleStatus === 'taken' && (
                      <span className="text-[#FF3B30] font-semibold inline-flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Already taken — choose another address
                      </span>
                    )}
                    {handleStatus === 'short' && (
                      <span className="text-[#FF9500] font-semibold inline-flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Minimum 4 characters required
                      </span>
                    )}
                  </div>

                  {handleStatus === 'taken' && handleSuggestions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] text-[#6B7280]">Available:</span>
                      {handleSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => (websiteMode ? setWebsiteSlug(s) : set('username', s))}
                          className="px-2.5 py-1 rounded-lg border border-[#E5E5EA] bg-[#F8F9FB] hover:bg-[#F2F2F7] font-mono text-[12px] font-medium text-[#1C1C1E] transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className="mt-1.5 text-[13px] text-[#6B7280]">
                Your page:{' '}
                <span className="font-mono text-[#1C1C1E]">
                  {websiteMode
                    ? displaySlugUrl(websiteSlug || '…')
                    : displaySlugUrl(formData.username || '…')}
                </span>
              </p>
            </SectionCard>
          )}

          <SectionCard title="WhatsApp Booking Message">
            {!canUseBookingAndWhatsapp ? (
              <PlanLimitBanner
                compact
                title="WhatsApp booking CTAs require Pro"
                description="Upgrade to the Pro plan to customize automated WhatsApp booking messages."
                currentPlan={entitlements.planId}
                requiredPlan="pro"
              />
            ) : (
            <>
              <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">Pre-filled message</label>
              <textarea
                rows={2}
                value={formData.whatsapp_message || ''}
                onChange={(e) => set('whatsapp_message', e.target.value)}
                placeholder="Hi! I saw your Linkos page and would like to inquire."
                className={`${inputCls} resize-none`}
              />
            </>
            )}
          </SectionCard>

          <SectionCard title="Queue / Booking">
            {!canUseBookingAndWhatsapp ? (
              <PlanLimitBanner
                compact
                title="Online booking & live queue require Pro"
                description="Upgrade to the Pro plan to let customers join your live queue or book appointments online."
                currentPlan={entitlements.planId}
                requiredPlan="pro"
              />
            ) : (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-[#1C1C1E]">Customer Queue</p>
                <p className="text-[13px] text-[#6B7280]">Let customers join a live queue from your page</p>
              </div>
              <Toggle on={formData.queue_enabled !== false} label="Queue enabled" onChange={() => set('queue_enabled', formData.queue_enabled === false)} />
            </div>
            )}
          </SectionCard>

          <SectionCard title="Linkos Branding">
            {!canRemoveBranding ? (
              <PlanLimitBanner
                compact
                title="Hide Linkos branding requires Starter"
                description="Upgrade to Starter or Pro to hide the “Powered by Linkos” badge on your website."
                currentPlan={entitlements.planId}
                requiredPlan="starter"
              />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-semibold text-[#1C1C1E] inline-flex items-center gap-1.5 flex-wrap">
                    {formData.show_branding !== false ? (
                      <>
                        <span>Showing</span>
                        <LinkosBrand />
                        <span>branding</span>
                      </>
                    ) : (
                      <>
                        <LinkosBrand />
                        <span>branding hidden</span>
                      </>
                    )}
                  </p>
                  <p className="text-[13px] text-[#6B7280] mt-0.5">
                    Show or hide the “Powered by <LinkosBrand className="text-[12px]" />” footer badge on your live website.
                  </p>
                </div>
                <Toggle
                  on={formData.show_branding !== false}
                  label="Show Linkos branding"
                  onChange={() => set('show_branding', formData.show_branding === false)}
                />
              </div>
            )}
          </SectionCard>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || handleBlocked}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] h-11 text-[15px] font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4 text-white" /> {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      )}
        </div>

        {/* ── Sticky Side-by-Side Live Preview on Desktop (Owner & Admin) ── */}
        <aside className={`hidden xl:block sticky ${templateMode ? 'top-[138px]' : 'top-6'}`}>
          {renderLiveDevicePreview()}
        </aside>
      </div>

      {/* ── Sticky Bottom Action Bar ── */}
      <div
        className={`fixed inset-x-0 z-30 px-3 sm:px-6 pointer-events-none ${
          templateMode ? 'bottom-4' : 'bottom-20 lg:bottom-4'
        }`}
      >
        <div className="mx-auto max-w-4xl pointer-events-auto rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-xl px-3.5 py-2.5 shadow-[0_12px_32px_rgba(15,23,42,0.12)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isDirty ? 'bg-[#FF9500]' : 'bg-[#34C759]'
              }`}
            />
            <span className="text-[12px] sm:text-[13px] font-semibold text-[#1C1C1E] truncate">
              {isDirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDirty && (
              <button
                type="button"
                onClick={handleResetUnsaved}
                disabled={saving}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[12px] sm:text-[13px] font-semibold text-[#1C1C1E] transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'preview' ? 'content' : 'preview')}
              className="xl:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[12px] sm:text-[13px] font-semibold text-[#1C1C1E] transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#007AFF]" />
              {activeTab === 'preview' ? 'Back to Edit' : 'Live Preview'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || handleBlocked}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[12px] sm:text-[13px] font-semibold text-white shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" />
              {saving
                ? 'Saving…'
                : templateMode
                  ? tplSyncOptions.autoSync
                    ? 'Save & Sync Template'
                    : 'Save Template'
                  : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
