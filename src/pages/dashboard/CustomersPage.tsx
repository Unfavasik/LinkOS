import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import useSWR from 'swr';
import {
  Users,
  Search,
  MessageCircle,
  Plus,
  X,
} from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { collectOwnedTargetIds, mergeCustomersWithOrders } from '../../lib/orderScope';
import { Profile, Customer } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';
import { iosToast } from '../../lib/iosToastStore';
import { reportError } from '../../lib/reportError';

export const CustomersPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const { data: websites = [], isLoading: websitesLoading } = useSWR('my-websites', fetchMyWebsites);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
  });

  const targetIds = useMemo(
    () => collectOwnedTargetIds(profile?.id, websites),
    [profile?.id, websites],
  );
  const targetIdsKey = targetIds.join('|');

  const loadCustomers = useCallback(async () => {
    if (targetIds.length === 0) {
      if (!websitesLoading) setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [c, o] = await Promise.all([
        StorageService.getCustomersForTargets(targetIds),
        StorageService.getOrdersForTargets(targetIds),
      ]);
      setCustomers(mergeCustomersWithOrders(c, o));
    } catch (err) {
      reportError('CustomersPage.loadCustomers', err);
    } finally {
      setLoading(false);
    }
  }, [targetIdsKey, websitesLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadCustomers();
    const refreshOnFocus = () => void loadCustomers();
    const refreshTimer = window.setInterval(() => {
      if (!document.hidden) void loadCustomers();
    }, 30_000);
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [loadCustomers]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || savingCustomer) return;

    const payload: Customer = {
      id: `cust_${Date.now()}`,
      profile_id: profile.id,
      name: newCustomer.name,
      phone: newCustomer.phone,
      email: newCustomer.email,
      notes: newCustomer.notes,
      total_orders: 1,
      total_spent: 0,
      last_order_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    setSavingCustomer(true);
    setSaveError(null);
    try {
      await StorageService.saveCustomer(payload);
      setIsAddModalOpen(false);
      setNewCustomer({ name: '', phone: '', email: '', notes: '' });
      iosToast.saved('Contact Added', `${payload.name} saved to your directory.`);
      loadCustomers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save contact. Please try again.';
      setSaveError(msg);
      iosToast.error('Save Failed', msg);
    } finally {
      setSavingCustomer(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredCustomers = customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.phone || '').includes(searchQuery.trim()) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.notes && c.notes.toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Users} color="teal" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Customer Directory
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                Contacts who have inquired, placed orders, or reached out via WhatsApp.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSaveError(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors shrink-0"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Add Contact</span>
          </button>
        </div>
      </ScrollReveal>

      {/* Search */}
      <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, phone number, or notes..."
            className="w-full pl-10 pr-4 h-10 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
          />
        </div>
      </ScrollReveal>

      {/* Customer List */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        <div className="bg-white rounded-2xl border border-[#E5E5EA] overflow-hidden">
        {loading ? (
          <SkeletonListRows rows={5} withAvatar />
        ) : filteredCustomers.length > 0 ? (
          <div className="divide-y divide-[#E5E5EA]">
            {filteredCustomers.map((c) => {
              const cleanPhone = (c.phone || '').replace(/[^0-9]/g, '');
              return (
              <div
                key={c.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F2F2F7]/50 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#F2F2F7] border border-[#E5E5EA] font-semibold text-[#1C1C1E] flex items-center justify-center text-[13px] shrink-0">
                    {c.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                      {c.name}
                    </div>
                    <div className="text-[13px] text-[#6B7280] flex items-center gap-2 mt-0.5 flex-wrap">
                      {c.phone && <span className="font-mono">{c.phone}</span>}
                      {c.email && (
                        <>
                          {c.phone && <span className="text-[#C7C7CC]">·</span>}
                          <span>{c.email}</span>
                        </>
                      )}
                    </div>
                    {c.notes && (
                      <p className="text-[13px] text-[#6B7280] italic mt-1">{c.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5E5EA]">
                  <div className="text-right hidden sm:block">
                    <div className="text-[13px] font-semibold text-[#1C1C1E] tabular-nums">
                      {c.total_orders} {c.total_orders === 1 ? 'Order' : 'Orders'}
                    </div>
                    {c.last_order_at && (
                      <div className="text-[12px] text-[#8E8E93] tabular-nums">
                        Last {new Date(c.last_order_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {cleanPhone ? (
                    <a
                      href={`https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(c.name)},%20reaching%20out%20from%20${encodeURIComponent(profile?.business_name || 'LinkOS')}!`}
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
              <IosIcon icon={Users} color="teal" size="feature" />
            </div>
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              No contacts found
            </h3>
            <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
              Contacts who reach out through your page are automatically organized here.
            </p>
          </div>
        )}
        </div>
      </ScrollReveal>

      {/* Add Contact Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add Customer Contact"
            className="bg-white max-w-md w-full rounded-2xl p-6 shadow-xl border border-[#E5E5EA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E5EA] mb-4">
              <div className="flex items-center gap-2.5">
                <IosIcon icon={Users} color="teal" size="row" />
                <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Add Customer Contact
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-[#8E8E93] hover:text-[#1C1C1E] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  placeholder="customer@gmail.com"
                  className="w-full px-3.5 h-10 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#3C3C43] mb-1">
                  Notes (Vehicle / Product preference)
                </label>
                <textarea
                  rows={2}
                  value={newCustomer.notes}
                  onChange={(e) => setNewCustomer({ ...newCustomer, notes: e.target.value })}
                  placeholder="e.g. Inquired about Scorpio N 7-seater dual tone seat covers"
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
                />
              </div>

              {saveError && (
                <p className="text-[13px] font-medium text-[#FF3B30]">{saveError}</p>
              )}

              <div className="pt-3.5 border-t border-[#E5E5EA] flex justify-end gap-2">
                <button
                  type="button"
                  disabled={savingCustomer}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 h-10 rounded-xl border border-[#E5E5EA] text-[14px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  className="px-5 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors disabled:opacity-60"
                >
                  {savingCustomer ? 'Saving...' : 'Save Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
