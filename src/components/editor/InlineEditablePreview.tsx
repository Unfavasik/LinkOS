import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ExternalLink,
  Eye,
  Lock,
  Monitor,
  Moon,
  MousePointerClick,
  Pencil,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import type { Product, Profile, ProfileCustomTexts } from '../../types';
import type { TemplateEditPermissions } from '../../lib/templateService';
import { TemplateSite } from '../profile/TemplateSite';
import { IosIcon } from '../common/IosIcon';
import { DEMO_REVIEWS } from '../../data/demoData';

export type InlineEditTarget =
  | { kind: 'profile'; field: 'business_name' | 'bio' | 'description' | 'category' | 'city' | 'address' | 'phone' | 'whatsapp' | 'email'; label: string; multiline?: boolean; permission: keyof TemplateEditPermissions }
  | { kind: 'custom_text'; field: keyof ProfileCustomTexts; label: string; multiline?: boolean; permission: keyof TemplateEditPermissions }
  | { kind: 'product'; productId: string; subField: 'name' | 'description'; label: string; multiline?: boolean };

interface InlineEditablePreviewProps {
  profile: Profile;
  products: Product[];
  previewVars: React.CSSProperties;
  isAdminMode: boolean;
  permissions: TemplateEditPermissions;
  fullPreviewHref?: string;
  onUpdateProfile: (patch: Partial<Profile>) => void;
  onUpdateCustomText: (key: keyof ProfileCustomTexts, value: string) => void;
  onUpdateProduct: (productId: string, patch: Partial<Product>) => void;
}

const CUSTOM_TEXT_LABELS: Array<{ key: keyof ProfileCustomTexts; label: string; permission: keyof TemplateEditPermissions }> = [
  { key: 'tagline', label: 'Hero Tagline', permission: 'allow_text_edit' },
  { key: 'cta_label', label: 'Primary CTA Button', permission: 'allow_cta_edit' },
  { key: 'services_heading', label: 'Services / Menu Heading', permission: 'allow_text_edit' },
  { key: 'gallery_heading', label: 'Gallery Heading', permission: 'allow_text_edit' },
  { key: 'hours_heading', label: 'Hours Heading', permission: 'allow_text_edit' },
  { key: 'booking_heading', label: 'Booking / Queue Heading', permission: 'allow_cta_edit' },
  { key: 'contact_heading', label: 'Contact Heading', permission: 'allow_contact_edit' },
];

