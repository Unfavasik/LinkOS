import React from 'react';
import { X, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { Product, Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { usePlanEntitlements } from '../../lib/planLimits';

interface ProductDetailModalProps {
  product: Product | null;
  profile: Profile;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  profile,
  onClose,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  if (!product) return null;
  const canWhatsApp = Boolean(entitlements.canUseBookingAndWhatsappCta && profile.whatsapp);

  const handleWhatsAppEnquiry = () => {
    StorageService.recordAnalyticsEvent(profile.id, 'product_click', {
      product_id: product.id,
      product_name: product.name,
      action: 'modal_enquiry',
    });

    if (!profile.whatsapp) return;
    const cleanNumber = profile.whatsapp.replace(/[^0-9]/g, '');
    const message = `Hello ${profile.business_name}! I am interested in ordering/inquiring about *${product.name}* (Price: ${product.currency}${product.price.toLocaleString()}). Please let me know availability and fitting schedule.`;
    const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCall = () => {
    StorageService.recordAnalyticsEvent(profile.id, 'call_click', {
      source: 'product_modal',
      product_id: product.id,
    });
    if (profile.phone) {
      window.location.href = `tel:${profile.phone.replace(/[^0-9+]/g, '')}`;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl border border-[#E5E5EA] max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Close */}
        <div className="relative">
          {product.image_url?.trim() ? (
            <div className="aspect-16/10 w-full bg-[#F2F2F7] relative overflow-hidden">
              <img
                src={product.image_url.trim()}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20" />
            </div>
          ) : (
            <div className="h-24 bg-[#F2F2F7] flex items-center justify-center text-[#8E8E93] text-[13px]">
              No product image
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70 backdrop-blur-xs transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {product.featured && (
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1C1C1E]/90 backdrop-blur-xs text-white text-[12px] font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#FF9500]" />
              <span>Featured</span>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 text-left">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                {product.category || 'Product'}
              </span>
              <h2 className="text-[19px] font-bold tracking-[-0.015em] text-[#111827] mt-0.5 leading-snug">
                {product.name}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[20px] font-bold text-[#111827] tabular-nums">
                {product.currency}
                {product.price.toLocaleString()}
              </span>
              <div className={`text-[12px] font-medium mt-0.5 ${product.available ? 'text-[#248A3D]' : 'text-[#8E8E93]'}`}>
                {product.available ? 'Available' : 'Out of stock'}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#E5E5EA]">
            <h4 className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em] mb-1.5">
              Description &amp; Details
            </h4>
            <p className="text-[14px] text-[#3C3C43] leading-[1.45]">
              {product.description || 'Contact business owner for full specifications and custom fit options.'}
            </p>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[13px] text-[#3C3C43] flex items-center justify-between">
            <span>Sold by: <strong className="font-semibold text-[#1C1C1E]">{profile.business_name}</strong></span>
            <span className="text-[#6B7280]">{profile.city}</span>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="p-4 bg-[#F2F2F7] border-t border-[#E5E5EA] flex gap-2.5">
          {profile.phone && (
            <button
              type="button"
              onClick={handleCall}
              className={`${canWhatsApp ? '' : 'flex-1'} flex items-center justify-center gap-1.5 px-4 h-11 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F9F9FB] text-[#007AFF] text-[14px] font-semibold transition-colors`}
            >
              <Phone className="w-4 h-4" />
              <span>Call</span>
            </button>
          )}

          {canWhatsApp && (
            <button
              type="button"
              onClick={handleWhatsAppEnquiry}
              className="flex-1 flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] text-white text-[14px] font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>Enquire on WhatsApp</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
