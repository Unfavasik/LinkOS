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
import { Heading } from '@astryxdesign/core/Heading';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { collectOwnedTargetIds, mergeCustomersWithOrders } from '../../lib/orderScope';
import { Profile, Customer } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';
import { iosToast } from '../../lib/iosToastStore';
import { reportError } from '../../lib/reportError';
import { triggerHaptic } from '../../lib/haptics';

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
      triggerHaptic('success');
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

  const modalInputCls =
    'w-full px-3.5 h-10 text-[14px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#636366] border border-[#e5e8ed] dark:border-white/[0.1] rounded-[12px] focus:ring-2 focus:ring-[#2b8cf2]/30 focus:border-[#007AFF] outline-hidden bg-[#f7f8fa] dark:bg-[#1c1c1e] transition-colors';

  return (
    <div className="max-w-6xl space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="d21-settings-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Users} color="teal" size="feature" />
            <div>
              <Heading
                level={1}
                className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
              >
                Customer Directory
              </Heading>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
                Contacts who have inquired, placed orders, or reached out via WhatsApp.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setSaveError(null);
              setIsAddModalOpen(true);
            }}
            className="d21-btn-primary inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-[12px] text-white text-[13.5px] font-semibold shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Add Contact</span>
          </button>
        </div>
      </ScrollReveal>

      {/* Search */}
      <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="relative">
          <Search className="w-4 h-4 text-[#646b78] dark:text-[#8e8e93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, phone number, or notes..."
            className="d21-settings-card w-full pl-10 pr-4 h-10.5 text-[14px] text-[#17181c] dark:text-white placeholder:text-[#8e8e93] rounded-[14px] border border-transparent focus:ring-2 focus:ring-[#2b8cf2]/25 focus:border-[#007AFF] outline-hidden bg-white dark:bg-[#141416] transition-colors"
          />
        </div>
      </ScrollReveal>

      {/* Customer List */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        <div className="d21-settings-card bg-white dark:bg-[#141416] rounded-[18px] overflow-hidden">
          {loading ? (
            <SkeletonListRows rows={5} withAvatar />
          ) : filteredCustomers.length > 0 ? (
            <div>
              {filteredCustomers.map((c, idx) => {
                const cleanPhone = (c.phone || '').replace(/[^0-9]/g, '');
                return (
                  <div
                    key={c.id}
                    className="relative p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f7f8fa]/70 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10.5 h-10.5 rounded-full bg-[#f7f8fa] dark:bg-white/[0.08] border border-[#e5e8ed] dark:border-white/[0.1] font-semibold text-[#17181c] dark:text-white flex items-center justify-center text-[13px] shrink-0">
                        {c.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="d21-display text-[15px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                          {c.name}
                        </div>
                        <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93] flex items-center gap-2 mt-0.5 flex-wrap">
                          {c.phone && <span className="font-mono">{c.phone}</span>}
                          {c.email && (
                            <>
                              {c.phone && <span className="text-[#c7c7cc] dark:text-white/25">·</span>}
                              <span>{c.email}</span>
                            </>
                          )}
                        </div>
                        {c.notes && (
                          <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] italic mt-1">{c.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#e5e8ed] dark:border-white/[0.07]">
                      <div className="text-right hidden sm:block">
                        <div className="text-[13px] font-semibold text-[#17181c] dark:text-white tabular-nums">
                          {c.total_orders} {c.total_orders === 1 ? 'Order' : 'Orders'}
                        </div>
                        {c.last_order_at && (
                          <div className="text-[12px] text-[#8e8e93] tabular-nums">
                            Last {new Date(c.last_order_at).toLocaleDateString()}
                          </div>
                        )}
                      </div>

                      {cleanPhone ? (
                        <a
                          href={`https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(c.name)},%20reaching%20out%20from%20${encodeURIComponent(profile?.business_name || 'LinkOS')}!`}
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

                    {idx < filteredCustomers.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 left-[68px] sm:left-[74px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="flex justify-center mb-3">
                <IosIcon icon={Users} color="teal" size="feature" />
              </div>
              <h3 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                No contacts found
              </h3>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-1 leading-[1.45]">
                Contacts who reach out through your page are automatically organized here.
              </p>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Add Contact Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add Customer Contact"
            className="d21-settings-card ios-modal-solid bg-white dark:bg-[#141416] max-w-md w-full rounded-[22px] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[#e5e8ed] dark:border-white/[0.08] mb-4">
              <div className="flex items-center gap-2.5">
                <IosIcon icon={Users} color="teal" size="row" />
                <h2 className="d21-display text-[17px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                  Add Customer Contact
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setIsAddModalOpen(false);
                }}
                aria-label="Close modal"
                className="p-1.5 text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] rounded-[10px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-medium text-[#454a54] dark:text-[#d4d4d8] mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                  className={modalInputCls}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#454a54] dark:text-[#d4d4d8] mb-1">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className={modalInputCls}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#454a54] dark:text-[#d4d4d8] mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  placeholder="customer@gmail.com"
                  className={modalInputCls}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#454a54] dark:text-[#d4d4d8] mb-1">
                  Notes (Vehicle / Product preference)
                </label>
                <textarea
                  rows={2}
                  value={newCustomer.notes}
                  onChange={(e) => setNewCustomer({ ...newCustomer, notes: e.target.value })}
                  placeholder="e.g. Inquired about Scorpio N 7-seater dual tone seat covers"
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#636366] border border-[#e5e8ed] dark:border-white/[0.1] rounded-[12px] focus:ring-2 focus:ring-[#2b8cf2]/30 focus:border-[#007AFF] outline-hidden bg-[#f7f8fa] dark:bg-[#1c1c1e] transition-colors"
                />
              </div>

              {saveError && (
                <p className="text-[13px] font-medium text-[#FF3B30] dark:text-[#FF453A]">{saveError}</p>
              )}

              <div className="pt-3.5 border-t border-[#e5e8ed] dark:border-white/[0.08] flex justify-end gap-2">
                <button
                  type="button"
                  disabled={savingCustomer}
                  onClick={() => {
                    triggerHaptic('selection');
                    setIsAddModalOpen(false);
                  }}
                  className="px-4 h-10 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-semibold text-[#17181c] dark:text-[#f4f4f5] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  className="d21-btn-primary px-5 h-10 rounded-[12px] text-white text-[13.5px] font-semibold disabled:opacity-60 cursor-pointer"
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