function norm(s: string | undefined | null): string {
  return (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function matchInlineTarget(
  rawText: string,
  tagName: string,
  profile: Profile,
  products: Product[],
): InlineEditTarget {
  const clean = norm(rawText);

  if (clean && clean === norm(profile.business_name)) {
    return { kind: 'profile', field: 'business_name', label: 'Business Name', permission: 'allow_text_edit' };
  }
  if (clean && profile.custom_texts?.tagline && clean === norm(profile.custom_texts.tagline)) {
    return { kind: 'custom_text', field: 'tagline', label: 'Hero Tagline', permission: 'allow_text_edit' };
  }
  if (clean && profile.bio && clean === norm(profile.bio)) {
    return { kind: 'profile', field: 'bio', label: 'Tagline / Bio', multiline: true, permission: 'allow_text_edit' };
  }
  if (clean && profile.description && (clean === norm(profile.description) || norm(profile.description).includes(clean) && clean.length > 20)) {
    return { kind: 'profile', field: 'description', label: 'Description', multiline: true, permission: 'allow_text_edit' };
  }
  if (clean && profile.category && clean === norm(profile.category)) {
    return { kind: 'profile', field: 'category', label: 'Category', permission: 'allow_text_edit' };
  }
  if (clean && profile.phone && clean === norm(profile.phone)) {
    return { kind: 'profile', field: 'phone', label: 'Phone Number', permission: 'allow_contact_edit' };
  }
  if (clean && profile.email && clean === norm(profile.email)) {
    return { kind: 'profile', field: 'email', label: 'Email', permission: 'allow_contact_edit' };
  }
  if (clean && profile.address && clean === norm(profile.address)) {
    return { kind: 'profile', field: 'address', label: 'Address', permission: 'allow_contact_edit' };
  }
  if (clean && profile.city && clean === norm(profile.city)) {
    return { kind: 'profile', field: 'city', label: 'City', permission: 'allow_contact_edit' };
  }

  for (const ct of CUSTOM_TEXT_LABELS) {
    const val = profile.custom_texts?.[ct.key];
    if (clean && val && clean === norm(val)) {
      return { kind: 'custom_text', field: ct.key, label: ct.label, permission: ct.permission };
    }
  }

  for (const p of products) {
    if (clean && clean === norm(p.name)) {
      return { kind: 'product', productId: p.id, subField: 'name', label: `Item Name (${p.name})` };
    }
    if (clean && p.description && clean === norm(p.description)) {
      return { kind: 'product', productId: p.id, subField: 'description', label: `Item Description (${p.name})`, multiline: true };
    }
  }

  // Fallback by semantic HTML element tapped
  if (tagName === 'H1') {
    return { kind: 'profile', field: 'business_name', label: 'Business Name', permission: 'allow_text_edit' };
  }
  if (tagName === 'H2' || tagName === 'H3') {
    return { kind: 'custom_text', field: 'services_heading', label: 'Section Heading', permission: 'allow_text_edit' };
  }
  if (tagName === 'BUTTON' || tagName === 'A') {
    return { kind: 'custom_text', field: 'cta_label', label: 'Button / CTA Label', permission: 'allow_cta_edit' };
  }
  return { kind: 'profile', field: 'description', label: 'Business Description', multiline: true, permission: 'allow_text_edit' };
}

export const InlineEditablePreview: React.FC<InlineEditablePreviewProps> = ({
  profile,
  products,
  previewVars,
  isAdminMode,
  permissions,
  fullPreviewHref,
  onUpdateProfile,
  onUpdateCustomText,
  onUpdateProduct,
}) => {
  const [tapToEdit, setTapToEdit] = useState(true);
  const [viewport, setViewport] = useState<'mobile' | 'wide'>('mobile');
  const [activeTarget, setActiveTarget] = useState<InlineEditTarget | null>(null);

  const activeValue = useMemo(() => {
    if (!activeTarget) return '';
    if (activeTarget.kind === 'profile') {
      return String(profile[activeTarget.field] || '');
    }
    if (activeTarget.kind === 'custom_text') {
      return String(profile.custom_texts?.[activeTarget.field] || '');
    }
    const prod = products.find((p) => p.id === activeTarget.productId);
    return prod ? String(prod[activeTarget.subField] || '') : '';
  }, [activeTarget, profile, products]);

  const isTargetLocked = useMemo(() => {
    if (isAdminMode || !activeTarget) return false;
    if (activeTarget.kind === 'product') return !permissions.allow_products_edit;
    return !permissions[activeTarget.permission];
  }, [isAdminMode, activeTarget, permissions]);

  const handleTargetChange = (nextVal: string) => {
    if (!activeTarget || isTargetLocked) return;
    if (activeTarget.kind === 'profile') {
      onUpdateProfile({ [activeTarget.field]: nextVal });
      return;
    }
    if (activeTarget.kind === 'custom_text') {
      onUpdateCustomText(activeTarget.field, nextVal);
      return;
    }
    onUpdateProduct(activeTarget.productId, { [activeTarget.subField]: nextVal });
  };

  const handlePreviewClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tapToEdit) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Prevent links/buttons inside preview from navigating away while editing text
    const anchor = target.closest('a, button');
    if (anchor) {
      e.preventDefault();
    }
    e.stopPropagation();

    const textEl = target.closest('h1, h2, h3, h4, p, span, blockquote, a, button, li') as HTMLElement | null;
    const rawText = (textEl?.innerText || target.innerText || '').trim();
    const tagName = (textEl?.tagName || target.tagName || '').toUpperCase();
    const matched = matchInlineTarget(rawText, tagName, profile, products);
    setActiveTarget(matched);
  };

  const quickFields: InlineEditTarget[] = [
    { kind: 'profile', field: 'business_name', label: 'Brand', permission: 'allow_text_edit' },
    { kind: 'profile', field: 'bio', label: 'Bio', multiline: true, permission: 'allow_text_edit' },
    { kind: 'custom_text', field: 'tagline', label: 'Tagline', permission: 'allow_text_edit' },
    { kind: 'custom_text', field: 'cta_label', label: 'CTA Button', permission: 'allow_cta_edit' },
    { kind: 'custom_text', field: 'services_heading', label: 'Heading', permission: 'allow_text_edit' },
    { kind: 'profile', field: 'phone', label: 'Phone', permission: 'allow_contact_edit' },
  ];

  const activeProduct = useMemo(() => {
    if (activeTarget?.kind !== 'product') return null;
    return products.find((p) => p.id === activeTarget.productId) || null;
  }, [activeTarget, products]);

  useEffect(() => {
    if (!activeTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTarget]);

  return (
    <div className="rounded-3xl border border-[#E5E5EA] bg-white p-3.5 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
      {/* Preview Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2.5 border-b border-[#E5E5EA]">
        <div className="flex items-center gap-2 min-w-0">
          <IosIcon icon={Smartphone} color="blue" size="compact" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#1C1C1E] truncate">
              {isAdminMode ? 'Live Template Preview' : 'Live Website Preview'}
            </p>
            <p className="text-[11px] text-[#6B7280] truncate">
              {tapToEdit ? 'Tap any element or pick a chip below' : 'Interactive browse mode'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setTapToEdit((v) => !v)}
            aria-pressed={tapToEdit}
            title={tapToEdit ? 'Switch to Browse mode' : 'Switch to Tap-to-Edit mode'}
            className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
              tapToEdit
                ? 'bg-[#007AFF] text-white border-[#007AFF]'
                : 'bg-[#F2F2F7] text-[#1C1C1E] border-[#E5E5EA] hover:bg-[#E5E5EA]'
            }`}
          >
            {tapToEdit ? <Pencil className="w-3 h-3" /> : <MousePointerClick className="w-3 h-3" />}
            <span>{tapToEdit ? 'Tap Edit' : 'Browse'}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewport((v) => (v === 'mobile' ? 'wide' : 'mobile'))}
            title={viewport === 'mobile' ? 'Expand preview width' : 'Phone frame view'}
            className="hidden sm:flex w-8 h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] items-center justify-center text-[#1C1C1E] transition-colors cursor-pointer"
          >
            {viewport === 'mobile' ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
          </button>

          {(isAdminMode || permissions.allow_design_edit) && (
            <button
              type="button"
              onClick={() =>
                onUpdateProfile({ theme_mode: profile.theme_mode === 'dark' ? 'light' : 'dark' })
              }
              title="Toggle Light / Dark Mode"
              className="w-8 h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] flex items-center justify-center text-[#1C1C1E] transition-colors cursor-pointer"
            >
              {profile.theme_mode === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[#FF9500]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#5856D6]" />
              )}
            </button>
          )}

          {fullPreviewHref && (
            <a
              href={fullPreviewHref}
              target="_blank"
              rel="noopener noreferrer"
              title="Open full preview in new tab"
              className="w-8 h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] flex items-center justify-center text-[#007AFF] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Always-Ready Quick-Jump Chips (Lovable-style fast inspector switcher) */}
      {tapToEdit && (
        <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {quickFields.map((qf) => {
            const selected =
              activeTarget &&
              qf.kind === activeTarget.kind &&
              ((qf.kind === 'profile' && activeTarget.kind === 'profile' && qf.field === activeTarget.field) ||
                (qf.kind === 'custom_text' && activeTarget.kind === 'custom_text' && qf.field === activeTarget.field));
            return (
              <button
                key={qf.label}
                type="button"
                onClick={() => setActiveTarget(qf)}
                className={`shrink-0 h-7 px-2.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-[#F2F2F7] text-[#3C3C43] border border-[#E5E5EA] hover:bg-[#E5E5EA]'
                }`}
              >
                {qf.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Relative Viewport + Floating Contextual Inspector (no layout jump) */}
      <div className="relative">
        <div
          className={`mx-auto w-full transition-[max-width,border-radius] duration-200 ${
            viewport === 'mobile'
              ? 'max-w-[360px] rounded-[2.25rem] border-[6px] border-[#1C1C1E] bg-[#1C1C1E] shadow-xl overflow-hidden'
              : 'max-w-full rounded-2xl border border-[#E5E5EA] bg-white shadow-sm overflow-hidden'
          }`}
        >
          {viewport === 'mobile' && (
            <div className="h-5 bg-[#1C1C1E] flex items-center justify-center">
              <span className="w-16 h-2.5 rounded-full bg-black/80" />
            </div>
          )}
          <div
            onClickCapture={handlePreviewClickCapture}
            className={`lk-smooth-scroll overflow-y-auto overflow-x-hidden ${
              viewport === 'mobile' ? 'h-[600px] rounded-b-[1.75rem]' : 'h-[640px]'
            } ${
              tapToEdit
                ? '[&_h1]:cursor-pointer [&_h2]:cursor-pointer [&_h3]:cursor-pointer [&_p]:cursor-pointer [&_a]:cursor-pointer [&_button]:cursor-pointer [&_h1:hover]:outline [&_h1:hover]:outline-2 [&_h1:hover]:outline-offset-2 [&_h1:hover]:outline-[#007AFF] [&_h2:hover]:outline [&_h2:hover]:outline-[1.5px] [&_h2:hover]:outline-offset-2 [&_h2:hover]:outline-[#007AFF]/80 [&_h3:hover]:outline [&_h3:hover]:outline-[1.5px] [&_h3:hover]:outline-offset-2 [&_h3:hover]:outline-[#007AFF]/70 [&_p:hover]:outline [&_p:hover]:outline-1 [&_p:hover]:outline-offset-2 [&_p:hover]:outline-[#007AFF]/60 [&_a:hover]:outline [&_a:hover]:outline-1 [&_a:hover]:outline-[#007AFF]/60'
                : ''
            }`}
            style={{ ...previewVars, background: 'var(--lk-bg)', color: 'var(--lk-text)' }}
          >
            <TemplateSite
              profile={profile}
              products={products}
              links={[]}
              reviews={DEMO_REVIEWS}
              onSelectProduct={(prod) => {
                if (tapToEdit) {
                  setActiveTarget({
                    kind: 'product',
                    productId: prod.id,
                    subField: 'name',
                    label: `Item (${prod.name})`,
                  });
                }
              }}
              onShare={() => {}}
            />
          </div>
        </div>

        {/* Floating Contextual Inspector */}
        <AnimatePresence>
          {activeTarget && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 rounded-2xl border border-[#007AFF]/35 bg-white/95 backdrop-blur-xl p-3.5 space-y-2.5 shadow-[0_12px_32px_rgba(15,23,42,0.14)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#007AFF]/10 text-[#007AFF] text-[11px] font-semibold">
                    {activeTarget.kind === 'product'
                      ? 'Catalog'
                      : activeTarget.kind === 'custom_text'
                        ? 'Label'
                        : 'Text'}
                  </span>
                  <span className="text-[12.5px] font-semibold text-[#1C1C1E] truncate">
                    {activeTarget.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTarget(null)}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#34C759] hover:bg-[#2db14e] text-white text-[11.5px] font-semibold cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTarget(null)}
                    aria-label="Close inline editor"
                    className="w-7 h-7 rounded-lg bg-[#F2F2F7] border border-[#E5E5EA] flex items-center justify-center text-[#6B7280] hover:text-[#1C1C1E] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isTargetLocked ? (
                <div className="flex items-center gap-2 rounded-xl bg-[#FF9500]/10 border border-[#FF9500]/30 px-3 py-2 text-[12px] font-medium text-[#9A5B00]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Locked by template admin.</span>
                </div>
              ) : (
                <>
                  {activeTarget.multiline ? (
                    <textarea
                      rows={2}
                      autoFocus
                      value={activeValue}
                      onChange={(e) => handleTargetChange(e.target.value)}
                      placeholder={`Enter ${activeTarget.label.toLowerCase()}...`}
                      className="w-full rounded-xl border border-[#E5E5EA] focus:border-[#007AFF] bg-[#F9F9FB] focus:bg-white px-3 py-2 text-[13.5px] text-[#1C1C1E] outline-none focus:ring-2 focus:ring-[#007AFF]/20 resize-none transition-colors"
                    />
                  ) : (
                    <input
                      type="text"
                      autoFocus
                      value={activeValue}
                      onChange={(e) => handleTargetChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setActiveTarget(null);
                      }}
                      placeholder={`Enter ${activeTarget.label.toLowerCase()}...`}
                      className="w-full h-9 rounded-xl border border-[#E5E5EA] focus:border-[#007AFF] bg-[#F9F9FB] focus:bg-white px-3 text-[13.5px] text-[#1C1C1E] outline-none focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                    />
                  )}

                  {/* Extra Price & Availability Controls when editing a Catalog / Menu Item */}
                  {activeProduct && (
                    <div className="flex items-center gap-2 pt-1 border-t border-[#E5E5EA]">
                      <div className="flex items-center gap-1.5 flex-1">
                        <span className="text-[11.5px] font-semibold text-[#6B7280] shrink-0">
                          Price:
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={activeProduct.price}
                          onChange={(e) =>
                            onUpdateProduct(activeProduct.id, {
                              price: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-24 h-8 rounded-lg border border-[#E5E5EA] bg-[#F9F9FB] px-2 text-[12.5px] font-semibold tabular-nums outline-none focus:border-[#007AFF]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProduct(activeProduct.id, {
                            available: activeProduct.available === false,
                          })
                        }
                        className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold border cursor-pointer transition-colors ${
                          activeProduct.available !== false
                            ? 'bg-[#34C759]/12 border-[#34C759]/30 text-[#15803D]'
                            : 'bg-[#F2F2F7] border-[#E5E5EA] text-[#6B7280]'
                        }`}
                      >
                        {activeProduct.available !== false ? 'In Stock' : 'Hidden'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!tapToEdit && (
        <p className="mt-2.5 text-center text-[11.5px] text-[#6B7280] inline-flex items-center justify-center gap-1 w-full">
          <Eye className="w-3.5 h-3.5" /> Browse mode active — tap <strong>Tap Edit</strong> above to edit text directly.
        </p>
      )}
    </div>
  );
};
