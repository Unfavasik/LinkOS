import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Globe, ShieldAlert, ShieldCheck, X, AlertCircle, Lock, Unlock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  areAllWebsitesSelected,
  computeBusinessModerationSummary,
  partitionSelectedWebsitesByState,
  toggleAllWebsitesSelection,
  toggleSingleWebsiteSelection,
} from '../../lib/suspension';
import { Badge, initials } from '../../pages/admin/AdminShared';

export interface SuspendDrawerBusiness {
  id: string | null;
  user_id: string;
  business_name: string | null;
  username: string | null;
  email: string | null;
  city: string | null;
  avatar_url: string | null;
  is_published: boolean | null;
  is_suspended: boolean | null;
  plan: string | null;
}

export interface SuspendDrawerWebsite {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  status: 'draft' | 'live';
  is_suspended: boolean;
}

interface AdminSuspendDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  business: SuspendDrawerBusiness | null;
  websites: SuspendDrawerWebsite[];
  isAdminAccount?: boolean;
  onUpdated: () => Promise<void> | void;
}

export const AdminSuspendDrawer: React.FC<AdminSuspendDrawerProps> = ({
  isOpen,
  onClose,
  business,
  websites,
  isAdminAccount = false,
  onUpdated,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyAction, setBusyAction] = useState<'suspend' | 'unsuspend' | 'account' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedIds([]);
      setErrorMsg(null);
      setStatusNote(null);
    }
  }, [isOpen, business?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const validIds = new Set(websites.map((w) => w.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [isOpen, websites]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyAction) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, busyAction, onClose]);

  const allSelected = useMemo(
    () => areAllWebsitesSelected(websites, selectedIds),
    [websites, selectedIds],
  );

  const { toSuspendIds, toUnsuspendIds } = useMemo(
    () => partitionSelectedWebsitesByState(websites, selectedIds),
    [websites, selectedIds],
  );

  if (!isOpen || !business) return null;

  const summary = computeBusinessModerationSummary(business, websites);
  const displayName = business.business_name || business.username || 'Business';
  const accountSuspended = Boolean(business.is_suspended);

  const handleToggleAll = () => {
    setErrorMsg(null);
    setStatusNote(null);
    setSelectedIds((prev) => toggleAllWebsitesSelection(websites, prev));
  };

  const handleToggleOne = (websiteId: string) => {
    setErrorMsg(null);
    setStatusNote(null);
    setSelectedIds((prev) => toggleSingleWebsiteSelection(prev, websiteId));
  };

  const handleSuspendSelected = async () => {
    if (!supabase || toSuspendIds.length === 0) return;
    setBusyAction('suspend');
    setErrorMsg(null);
    setStatusNote(null);
    try {
      const { error } = await supabase
        .from('websites')
        .update({ is_suspended: true })
        .in('id', toSuspendIds);
      if (error) throw error;
      await onUpdated();
      setSelectedIds([]);
      setStatusNote(
        `${toSuspendIds.length} website${toSuspendIds.length === 1 ? '' : 's'} suspended.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not suspend selected websites.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnsuspendSelected = async () => {
    if (!supabase || toUnsuspendIds.length === 0) return;
    setBusyAction('unsuspend');
    setErrorMsg(null);
    setStatusNote(null);
    try {
      const { error } = await supabase
        .from('websites')
        .update({ is_suspended: false })
        .in('id', toUnsuspendIds);
      if (error) throw error;
      await onUpdated();
      setSelectedIds([]);
      setStatusNote(
        `${toUnsuspendIds.length} website${toUnsuspendIds.length === 1 ? '' : 's'} restored.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not restore selected websites.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleAccountSuspension = async () => {
    if (!supabase || !business.user_id) return;
    setBusyAction('account');
    setErrorMsg(null);
    setStatusNote(null);
    try {
      const nextSuspended = !accountSuspended;
      const profileFilterCol = business.id ? 'id' : 'user_id';
      const profileFilterVal = business.id || business.user_id;

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ is_suspended: nextSuspended })
        .eq(profileFilterCol, profileFilterVal);
      if (profileError) throw profileError;

      if (websites.length > 0) {
        const { error: sitesError } = await supabase
          .from('websites')
          .update({ is_suspended: nextSuspended })
          .eq('owner_id', business.user_id);
        if (sitesError) {
          await supabase
            .from('profiles')
            .update({ is_suspended: !nextSuspended })
            .eq(profileFilterCol, profileFilterVal);
          throw sitesError;
        }
      }

      await onUpdated();
      setSelectedIds([]);
      setStatusNote(
        nextSuspended
          ? 'User account and all websites suspended.'
          : 'User account and websites restored.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update business account.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/40 backdrop-blur-[2px]"
      onClick={() => !busyAction && onClose()}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-suspend-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[440px] max-h-[90vh] sm:max-h-none bg-[#F2F2F7] rounded-t-3xl sm:rounded-t-none sm:rounded-l-3xl shadow-2xl border border-[#E5E5EA] flex flex-col overflow-hidden"
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-white">
          <span className="h-1 w-10 rounded-full bg-[#D1D1D6]" />
        </div>

        {/* Drawer Header */}
        <div className="bg-white px-5 py-4 border-b border-[#E5E5EA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#AF52DE]/12 text-[14px] font-bold text-[#AF52DE]">
              {initials(displayName)}
              {business.avatar_url && (
                <img src={business.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="admin-suspend-drawer-title"
                  className="text-[17px] font-bold tracking-[-0.01em] text-[#111827] truncate"
                >
                  {displayName}
                </h2>
                {isAdminAccount && <Badge tone="purple">Admin</Badge>}
                <Badge tone={summary.tone}>{summary.label}</Badge>
              </div>
              <p className="text-[12px] text-[#6B7280] truncate">
                {business.username ? `@${business.username}` : business.email || business.city || 'Business owner'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(busyAction)}
            aria-label="Close suspension drawer"
            className="w-8 h-8 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] flex items-center justify-center text-[#3C3C43] shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-[#FF3B30]/35 bg-[#FFF2F2] px-3.5 py-3 flex items-start gap-2.5 text-[13px] text-[#B91C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF3B30]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusNote && (
            <div
              role="status"
              className="rounded-2xl border border-[#34C759]/35 bg-[#ECFDF3] px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-medium text-[#15803D]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#34C759]" />
              <span>{statusNote}</span>
            </div>
          )}

          {accountSuspended && (
            <div className="rounded-2xl border border-[#FF3B30]/35 bg-[#FFF2F2] px-3.5 py-3 flex items-start gap-2.5 text-[13px] text-[#991B1B]">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#FF3B30]" />
              <div>
                <p className="font-semibold text-[#991B1B]">User Account Suspended</p>
                <p className="mt-0.5 text-[12px] text-[#B91C1C]">
                  All websites under this user are automatically suspended. Click{' '}
                  <strong className="font-semibold">Restore Account</strong> below to unlock the user and reactivate their websites.
                </p>
              </div>
            </div>
          )}

          {/* Websites checklist card */}
          <section className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5E5EA] flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Websites ({websites.length})
                </h3>
                <p className="text-[12px] text-[#6B7280]">
                  {accountSuspended
                    ? 'All websites are suspended because this user account is locked.'
                    : 'Tick websites below to suspend or restore individually.'}
                </p>
              </div>
              {selectedIds.length > 0 && !accountSuspended && (
                <span className="rounded-lg bg-[#007AFF]/10 px-2.5 py-1 text-[12px] font-semibold text-[#007AFF] tabular-nums">
                  {selectedIds.length} selected
                </span>
              )}
            </div>

            {websites.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2F2F7] text-[#8E8E93]">
                  <Globe className="h-5 w-5" />
                </div>
                <p className="text-[14px] font-semibold text-[#1C1C1E]">No websites yet</p>
                <p className="mt-0.5 text-[12px] text-[#6B7280]">
                  This business has not created any websites.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E5EA]">
                {/* Select All row */}
                {!accountSuspended && (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={allSelected}
                  onClick={handleToggleAll}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-[#F9F9FB] hover:bg-[#F2F2F7] transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        allSelected
                          ? 'bg-[#007AFF] border-[#007AFF] text-white'
                          : 'bg-white border-[#C7C7CC] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[14px] font-semibold text-[#1C1C1E]">
                        All Websites
                      </span>
                      <span className="block text-[11px] text-[#6B7280]">
                        {allSelected ? 'Tap to deselect all' : `Select all ${websites.length} websites`}
                      </span>
                    </div>
                  </div>
                  <span className="text-[12px] font-semibold text-[#007AFF]">
                    {allSelected ? 'Clear' : 'All'}
                  </span>
                </button>
                )}

                {/* Website rows */}
                {websites.map((site) => {
                  const checked = !accountSuspended && selectedIds.includes(site.id);
                  const effectivelySuspended = Boolean(site.is_suspended || accountSuspended);
                  return (
                    <div
                      key={site.id}
                      className={`flex items-center justify-between gap-2 px-4 py-3 transition-colors ${
                        effectivelySuspended
                          ? 'bg-[#FFF5F5]'
                          : checked
                          ? 'bg-[#F0F7FF]'
                          : 'bg-white hover:bg-[#F9F9FB]'
                      }`}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        disabled={accountSuspended}
                        onClick={() => handleToggleOne(site.id)}
                        className="flex flex-1 items-center gap-3 min-w-0 text-left disabled:cursor-not-allowed"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            accountSuspended
                              ? 'bg-[#FF3B30]/15 border-[#FF3B30]/40 text-[#FF3B30]'
                              : checked
                              ? site.is_suspended
                                ? 'bg-[#34C759] border-[#34C759] text-white'
                                : 'bg-[#FF3B30] border-[#FF3B30] text-white'
                              : 'bg-white border-[#C7C7CC] text-transparent'
                          }`}
                        >
                          {accountSuspended ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`truncate text-[14px] font-semibold ${
                                effectivelySuspended ? 'text-[#B91C1C]' : 'text-[#1C1C1E]'
                              }`}
                            >
                              {site.name || site.slug}
                            </span>
                            {accountSuspended ? (
                              <Badge tone="red">User Suspended</Badge>
                            ) : site.is_suspended ? (
                              <Badge tone="red">Site Suspended</Badge>
                            ) : site.status === 'live' ? (
                              <Badge tone="green">Live</Badge>
                            ) : (
                              <Badge tone="amber">Draft</Badge>
                            )}
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[12px] text-[#6B7280]">
                            /{site.slug}
                          </p>
                        </div>
                      </button>

                      <a
                        href={`/site/${site.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open /site/${site.slug}`}
                        aria-label={`Open ${site.name || site.slug} in new tab`}
                        className="w-8 h-8 rounded-lg hover:bg-[#E5E5EA]/70 flex items-center justify-center text-[#007AFF] shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Info helper */}
          <p className="px-1 text-[12px] leading-[1.45] text-[#6B7280]">
            Suspended websites stay blocked from visitors and turn red inside the owner&apos;s{' '}
            <strong className="font-semibold text-[#3C3C43]">My Websites</strong> dashboard with only{' '}
            <strong className="font-semibold text-[#3C3C43]">Contact Support</strong> and{' '}
            <strong className="font-semibold text-[#3C3C43]">Delete</strong> options.
          </p>

          {/* Full Business Account Lock card */}
          <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {accountSuspended ? (
                  <Lock className="w-4 h-4 text-[#FF3B30] shrink-0" />
                ) : (
                  <Unlock className="w-4 h-4 text-[#8E8E93] shrink-0" />
                )}
                <p className="text-[14px] font-semibold text-[#1C1C1E]">
                  Entire Business Account
                </p>
              </div>
              <p className="mt-0.5 text-[12px] text-[#6B7280] leading-[1.4]">
                {accountSuspended
                  ? 'User account & all websites are currently suspended.'
                  : 'Suspend the user account and all of their websites.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleAccountSuspension}
              disabled={busyAction !== null || !business.id}
              className={`shrink-0 px-3 py-2 rounded-xl text-[12px] font-semibold transition-colors disabled:opacity-50 ${
                accountSuspended
                  ? 'bg-[#34C759]/12 text-[#15803D] hover:bg-[#34C759]/20'
                  : 'border border-[#E5E5EA] bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA]'
              }`}
            >
              {busyAction === 'account'
                ? 'Saving...'
                : accountSuspended
                ? 'Restore Account'
                : 'Suspend User'}
            </button>
          </section>
        </div>

        {/* Sticky Footer */}
        {websites.length > 0 && !accountSuspended && (
          <div className="bg-white border-t border-[#E5E5EA] px-5 py-3.5 flex flex-col sm:flex-row gap-2.5">
            {toUnsuspendIds.length > 0 && (
              <button
                type="button"
                onClick={handleUnsuspendSelected}
                disabled={busyAction !== null}
                className="flex-1 h-11 rounded-xl bg-[#34C759] hover:bg-[#2db14e] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-white" />
                {busyAction === 'unsuspend'
                  ? 'Restoring...'
                  : `Restore Selected (${toUnsuspendIds.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={handleSuspendSelected}
              disabled={toSuspendIds.length === 0 || busyAction !== null}
              className="flex-1 h-11 rounded-xl bg-[#FF3B30] hover:bg-[#e0332a] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 transition-colors"
            >
              <ShieldAlert className="w-4 h-4 text-white" />
              {busyAction === 'suspend'
                ? 'Suspending...'
                : toSuspendIds.length > 0
                ? `Suspend Selected (${toSuspendIds.length})`
                : 'Select Websites to Suspend'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
