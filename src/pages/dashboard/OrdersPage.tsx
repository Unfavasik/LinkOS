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
import { Heading } from '@astryxdesign/core/Heading';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { collectOwnedTargetIds, resolveOrderSourceInfo } from '../../lib/orderScope';
import { Profile, Order } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';
import { iosToast } from '../../lib/iosToastStore';
import { reportError } from '../../lib/reportError';
import { triggerHaptic } from '../../lib/haptics';

const STATUS_OPTIONS: Array<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'> = [
  'all',
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

const STATUS_LABELS: Record<typeof STATUS_OPTIONS[number], string> = {
  all: 'All',
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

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
    triggerHaptic('selection');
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
    <div className="max-w-6xl space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="d21-settings-card flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={ShoppingBag} color="green" size="feature" />
            <div>
              <Heading
                level={1}
                className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
              >
                Orders &amp; Bookings
              </Heading>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
                Track storefront orders, salon chair bookings, customer photos, and quote inquiries across your websites.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap min-w-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                void loadOrders();
              }}
              aria-label="Refresh orders"
              className="p-2.5 rounded-[11px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-[#007AFF] dark:text-[#0A84FF] ${loading ? 'animate-spin' : ''}`} />
            </button>
            <div className="overflow-x-auto max-w-full">
              <SegmentedControl
                label="Filter orders by status"
                value={statusFilter}
                onChange={(val) => {
                  triggerHaptic('selection');
                  setStatusFilter(val as typeof statusFilter);
                }}
              >
                {STATUS_OPTIONS.map((st) => (
                  <SegmentedControlItem key={st} value={st} label={STATUS_LABELS[st]} />
                ))}
              </SegmentedControl>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Search & optional website filter */}
      <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#646b78] dark:text-[#8e8e93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, phone, order ref, or item..."
              className="d21-settings-card w-full pl-10 pr-4 h-10.5 text-[14px] text-[#17181c] dark:text-white placeholder:text-[#8e8e93] rounded-[14px] border border-transparent focus:ring-2 focus:ring-[#2b8cf2]/25 focus:border-[#007AFF] outline-hidden bg-white dark:bg-[#141416] transition-colors"
            />
          </div>
          {websites.length > 0 && (
            <select
              value={siteFilter}
              onChange={(e) => {
                triggerHaptic('selection');
                setSiteFilter(e.target.value);
              }}
              aria-label="Filter by website"
              className="d21-settings-card h-10.5 px-3.5 rounded-[14px] bg-white dark:bg-[#141416] text-[13px] font-medium text-[#17181c] dark:text-white border border-transparent focus:border-[#007AFF] outline-hidden cursor-pointer"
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
        <div className="d21-settings-card bg-white dark:bg-[#141416] rounded-[18px] overflow-hidden">
          {loading ? (
            <SkeletonListRows rows={5} />
          ) : error ? (
            <div role="alert" className="p-8 text-center">
              <p className="text-[15px] font-semibold text-[#17181c] dark:text-white">Could not load orders</p>
              <p className="mt-1 text-[13px] text-[#646b78] dark:text-[#8e8e93]">{error}</p>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  void loadOrders();
                }}
                className="d21-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          ) : filteredOrders.length > 0 ? (
            <div>
              {filteredOrders.map((order, idx) => {
                const customerPhoto = order.customer_photo || order.items?.[0]?.photo;
                const bookingToken = order.token ?? order.items?.[0]?.token;
                const itemLabel = order.product_name || order.items?.[0]?.name || 'Custom Order';
                const sourceInfo = resolveOrderSourceInfo(order.profile_id, profile?.id, websites);
                const cleanPhone = (order.customer_phone || '').replace(/[^0-9]/g, '');
                return (
                  <div
                    key={order.id}
                    className="relative p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f7f8fa]/70 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {customerPhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setPhotoPreview({
                              src: customerPhoto,
                              name: order.customer_name,
                              item: itemLabel,
                            });
                          }}
                          className="w-14 h-14 rounded-[12px] overflow-hidden border border-[#e5e8ed] dark:border-white/[0.1] shrink-0 hover:opacity-85 transition-opacity cursor-pointer"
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
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#007AFF] dark:text-[#0A84FF] bg-[#007AFF]/10 dark:bg-[#0A84FF]/15 px-2 py-0.5 rounded-[7px] tabular-nums">
                              <Ticket className="w-3 h-3" />
                              Token #{bookingToken}
                            </span>
                          )}
                          {(() => {
                            const match = (order.notes || '').match(/\b(Table\s*#?\s*[0-9a-zA-Z-]+|Takeaway)\b/i);
                            if (!match) return null;
                            return (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8F471F] dark:text-[#FDBA74] bg-[#C26D3A]/12 border border-[#C26D3A]/25 px-2 py-0.5 rounded-[7px] tabular-nums">
                                <UtensilsCrossed className="w-3 h-3" />
                                {match[1]}
                              </span>
                            );
                          })()}
                          <span className="d21-display text-[15px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                            {order.customer_name}
                          </span>
                          {order.customer_phone && (
                            <span className="text-[13px] text-[#646b78] dark:text-[#8e8e93] font-mono">
                              ({order.customer_phone})
                            </span>
                          )}
                          <span
                            className={`text-[12px] font-semibold capitalize ${
                              order.status === 'completed'
                                ? 'text-[#34C759] dark:text-[#30D158]'
                                : order.status === 'confirmed'
                                  ? 'text-[#007AFF] dark:text-[#0A84FF]'
                                  : order.status === 'cancelled'
                                    ? 'text-[#FF3B30] dark:text-[#FF453A]'
                                    : 'text-[#FF9500] dark:text-[#FF9F0A]'
                            }`}
                          >
                            · {order.status}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-[7px] bg-[#f7f8fa] dark:bg-white/[0.06] border border-[#e5e8ed] dark:border-white/[0.08] px-2 py-0.5 text-[11px] font-medium text-[#454a54] dark:text-[#d4d4d8]">
                            <Globe className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
                            {sourceInfo.slug ? `${sourceInfo.label} (/${sourceInfo.slug})` : sourceInfo.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-1 text-[14px] text-[#454a54] dark:text-[#d4d4d8]">
                          <span className="font-medium text-[#17181c] dark:text-white">{itemLabel}</span>
                          {itemLabel !== 'Website contact inquiry' && (
                            <>
                              <span className="text-[#c7c7cc] dark:text-white/25">·</span>
                              <span className="font-semibold text-[#17181c] dark:text-white tabular-nums">
                                ₹{(order.total_amount ?? order.total ?? 0).toLocaleString()}
                              </span>
                            </>
                          )}
                        </div>

                        {order.notes && (
                          <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] italic mt-1">"{order.notes}"</p>
                        )}

                        <div className="text-[12px] text-[#8e8e93] mt-1 tabular-nums">
                          Received {new Date(order.created_at).toLocaleDateString()} at{' '}
                          {new Date(order.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#e5e8ed] dark:border-white/[0.07]">
                      <select
                        value={order.status}
                        onChange={(e) => handleUpdateStatus(order.id, e.target.value as Order['status'])}
                        className="text-[13px] font-medium h-9 px-3 rounded-[10px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] text-[#17181c] dark:text-white outline-hidden cursor-pointer"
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
                          onClick={() => triggerHaptic('selection')}
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] bg-[#34C759] hover:bg-[#2DB24D] text-white text-[13px] font-semibold transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-white" />
                          <span>WhatsApp</span>
                        </a>
                      ) : (
                        <span
                          title="No phone number provided"
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.06] text-[#8e8e93] text-[13px] font-semibold cursor-not-allowed"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>No Phone</span>
                        </span>
                      )}
                    </div>

                    {idx < filteredOrders.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 left-[20px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="flex justify-center mb-3">
                <IosIcon icon={ShoppingBag} color="green" size="feature" />
              </div>
              <h3 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                No orders match filter
              </h3>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-1 leading-[1.45]">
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
            className="d21-settings-card ios-modal-solid bg-white dark:bg-[#141416] rounded-[22px] overflow-hidden max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e8ed] dark:border-white/[0.08]">
              <div className="min-w-0">
                <p className="d21-display text-sm font-bold text-[#17181c] dark:text-white truncate">{photoPreview.name}</p>
                <p className="text-xs text-[#646b78] dark:text-[#8e8e93] truncate">{photoPreview.item}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setPhotoPreview(null);
                }}
                aria-label="Close photo preview"
                className="p-1.5 rounded-[10px] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] text-[#646b78] dark:text-[#8e8e93] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 cursor-pointer"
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
