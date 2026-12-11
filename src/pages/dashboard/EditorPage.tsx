import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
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
  MoreHorizontal,
  MessageCircle,
  Phone,
  Mail,
  Link2,
  MapPin,
  Instagram,
  Facebook,
  Youtube,
  Globe,
  Calendar,
  Star,
  Save,
  FileText,
  ChevronLeft,
  ChevronRight,
  Search,
  Sun,
  Moon,
  Trash2,
  Wrench,
  LayoutGrid,
  PlusCircle,
  GripVertical,
  Package,
  Coffee,
  Lock,
} from 'lucide-react';
import { LinkOsLogo } from '../../components/common/LinkOsLogo';
import { StorageService } from '../../lib/storage';
import { getTemplateById } from '../../data/templates';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { updateTemplate, type TemplateOverride, type TemplateServices } from '../../lib/templateService';
import { fetchWebsite, updateWebsite } from '../../lib/websites';
import { Profile, Product } from '../../types';
import { DEMO_REVIEWS } from '../../data/demoData';
import { useUploadProgress, UploadProgressBar } from '../../components/UploadProgressBar';
import { Skeleton } from '../../components/common/Skeleton';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { PlanLimitError, usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock, PlanLimitBanner } from '../../components/common/PlanUpgradeGate';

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

  const [formData, setFormData] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeTab, setActiveTab] = useState<'content' | 'design' | 'settings'>('content');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{
    show: boolean;
    type: 'success' | 'error';
    title: string;
    description?: string;
  } | null>(null);

  const triggerToast = (
    title: string,
    description?: string,
    type: 'success' | 'error' = 'success'
  ) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, type, title, description });
    setSavedToast(true);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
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
  const [tplMeta, setTplMeta] = useState({ category: '', popularity: 0, is_pro: false, is_active: true });
  const [tplMissing, setTplMissing] = useState(false);

  // Website-mode state: editing a user-owned website from the websites table
  const [websiteSlug, setWebsiteSlug] = useState('');
  const [websiteStatus, setWebsiteStatus] = useState<'draft' | 'live' | null>(null);
  const [publishing, setPublishing] = useState(false);

  // inline "add" forms
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [showAddService, setShowAddService] = useState(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcImage, setNewSvcImage] = useState('');
  const [newTag, setNewTag] = useState('');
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
    outletCtx?.profile?.plan || formData?.plan || StorageService.getActiveUser()?.plan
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
        // Products are shared with My Page — keyed by the owner's profile id,
        // so the website editor shows (and saves to) the same catalog.
        const ownerProfile = outletCtx?.profile ?? (await StorageService.getCurrentUserProfile());
        const catalogId = ownerProfile?.id ?? site.id;
        setFormData({ ...site.content, id: catalogId } as Profile);
        setWebsiteSlug(site.slug);
        setWebsiteStatus(site.status);
        StorageService.getProducts(catalogId).then(setProducts).catch(() => {});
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
        setFormData({
          id: `tpl_${base.id}`,
          user_id: 'admin',
          business_name: o?.name || base.name,
          username: base.id,
          category: (o?.category as string) || base.category,
          description: o?.description || base.description,
          logo_url: o?.preview_url || '',
          phone: '',
          whatsapp: '',
          email: '',
          website: '',
          address: '',
          city: '',
          state: '',
          country: '',
          bio: o?.description || base.description,
          theme: (o?.theme as Profile['theme']) || base.theme,
          accent_color: o?.accent_color || base.accent_color,
          button_style: (o?.button_style as Profile['button_style']) || base.button_style,
          font_family: (o?.font_family as Profile['font_family']) || base.font_family,
          template_id: base.id,
          cover_url: o?.cover_url || '',
          plan: 'free',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        setProducts(Array.isArray(svc?.items) ? svc!.items : []);
        setTplMeta({
          category: o?.category || base.category,
          popularity: o?.popularity ?? base.popularity,
          is_pro: o?.is_pro ?? base.is_pro,
          is_active: o?.is_active ?? true,
        });
      })();
      return () => {
        cancelled = true;
      };
    }
    if (outletCtx?.profile) {
      setFormData({ ...outletCtx.profile });
      StorageService.getProducts(outletCtx.profile.id).then(setProducts).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateMode, templateId, outletCtx?.profile?.id]);

  if (tplMissing) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Template not found</p>
        <button type="button" onClick={() => navigate('/admin/templates')} className="mt-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold text-white transition-colors">
          Back to Templates
        </button>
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

  const liveUrl = websiteMode && websiteSlug ? `linkos.app/${websiteSlug}` : `linkos.in/${formData.username}`;

  const handlePublish = async () => {
    if (!websiteId || !formData) return;
    setPublishing(true);
    // Publish always saves current edits first so live content matches the editor
    await updateWebsite(websiteId, {
      content: formData,
      name: formData.business_name?.trim() || undefined,
      status: websiteStatus === 'live' ? 'draft' : 'live',
    });
    setWebsiteStatus(websiteStatus === 'live' ? 'draft' : 'live');
    setPublishing(false);
    triggerToast(
      websiteStatus === 'live' ? 'Unpublished' : 'Website Published!',
      websiteStatus === 'live' ? 'Your website is now a draft.' : `Your website is live at linkos.app/${websiteSlug}`,
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (websiteMode && websiteId && formData) {
        // Save to the user's own website row — never the template library.
        const res = await updateWebsite(websiteId, {
          content: formData,
          name: formData.business_name?.trim() || undefined,
        });
        if (!res) {
          triggerToast('Save Failed', 'Could not save changes. Please try again.', 'error');
          return;
        }
        triggerToast('Saved Successfully!', 'Your changes are saved. Publish to make them live.');
        return;
      }
      if (templateMode && templateId) {
        // Save back to the template library — no user profile is touched.
        // Published pages keep their own copied values; new pages pick these up.
        const svc: TemplateServices = { tags: serviceTags, items: products };
        const res = await updateTemplate(templateId, {
          name: formData.business_name.trim() || null,
          description: formData.bio?.trim() || null,
          category: tplMeta.category || null,
          theme: formData.theme,
          accent_color: formData.accent_color,
          button_style: formData.button_style,
          font_family: formData.font_family,
          cover_url: formData.cover_url || null,
          services: svc,
          popularity: Number.isFinite(tplMeta.popularity) ? tplMeta.popularity : 0,
          is_pro: tplMeta.is_pro,
          is_active: tplMeta.is_active,
        });
        if (res.error) {
          console.error('[v0] Failed to save template:', res.error);
          triggerToast('Failed to Save', typeof res.error === 'string' ? res.error : 'Please check your connection and try again.', 'error');
          return;
        }
        triggerToast('Template Saved!', 'Successfully saved to template library.');
        return;
      }
      // Persist the layout defaults when the owner never touched the tags,
      // so the live page keeps showing the same list after a save
      const payload = formData.service_tags?.length ? formData : { ...formData, service_tags: defaultTags };
      const updated = await StorageService.saveProfile(payload);
      outletCtx?.setProfile(updated);
      triggerToast('Saved Successfully!', 'Your changes are now live and updated.');
    } catch (err: any) {
      console.error('[v0] Failed to save profile:', err);
      if (err instanceof PlanLimitError) {
        triggerToast('Plan Limit Reached', err.message, 'error');
      } else {
        triggerToast('Save Failed', 'Could not save changes. Please try again.', 'error');
      }
    } finally {
      setSaving(false);
    }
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
    }
  };

  const addProduct = async () => {
    if (!newProdName.trim() || !formData) return;
    if (atProductLimit) {
      triggerToast(
        'Product Limit Reached',
        `Your ${entitlements.planName} plan allows up to ${productLimit} products/services.`,
        'error'
      );
      return;
    }
    const p: Product = {
      id: `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profile_id: formData.id,
      name: newProdName.trim(),
      description: '',
      price: Number(newProdPrice.replace(/[^0-9.]/g, '')) || 0,
      currency: '₹',
      image_url: '',
      category: 'Menu',
      available: true,
      featured: false,
      sort_order: products.length + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    try {
      const saved = templateMode ? p : await StorageService.saveProduct(p);
      setProducts((prev) => [...prev, saved]);
      setNewProdName('');
      setNewProdPrice('');
      setShowAddProduct(false);
    } catch (err) {
      triggerToast(
        'Product Limit Reached',
        err instanceof PlanLimitError ? err.message : 'Could not add product.',
        'error'
      );
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const safeUpdates = !canUseDiscounts
      ? { ...updates, offer_price: undefined, discount_pct: undefined }
      : updates;
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...safeUpdates } : p))
    );
    if (!templateMode && formData) {
      const existing = products.find((p) => p.id === id);
      if (existing) {
        await StorageService.saveProduct({ ...existing, ...safeUpdates }).catch(() => {});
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
      const saved = templateMode ? newProd : await StorageService.saveProduct(newProd);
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
        const saved = templateMode ? newProd : await StorageService.saveProduct(newProd);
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
      const saved = templateMode ? p : await StorageService.saveProduct(p);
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
    if (!templateMode) await StorageService.deleteProduct(id).catch(() => {});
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

  return (
    <div className="mx-auto max-w-lg pb-10">
      <UploadProgressBar
        {...up}
        tone="light"
        className="fixed bottom-4 left-1/2 z-50 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-xl p-3 shadow-xl"
      />
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(templateMode ? '/admin/templates' : '/dashboard')}
            aria-label={templateMode ? 'Back to templates' : 'Back to dashboard'}
            className="p-2 rounded-full text-[#1C1C1E] hover:bg-black/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          {templateMode ? (
            <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              <IosIcon icon={LayoutGrid} color="purple" size="compact" />
              Template Editor
            </span>
          ) : (
            <LinkOsLogo size="sm" tone="dark" />
          )}
        </div>
        <div className="flex items-center gap-2">
          <a
            href={templateMode ? `/templates/preview/${templateId}` : `/${formData.username}`}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E5EA] bg-white px-3 py-1.5 text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          >
            <IosIcon icon={Eye} color="blue" size="compact" /> Preview
          </a>
          <button type="button" aria-label="More options" className="p-2 rounded-full text-[#6B7280] hover:bg-black/5 hover:text-[#1C1C1E] transition-colors">
            <MoreVertical className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
          </button>
        </div>
      </div>

      {/* ── Segmented Tabs ── */}
      <div className={`mt-3 grid gap-1 rounded-2xl bg-[#E5E5EA]/80 p-1 ${templateMode ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {((templateMode ? ['content', 'design'] : ['content', 'design', 'settings']) as ('content' | 'design' | 'settings')[]).map((t) => {
          const locked = t === 'design' && !canUseAdvancedCustomization;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`py-2 rounded-xl text-[14px] font-semibold capitalize transition-all inline-flex items-center justify-center gap-1.5 ${
                activeTab === t ? 'bg-white text-[#1C1C1E] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
              }`}
            >
              {t}
              {locked && <Lock className="w-3.5 h-3.5 text-[#8E8E93]" aria-label="Pro feature" />}
            </button>
          );
        })}
      </div>

      {savedToast && (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#34C759]/30 bg-[#34C759]/10 px-3.5 py-2.5 text-[14px] font-semibold text-[#15803D]">
          <IosIcon icon={Check} color="green" size="compact" /> {templateMode ? 'Template saved to library' : 'Changes saved & live'}
        </div>
      )}

      {/* ══════════ CONTENT TAB ══════════ */}
      {activeTab === 'content' && (
        <div className="mt-4 space-y-4">
          {/* Template Library info (admin template mode) */}
          {templateMode && (
            <section className="rounded-2xl bg-[#AF52DE]/10 border border-[#AF52DE]/25 p-4">
              <div className="flex items-center gap-2.5">
                <IosIcon icon={LayoutGrid} color="purple" size="row" />
                <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Editing Template Library</h3>
              </div>
              <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43]">
                Changes are saved to the <strong className="text-[#1C1C1E]">{templateId}</strong> template —
                they apply to every new page built from it. Businesses that already published keep their own copied design.
              </p>
            </section>
          )}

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

          {/* Template Settings — library-only metadata */}
          {templateMode && (
            <SectionCard title="Template Settings">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tpl-category" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Category</label>
                  <select
                    id="tpl-category"
                    value={tplMeta.category}
                    onChange={(e) => setTplMeta((m) => ({ ...m, category: e.target.value }))}
                    className={inputCls}
                  >
                    {['Business', 'Food & Cafe', 'Retail', 'Services', 'Beauty & Spa', 'Fitness', 'Creative', 'Real Estate', 'Education', 'Events', 'Health', 'Tech'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tpl-popularity" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1">Popularity</label>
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
              <div className="mt-3 space-y-2.5 pt-2 border-t border-[#E5E5EA]">
                <div className="flex items-center justify-between">
                  <p className="text-[14px] font-medium text-[#1C1C1E]">Pro template</p>
                  <Toggle on={tplMeta.is_pro} label="Pro template" onChange={() => setTplMeta((m) => ({ ...m, is_pro: !m.is_pro }))} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[14px] font-medium text-[#1C1C1E]">Active in gallery</p>
                    <p className="text-[12px] text-[#6B7280]">Inactive templates are hidden from users</p>
                  </div>
                  <Toggle on={tplMeta.is_active} label="Template active" onChange={() => setTplMeta((m) => ({ ...m, is_active: !m.is_active }))} />
                </div>
              </div>
            </SectionCard>
          )}

          {/* Cover Image */}
          <SectionCard title="Cover Image">
            {formData.cover_url?.trim() ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E5E5EA]">
                <img src={formData.cover_url.trim()} alt="Cover preview" className="h-36 w-full object-cover" />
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
                  className="absolute inset-0 m-auto w-fit h-fit inline-flex items-center gap-2 rounded-xl bg-black/65 backdrop-blur border border-white/20 px-4 py-2 text-[14px] font-semibold text-white hover:bg-black/80 transition-colors"
                >
                  <Camera className="w-4 h-4" /> Upload Cover Image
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
            <p className="mt-2 text-center text-[12px] text-[#6B7280]">Recommended size: 1200 x 630 (JPG, PNG, WebP)</p>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => set('cover_url', url))}
            />
          </SectionCard>

          {/* Basic Information */}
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
          </SectionCard>

          {/* Contact Information */}
          <SectionCard title="Contact Information">
            <div className="divide-y divide-[#E5E5EA]">
              {([
                { key: 'whatsapp', icon: MessageCircle, color: 'green' as IosIconColor, label: 'WhatsApp', value: formData.whatsapp, setVal: (v: string) => set('whatsapp', v), locked: !canUseBookingAndWhatsapp, req: 'Pro' },
                { key: 'call', icon: Phone, color: 'blue' as IosIconColor, label: 'Call', value: formData.phone, setVal: (v: string) => set('phone', v), locked: false, req: '' },
                { key: 'email', icon: Mail, color: 'teal' as IosIconColor, label: 'Email', value: formData.email, setVal: (v: string) => set('email', v), locked: false, req: '' },
                { key: 'website', icon: Link2, color: 'blue' as IosIconColor, label: 'Website', value: formData.website, setVal: (v: string) => set('website', v), locked: false, req: '' },
                { key: 'location', icon: MapPin, color: 'orange' as IosIconColor, label: 'Location', value: [formData.city, formData.state].filter(Boolean).join(', '), setVal: (v: string) => set('city', v), locked: !canUseContactLocation, req: 'Starter+' },
              ] as const).map((row) => (
                <div key={row.key} className={`flex items-center gap-3 py-2.5 first:pt-0 last:pb-0 ${row.locked ? 'opacity-60' : ''}`}>
                  <IosIcon icon={row.icon} color={row.color} size="row" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[14px] font-semibold text-[#1C1C1E]">{row.label}</p>
                      {row.locked && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#FF9500]">
                          <Lock className="w-3 h-3" /> {row.req}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={row.locked ? '' : (row.value || '')}
                      disabled={row.locked}
                      onChange={(e) => !row.locked && row.setVal(e.target.value)}
                      placeholder={row.locked ? `Available on ${row.req} plan` : `Enter ${row.label.toLowerCase()}`}
                      className="w-full bg-transparent text-[14px] text-[#3C3C43] placeholder:text-[#8E8E93] outline-none border-b border-transparent focus:border-[#007AFF] transition-colors disabled:cursor-not-allowed"
                    />
                  </div>
                  <Toggle
                    on={!row.locked && contactVis[row.key]}
                    label={`${row.label} visible`}
                    onChange={() => !row.locked && setContactVis((v) => ({ ...v, [row.key]: !v[row.key] }))}
                  />
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Social Media */}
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

          {/* Products & Services */}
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
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#FF9500]">
                              <Lock className="w-3 h-3" /> Pro
                            </span>
                          )}
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="text"
                            placeholder={canUseDiscounts ? '-' : 'Pro plan'}
                            disabled={!canUseDiscounts}
                            value={canUseDiscounts ? (p.offer_price ?? '') : ''}
                            onChange={(e) => {
                              if (!canUseDiscounts) return;
                              const val = e.target.value.replace(/[^0-9.]/g, '');
                              handleProductChange(p.id, {
                                offer_price: val ? Number(val) : undefined,
                              });
                            }}
                            className="w-28 h-9 rounded-xl border border-[#E5E5EA] bg-white px-3 text-[14px] font-medium text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors disabled:bg-[#F2F2F7] disabled:opacity-65 disabled:cursor-not-allowed"
                          />

                          {/* Offer Price Toggle */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={canUseDiscounts && hasOffer}
                            aria-label="Toggle offer price discount"
                            disabled={!canUseDiscounts}
                            onClick={() => {
                              if (!canUseDiscounts) return;
                              if (hasOffer) {
                                handleProductChange(p.id, { offer_price: undefined });
                              } else {
                                handleProductChange(p.id, {
                                  offer_price: p.price ? Math.round(p.price * 0.9) : 0,
                                });
                              }
                            }}
                            className={`relative w-10 rounded-full transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                              canUseDiscounts && hasOffer ? 'bg-[#007AFF]' : 'bg-[#D1D1D6]'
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
              href={templateMode ? `/templates/preview/${templateId}` : websiteMode ? `/site/${websiteSlug}` : `/${formData.username}`}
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
          {!canUseAdvancedCustomization ? (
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

          <SectionCard title="Accent Color">
            <div className="flex gap-2.5">
              {['#2563EB', '#059669', '#EA580C', '#DC2626', '#7C3AED', '#18181B'].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Accent ${c}`}
                  onClick={() => set('accent_color', c)}
                  className={`w-9 h-9 rounded-full border-2 transition-transform ${formData.accent_color === c ? 'border-[#1C1C1E] ring-2 ring-[#007AFF]/40 scale-110' : 'border-black/10'}`}
                  style={{ background: c }}
                />
              ))}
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
          <SectionCard title="Page Address">
            {!canUseCustomDomain && (
              <div className="mb-3">
                <PlanLimitBanner
                  compact
                  title="Custom linkos.app URL requires Starter"
                  description="Upgrade to Starter or Pro to edit your page handle."
                  currentPlan={entitlements.planId}
                  requiredPlan="starter"
                />
              </div>
            )}
            <label className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">Username (your page URL)</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
              <input
                type="text"
                value={formData.username}
                disabled={!canUseCustomDomain}
                onChange={(e) => canUseCustomDomain && set('username', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                className={`${inputCls} pl-10 disabled:opacity-65 disabled:cursor-not-allowed`}
              />
            </div>
            <p className="mt-1.5 text-[13px] text-[#6B7280]">Your page: linkos.in/{formData.username || '…'}</p>
          </SectionCard>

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

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] h-11 text-[15px] font-semibold text-white transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-white" /> {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      )}

      {/* ── Fixed Floating Toast Notification ── */}
      <AnimatePresence>
        {toast?.show && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 32, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-white/95 backdrop-blur-xl border shadow-xl min-w-[300px] max-w-[92vw] sm:max-w-md ${
              toast.type === 'error'
                ? 'border-[#FF3B30]/35 text-[#1C1C1E]'
                : 'border-[#E5E5EA] text-[#1C1C1E]'
            }`}
          >
            <IosIcon icon={toast.type === 'error' ? X : Check} color={toast.type === 'error' ? 'red' : 'green'} size="row" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-[#1C1C1E] tracking-[-0.01em]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-[13px] text-[#6B7280] mt-0.5 truncate">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1.5 text-[#8E8E93] hover:text-[#1C1C1E] rounded-lg transition-colors shrink-0 cursor-pointer"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
