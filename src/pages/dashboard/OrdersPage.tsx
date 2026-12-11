import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ShoppingBag,
  MessageCircle,
  Search,
} from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { Profile, Order } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';

export const OrdersPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadOrders = async () => {
    if (!profile?.id) return;
    setLoading(true);
    try {
      const o = await StorageService.getOrders(profile.id);
      setOrders(o);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [profile?.id]);

  const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o));
    setOrders(updated);
    await StorageService.updateOrderStatus(orderId, newStatus);
  };

  const filteredOrders = orders.filter((o) => {
    const productName = o.product_name || o.items?.[0]?.name || 'Custom Product Inquiry';
    const matchesFilter = statusFilter === 'all' || o.status === statusFilter;
    const matchesSearch =
      o.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer_phone.includes(searchQuery);
    return matchesFilter && matchesSearch;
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
                Orders &amp; Inquiries
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                Track customer requests, quote inquiries, and WhatsApp orders from your business page.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#F2F2F7] p-1 rounded-xl border border-[#E5E5EA] shrink-0">
            {(['all', 'pending', 'confirmed', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold capitalize transition-colors ${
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
      </ScrollReveal>

      {/* Search filter */}
      <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, phone, or product item..."
            className="w-full pl-10 pr-4 h-10 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
          />
        </div>
      </ScrollReveal>

      {/* Orders List */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        <div className="bg-white rounded-2xl border border-[#E5E5EA] overflow-hidden">
        {loading ? (
          <SkeletonListRows rows={5} />
        ) : filteredOrders.length > 0 ? (
          <div className="divide-y divide-[#E5E5EA]">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F2F2F7]/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                      {order.customer_name}
                    </span>
                    <span className="text-[13px] text-[#6B7280] font-mono">
                      ({order.customer_phone})
                    </span>
                    <span
                      className={`text-[12px] font-semibold capitalize ${
                        order.status === 'completed'
                          ? 'text-[#34C759]'
                          : order.status === 'confirmed'
                          ? 'text-[#007AFF]'
                          : 'text-[#FF9500]'
                      }`}
                    >
                      · {order.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-[14px] text-[#3C3C43]">
                    <span className="font-medium text-[#1C1C1E]">
                      {order.product_name || order.items?.[0]?.name || 'Custom Order'}
                    </span>
                    <span className="text-[#C7C7CC]">·</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      ₹{(order.total_amount ?? order.total ?? 0).toLocaleString()}
                    </span>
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

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5E5EA]">
                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateStatus(order.id, e.target.value as any)}
                    className="text-[13px] font-medium h-9 px-3 rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] outline-hidden"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                  </select>

                  <a
                    href={`https://wa.me/${order.customer_phone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(order.customer_name)},%20this%20is%20${encodeURIComponent(profile?.business_name || 'LinkOS')}.%20Regarding%20your%20inquiry%20for%20${encodeURIComponent(order.product_name || order.items?.[0]?.name || 'Order')}...`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] text-white text-[13px] font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-white" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            ))}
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
              Customer inquiries submitted through your WhatsApp and catalog buttons show up here.
            </p>
          </div>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};
