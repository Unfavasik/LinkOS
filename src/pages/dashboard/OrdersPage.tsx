import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import useSWR from 'swr';
import {
  ShoppingBag,
  MessageCircle,
  Search,
  RefreshCw,
  Ticket,
  Globe,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { collectOwnedTargetIds, resolveOrderSourceInfo } from '../../lib/orderScope';
import { Profile, Order } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';
import { iosToast } from '../../lib/iosToastStore';
import { reportError } from '../../lib/reportError';

export const OrdersPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const { data: websites = [], isLoading: websitesLoading } = useSWR('my-websites', fetchMyWebsites);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [siteFilter, setSiteFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [photoPreview, setPhotoPreview] = useState<{ src: string; name: string; item: string } | null>(null);

  const targetIds = useMemo(
    () => collectOwnedTargetIds(profile?.id, websites),
    [profile?.id, websites],
  );
  const targetIdsKey = targetIds.join('|');

  const loadOrders = useCallback(async () => {
    if (targetIds.length === 0) {
      if (!websitesLoading && profile !== undefined) setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const o = await StorageService.getOrdersForTargets(targetIds);
      setOrders(o);
    } catch (err) {
      const msg = reportError('OrdersPage.loadOrders', err);
      setError(msg || 'Could not load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [targetIdsKey, websitesLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadOrders();
    const refreshOnFocus = () => void loadOrders();
    const refreshTimer = window.setInterval(() => {
      if (!document.hidden) void loadOrders();
    }, 30_000);
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [loadOrders]);

  const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
    const previous = orders;
    setOrders(orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
    try {
      await StorageService.updateOrderStatus(orderId, newStatus);
    } catch (err) {
      setOrders(previous);
      iosToast.error(
        'Update Failed',
        err instanceof Error ? err.message : 'Could not update order status.',
      );
    }
  };

  const filteredOrders = orders.filter((o) => {
    const productName = o.product_name || o.items?.[0]?.name || 'Custom Product Inquiry';
    const source = resolveOrderSourceInfo(o.profile_id, profile?.id, websites);
    const matchesFilter = statusFilter === 'all' || o.status === statusFilter;
    const matchesSite = siteFilter === 'all' || o.profile_id === siteFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.customer_name.toLowerCase().includes(q) ||
      productName.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q) ||
      (o.notes && o.notes.toLowerCase().includes(q)) ||
      source.label.toLowerCase().includes(q);
    return matchesFilter && matchesSite && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={ShoppingBag} color="green" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Orders &amp; Bookings
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                Track storefront orders, salon chair bookings, customer photos, and quote inquiries across your websites.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={loadOrders}
              aria-label="Refresh orders"
              className="p-2 rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-[#007AFF] ${loading ? 'animate-spin' : ''}`} />
            </button>
            <div className="flex items-center gap-1 bg-[#F2F2F7] p-1 rounded-xl border border-[#E5E5EA] overflow-x-auto max-w-full">
              {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold capitalize whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-[#1C1C1E] shadow-2xs'
                      : 'text-[#6B7280] hover:text-[#1C1C1E]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Search & optional website filter */}
      <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, phone, order ref, or item..."
              className="w-full pl-10 pr-4 h-10 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
            />
          </div>
          {websites.length > 0 && (
            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              aria-label="Filter by website"
              className="h-10 px-3 rounded-xl border border-[#E5E5EA] bg-white text-[13px] font-medium text-[#1C1C1E] outline-hidden"
            >
              <option value="all">All Websites ({orders.length})</option>
              {websites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name} (/{site.slug})
                </option>
              ))}
              {profile?.id && <option value={profile.id}>My Page</option>}
            </select>
          )}
        </div>
      </ScrollReveal>

      {/* Orders List */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        <div className="bg-white rounded-2xl border border-[#E5E5EA] overflow-hidden">
          {loading ? (
            <SkeletonListRows rows={5} />
          ) : error ? (
            <div role="alert" className="p-8 text-center">
              <p className="text-[15px] font-semibold text-[#111827]">Could not load orders</p>
              <p className="mt-1 text-[13px] text-[#6B7280]">{error}</p>
              <button
                type="button"
                onClick={() => void loadOrders()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          ) : filteredOrders.length > 0 ? (
            <div className="divide-y divide-[#E5E5EA]">
              {filteredOrders.map((order) => {
                const customerPhoto = order.customer_photo || order.items?.[0]?.photo;
                const bookingToken = order.token ?? order.items?.[0]?.token;
                const itemLabel = order.product_name || order.items?.[0]?.name || 'Custom Order';
                const sourceInfo = resolveOrderSourceInfo(order.profile_id, profile?.id, websites);
                const cleanPhone = (order.customer_phone || '').replace(/[^0-9]/g, '');
                return (
                  <div
                    key={order.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F2F2F7]/50 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {customerPhoto && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoPreview({
                              src: customerPhoto,
                              name: order.customer_name,
                              item: itemLabel,
                            })
                          }
                          className="w-14 h-14 rounded-xl overflow-hidden border border-[#E5E5EA] shrink-0 hover:opacity-85 transition-opacity"
                          title="View customer photo"
                        >
                          <img
                            src={customerPhoto}
                            alt={order.customer_name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {typeof bookingToken === 'number' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#007AFF] bg-[#007AFF]/10 px-2 py-0.5 rounded-md tabular-nums">
                              <Ticket className="w-3 h-3" />
                              Token #{bookingToken}
                            </span>
                          )}
                          {(() => {
                            const match = (order.notes || '').match(/\b(Table\s*#?\s*[0-9a-zA-Z-]+|Takeaway)\b/i);
                            if (!match) return null;
                            return (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8F471F] bg-[#C26D3A]/12 border border-[#C26D3A]/25 px-2 py-0.5 rounded-md tabular-nums">
                                <UtensilsCrossed className="w-3 h-3" />
                                {match[1]}
                              </span>
                            );
                          })()}
                          <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            {order.customer_name}
                          </span>
                          {order.customer_phone && (
                            <span className="text-[13px] text-[#6B7280] font-mono">
                              ({order.customer_phone})
                            </span>
                          )}
                          <span
                            className={`text-[12px] font-semibold capitalize ${
                              order.status === 'completed'
                                ? 'text-[#34C759]'
                                : order.status === 'confirmed'
                                  ? 'text-[#007AFF]'
                                  : order.status === 'cancelled'
                                    ? 'text-[#FF3B30]'
                                    : 'text-[#FF9500]'
                            }`}
                          >
                            · {order.status}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#F2F2F7] border border-[#E5E5EA] px-2 py-0.5 text-[11px] font-medium text-[#3C3C43]">
                            <Globe className="w-3 h-3 text-[#007AFF]" />
                            {sourceInfo.slug ? `${sourceInfo.label} (/${sourceInfo.slug})` : sourceInfo.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-1 text-[14px] text-[#3C3C43]">
                          <span className="font-medium text-[#1C1C1E]">{itemLabel}</span>
                          {itemLabel !== 'Website contact inquiry' && (
                            <>
                              <span className="text-[#C7C7CC]">·</span>
                              <span className="font-semibold text-[#111827] tabular-nums">
                                ₹{(order.total_amount ?? order.total ?? 0).toLocaleString()}
                              </span>
                            </>
                          )}
                        </div>

                        {order.notes && (
                          <p className="text-[13px] text-[#6B7280] italic mt-1">"{order.notes}"</p>
                        )}

                        <div className="text-[12px] text-[#8E8E93] mt-1 tabular-nums">
                          Received {new Date(order.created_at).toLocaleDateString()} at{' '}
                          {new Date(order.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5E5EA]">
                      <select
                        value={order.status}
                        onChange={(e) => handleUpdateStatus(order.id, e.target.value as Order['status'])}
                        className="text-[13px] font-medium h-9 px-3 rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] outline-hidden"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>

                      {cleanPhone ? (
                        <a
                          href={`https://wa.me/${cleanPhone}?text=Hello%20${encodeURIComponent(order.customer_name)},%20this%20is%20${encodeURIComponent(profile?.business_name || 'LinkOS')}.%20Regarding%20your%20order%20for%20${encodeURIComponent(itemLabel)}...`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] text-white text-[13px] font-semibold transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-white" />
                          <span>WhatsApp</span>
                        </a>
                      ) : (
                        <span
                          title="No phone number provided"
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#F2F2F7] text-[#8E8E93] text-[13px] font-semibold cursor-not-allowed"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>No Phone</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="flex justify-center mb-3">
                <IosIcon icon={ShoppingBag} color="green" size="feature" />
              </div>
              <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                No orders match filter
              </h3>
              <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
                Salon bookings and customer inquiries submitted through your page show up here.
              </p>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Customer Photo Lightbox */}
      {photoPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPhotoPreview(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Customer photo preview"
            className="bg-white rounded-2xl overflow-hidden max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E5EA]">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1C1C1E] truncate">{photoPreview.name}</p>
                <p className="text-xs text-[#6B7280] truncate">{photoPreview.item}</p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                aria-label="Close photo preview"
                className="p-1.5 rounded-lg hover:bg-[#F2F2F7] text-[#6B7280] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={photoPreview.src}
              alt={photoPreview.name}
              className="w-full max-h-[65vh] object-contain bg-[#111113]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
