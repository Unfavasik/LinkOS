import React, { useState, useEffect } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Edit2,
  Trash2,
  Upload,
  Package,
  X,
  Search,
  Lock,
} from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { useUploadProgress, UploadProgressBar } from '../../components/UploadProgressBar';
import { SkeletonListRows } from '../../components/common/Skeleton';
import { Profile, Product } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { PlanLimitError, usePlanEntitlements } from '../../lib/planLimits';
import { planDrawer } from '../../lib/planDrawerStore';
import { iosToast } from '../../lib/iosToastStore';
import { showUndoToast } from '../../lib/undoStore';
import { reportError } from '../../lib/reportError';
import { ConfirmDialog } from '../../components/ui/Modal';

export const ProductsPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const { entitlements } = usePlanEntitlements(profile);
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [uploadError, setUploadError] = useState('');
  const [saveError, setSaveError] = useState('');

  const atProductLimit =
    entitlements.productLimit !== null && products.length >= entitlements.productLimit;

  // Modal form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    offer_price: '',
    currency: '₹',
    image_url: '',
    category: '',
    available: true,
    featured: false,
  });

  const loadProducts = async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const prods = await StorageService.getProducts(profile.id);
      setProducts(prods);
    } catch (err) {
      const msg = reportError('ProductsPage.loadProducts', err);
      setError(msg || 'Could not load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, [profile?.id]);

  // Handle URL ?action=new to automatically open create modal
  useEffect(() => {
    if (searchParams.get('action') === 'new' && !loading) {
      if (!atProductLimit) {
        handleOpenCreate();
      } else {
        const msg = `Your ${entitlements.planName} plan allows up to ${entitlements.productLimit} products or services. Upgrade to Starter or Pro for unlimited catalog items.`;
        iosToast.error('Product Limit Reached', msg);
        planDrawer.open({
          title: 'Product limit reached',
          description: msg,
          currentPlan: entitlements.planId,
          requiredPlan: 'starter',
          highlights: ['Unlimited Products & Services', 'Discounts & Offer Pricing (Pro)', 'Instant Catalog Sync'],
          source: 'products-action-new-limit',
        });
      }
      setSearchParams({});
    }
  }, [searchParams, loading, atProductLimit]);

  const handleOpenCreate = () => {
    if (atProductLimit) return;
    setEditingProduct(null);
    setUploadError('');
    setSaveError('');
    setFormData({
      name: '',
      description: '',
      price: '',
      offer_price: '',
      currency: '₹',
      image_url:
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=600&auto=format&fit=crop&q=80',
      category: profile?.category || 'General',
      available: true,
      featured: false,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setUploadError('');
    setSaveError('');
    setFormData({
      name: p.name,
      description: p.description || '',
      price: p.price.toString(),
      offer_price:
        typeof p.offer_price === 'number' && p.offer_price > 0
          ? p.offer_price.toString()
          : p.discount_pct && p.price > 0
            ? String(Math.round(p.price * (1 - p.discount_pct / 100)))
            : '',
      currency: p.currency || '₹',
      image_url: p.image_url || '',
      category: p.category || '',
      available: p.available,
      featured: !!p.featured,
    });
    setIsModalOpen(true);
  };

  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  const handleDelete = (id: string) => {
    setDeleteProductId(id);
  };

  const confirmDeleteProduct = async () => {
    if (!deleteProductId) return;
    const deletedSnapshot = products.find((item) => item.id === deleteProductId) ?? null;
    setDeletingProduct(true);
    try {
      await StorageService.deleteProduct(deleteProductId);
      setDeleteProductId(null);
      loadProducts();
      if (deletedSnapshot) {
        showUndoToast({
          title: 'Item Deleted',
          description: `"${deletedSnapshot.name}" removed from your catalog.`,
          snapshot: deletedSnapshot,
          onRestore: async (item) => {
            await StorageService.saveProduct(item);
            loadProducts();
          },
        });
      } else {
        iosToast.deleted('Item Deleted', 'Product removed from your catalog.');
      }
    } catch (err) {
      iosToast.error(
        'Delete Failed',
        err instanceof Error ? err.message : 'Could not delete product. Please try again.',
      );
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleToggleAvailability = async (p: Product) => {
    const updated: Product = { ...p, available: !p.available };
    try {
      await StorageService.saveProduct(updated);
      if (updated.available) {
        iosToast.madePublic('Item Visible', `"${p.name}" is now available on your page.`);
      } else {
        iosToast.hidden('Item Hidden', `"${p.name}" is hidden from customers.`);
      }
      loadProducts();
    } catch (err) {
      iosToast.error(
        'Update Failed',
        err instanceof Error ? err.message : 'Could not update item visibility.',
      );
    }
  };

  const up = useUploadProgress();

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadError('');
      try {
        const url = await up.run('Processing image…', (report) =>
          StorageService.uploadImage(file, 'products', report)
        );
        setFormData((prev) => ({ ...prev, image_url: url }));
      } catch (err: any) {
        setUploadError(err.message || 'Image upload failed');
      }
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaveError('');

    const basePrice = parseFloat(formData.price) || 0;
    const rawOffer = parseFloat(formData.offer_price) || 0;
    const validOffer =
      entitlements.canUseDiscounts && rawOffer > 0 && rawOffer < basePrice
        ? rawOffer
        : undefined;

    const productPayload: Product = {
      id: editingProduct ? editingProduct.id : `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profile_id: profile.id,
      name: formData.name,
      description: formData.description,
      price: basePrice,
      offer_price: validOffer,
      discount_pct:
        validOffer && basePrice > 0
          ? Math.round((1 - validOffer / basePrice) * 100)
          : undefined,
      currency: formData.currency,
      image_url: formData.image_url,
      category: formData.category,
      available: formData.available,
      featured: formData.featured,
      sort_order: editingProduct ? editingProduct.sort_order : products.length + 1,
      created_at: editingProduct ? editingProduct.created_at : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      await StorageService.saveProduct(productPayload);
      setIsModalOpen(false);
      iosToast.saved(
        editingProduct ? 'Item Updated' : 'Item Saved',
        `"${productPayload.name}" saved to your catalog.`,
      );
      loadProducts();
    } catch (err) {
      const msg =
        err instanceof PlanLimitError
          ? err.message
          : 'Could not save this item. Please try again.';
      setSaveError(msg);
      iosToast.error('Save Failed', msg);
    }
  };

  const categories = Array.from(new Set(['all', ...products.map((p) => p.category).filter(Boolean)]));

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Package} color="blue" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Product &amp; Service Catalog
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45] tabular-nums">
                {entitlements.productLimit === null
                  ? `${products.length} item${products.length === 1 ? '' : 's'} · Unlimited on ${entitlements.planName} plan`
                  : `${products.length} of ${entitlements.productLimit} items used on ${entitlements.planName} plan`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (atProductLimit) {
                planDrawer.open({
                  title: 'Product limit reached',
                  description: `Your ${entitlements.planName} plan allows up to ${entitlements.productLimit} products or services. Upgrade to Starter or Pro for unlimited catalog items.`,
                  currentPlan: entitlements.planId,
                  requiredPlan: 'starter',
                  highlights: ['Unlimited Products & Services', 'Discounts & Offer Pricing (Pro)', 'Instant Catalog Sync'],
                  source: 'products-limit-button',
                });
                return;
              }
              handleOpenCreate();
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl text-white text-[14px] font-semibold transition-colors shrink-0 cursor-pointer ${
              atProductLimit
                ? 'bg-[#FF9500] hover:bg-[#e68600]'
                : 'bg-[#007AFF] hover:bg-[#0066D6]'
            }`}
          >
            {atProductLimit ? (
              <Lock className="w-4 h-4 text-white" />
            ) : (
              <Plus className="w-4 h-4 text-white" />
            )}
            <span>{atProductLimit ? 'Upgrade to Add More' : 'Add New Item'}</span>
          </button>
        </div>
      </ScrollReveal>

      {atProductLimit && (
        <PlanLimitBanner
          title="Product limit reached"
          usageText={`${products.length} / ${entitlements.productLimit} items`}
          description={`Your ${entitlements.planName} plan allows up to ${entitlements.productLimit} products or services. Upgrade to Starter for unlimited items.`}
          currentPlan={entitlements.planId}
          requiredPlan="starter"
        />
      )}

      {/* Filter & Search Bar */}
      <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items by name or description..."
            className="w-full pl-10 pr-4 h-10 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
          />
        </div>

        {categories.length > 2 && (
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {categories.map((c, idx) => (
              <button
                key={`${c}-${idx}`}
                type="button"
                onClick={() => setSelectedCategory(c)}
                className={`px-3.5 h-9 rounded-xl text-[13px] font-semibold capitalize whitespace-nowrap transition-colors ${
                  selectedCategory === c
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-white border border-[#E5E5EA] text-[#3C3C43] hover:bg-[#F2F2F7]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        </div>
      </ScrollReveal>

      {/* Products List */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        <div className="bg-white rounded-2xl border border-[#E5E5EA] overflow-hidden">
        {loading ? (
          <SkeletonListRows rows={5} withThumbnail />
        ) : error ? (
          <div role="alert" className="p-8 text-center">
            <p className="text-[15px] font-semibold text-[#111827]">Could not load products</p>
            <p className="mt-1 text-[13px] text-[#6B7280]">{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              Retry
            </button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="divide-y divide-[#E5E5EA]">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F2F2F7]/50 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {product.image_url?.trim() ? (
                    <img
                      src={product.image_url.trim()}
                      alt={product.name}
                      className="w-16 h-16 rounded-xl object-cover border border-[#E5E5EA] shrink-0 bg-[#F2F2F7]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] shrink-0 flex items-center justify-center">
                      <IosIcon icon={Package} color="blue" size="row" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">
                        {product.name}
                      </h3>
                      {product.featured && (
                        <span className="text-[12px] font-semibold text-[#FF9500]">
                          · Featured
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-[#6B7280] line-clamp-1 mt-0.5">
                      {product.description}
                    </p>
                    <div className="flex items-center gap-2.5 mt-1.5 text-[13px]">
                      {entitlements.canUseDiscounts &&
                      typeof product.offer_price === 'number' &&
                      product.offer_price > 0 &&
                      product.offer_price < product.price ? (
                        <span className="inline-flex items-baseline gap-1.5 font-semibold text-[#111827] tabular-nums">
                          <span>
                            {product.currency}
                            {product.offer_price.toLocaleString()}
                          </span>
                          <span className="text-[12px] text-[#8E8E93] line-through font-normal">
                            {product.currency}
                            {product.price.toLocaleString()}
                          </span>
                        </span>
                      ) : (
                        <span className="font-semibold text-[#111827] tabular-nums">
                          {product.currency}
                          {product.price.toLocaleString()}
                        </span>
                      )}
                      {product.category && (
                        <span className="text-[12px] text-[#6B7280]">
                          · {product.category}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status & Actions */}
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5E5EA]">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(product)}
                    className={`px-3 h-8 rounded-lg text-[13px] font-semibold border transition-colors ${
                      product.available
                        ? 'bg-[#34C759]/10 text-[#1F7A36] border-[#34C759]/30'
                        : 'bg-[#F2F2F7] text-[#6B7280] border-[#E5E5EA]'
                    }`}
                  >
                    {product.available ? 'Available' : 'Hidden'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(product)}
                      className="p-2 rounded-lg text-[#007AFF] hover:bg-[#007AFF]/10 transition-colors"
                      title="Edit Item"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product.id)}
                      className="p-2 rounded-lg text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors"
                      title="Delete Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4">
            <div className="flex justify-center mb-3">
              <IosIcon icon={Package} color="blue" size="feature" />
            </div>
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              No items found
            </h3>
            <p className="text-[14px] text-[#6B7280] mt-1 max-w-sm mx-auto leading-[1.45]">
              Add your best-selling products or services so customers can see pricing and inquire on WhatsApp.
            </p>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] text-white text-[14px] font-semibold hover:bg-[#0066D6] transition-colors"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Add Your First Item</span>
            </button>
          </div>
        )}
        </div>
      </ScrollReveal>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingProduct ? 'Edit Catalog Item' : 'Add Catalog Item'}
            className="bg-white max-w-lg w-full rounded-2xl p-6 shadow-xl border border-[#E5E5EA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E5EA] mb-4">
              <div className="flex items-center gap-2.5">
                <IosIcon icon={Package} color="blue" size="row" />
                <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  {editingProduct ? 'Edit Catalog Item' : 'Add Catalog Item'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-[#8E8E93] hover:text-[#1C1C1E] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label htmlFor="product-name-input" className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  Product / Service Name
                </label>
                <input
                  id="product-name-input"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Leatherette Car Seat Covers"
                  className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="product-price-input" className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                    Price (INR ₹)
                  </label>
                  <input
                    id="product-price-input"
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="4500"
                    className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="product-offer-price-input" className="flex items-center justify-between gap-1.5 text-[13px] font-medium text-[#3C3C43] mb-1">
                    <span>Offer Price (₹)</span>
                    {!entitlements.canUseDiscounts && (
                      <button
                        type="button"
                        onClick={() =>
                          planDrawer.openForFeature('discounts_offers', {
                            currentPlan: entitlements.planId,
                            source: 'products-offer-price',
                          })
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#FF9500] hover:text-[#D97706] cursor-pointer"
                      >
                        <Lock className="w-3 h-3" /> Pro
                      </button>
                    )}
                  </label>
                  {entitlements.canUseDiscounts ? (
                    <input
                      id="product-offer-price-input"
                      type="number"
                      value={formData.offer_price}
                      onChange={(e) => setFormData({ ...formData, offer_price: e.target.value })}
                      placeholder="Optional"
                      className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        planDrawer.openForFeature('discounts_offers', {
                          currentPlan: entitlements.planId,
                          source: 'products-offer-price-input',
                        })
                      }
                      className="w-full px-3.5 h-10 text-left text-[13px] font-medium text-[#8E8E93] border border-[#E5E5EA] rounded-xl bg-[#F2F2F7] hover:border-[#FF9500]/60 hover:text-[#1C1C1E] transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>Pro plan</span>
                      <Lock className="w-3.5 h-3.5 text-[#FF9500]" />
                    </button>
                  )}
                </div>
                <div>
                  <label htmlFor="product-category-input" className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                    Category Tag
                  </label>
                  <input
                    id="product-category-input"
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g. Shirts / Covers"
                    className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="product-description-input" className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  Description
                </label>
                <textarea
                  id="product-description-input"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Key features, warranty, material quality..."
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                />
              </div>

              {/* Photo */}
              <div>
                <label className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  Product Image
                </label>
                <div className="flex items-center gap-3">
                  {formData.image_url && (
                    <img
                      src={formData.image_url}
                      alt="Preview"
                      className="w-12 h-12 rounded-xl object-cover border border-[#E5E5EA] shrink-0"
                    />
                  )}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[13px] font-medium text-[#1C1C1E] transition-colors">
                    <Upload className="w-4 h-4 text-[#007AFF]" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <UploadProgressBar {...up} tone="light" className="w-full" />
                </div>
                {uploadError && (
                  <p className="text-[12px] text-[#FF3B30] mt-1">{uploadError}</p>
                )}
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-[14px] font-medium text-[#1C1C1E]">
                  <input
                    type="checkbox"
                    checked={formData.available}
                    onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
                    className="w-4 h-4 rounded-sm border-[#E5E5EA] text-[#007AFF] focus:ring-[#007AFF]"
                  />
                  <span>Active &amp; In Stock</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[14px] font-medium text-[#1C1C1E]">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="w-4 h-4 rounded-sm border-[#E5E5EA] text-[#007AFF] focus:ring-[#007AFF]"
                  />
                  <span>Feature on Top</span>
                </label>
              </div>

              {saveError && (
                <p className="text-[13px] font-medium text-[#FF3B30]">{saveError}</p>
              )}

              <div className="pt-4 border-t border-[#E5E5EA] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 h-10 rounded-xl border border-[#E5E5EA] text-[14px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(deleteProductId)}
        onClose={() => !deletingProduct && setDeleteProductId(null)}
        onConfirm={confirmDeleteProduct}
        title="Delete Product"
        description="Are you sure you want to delete this product? This action cannot be undone."
        confirmLabel="Delete"
        isBusy={deletingProduct}
      />
    </div>
  );
};
