import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ticket,
  Play,
  CheckCircle2,
  Users,
  Clock,
  Timer,
  RefreshCw,
  ListOrdered,
  Phone,
  MessageCircle,
  X,
} from 'lucide-react';
import { Profile, QueueEntry } from '../../types';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites, type WebsiteRecord } from '../../lib/websites';
import { collectOwnedTargetIds } from '../../lib/orderScope';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { Skeleton, SkeletonListRows, SkeletonStatGrid } from '../../components/common/Skeleton';

const statusStyles: Record<QueueEntry['status'], string> = {
  waiting: 'text-[#FF9500]',
  serving: 'text-[#34C759]',
  done: 'text-[#8E8E93]',
  skipped: 'text-[#8E8E93]',
};

export const QueuePage: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [websites, setWebsites] = useState<WebsiteRecord[]>([]);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<{ src: string; name: string; service: string; token: number } | null>(null);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const { entitlements } = usePlanEntitlements(profile);

  const targetIds = useMemo(
    () => collectOwnedTargetIds(profile?.id, websites),
    [profile?.id, websites],
  );

  const siteNameById = useMemo(() => {
    const map = new Map<string, string>();
    if (profile?.id) map.set(profile.id, profile.business_name || 'Main Page');
    for (const w of websites) {
      map.set(w.id, w.name || w.slug || 'Website');
    }
    return map;
  }, [profile?.id, profile?.business_name, websites]);

  const loadQueue = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const [p, sites] = await Promise.all([
        StorageService.getCurrentUserProfile(),
        fetchMyWebsites().catch(() => []),
      ]);
      if (!p) return;
      setProfile(p);
      setWebsites(sites);
      const ids = collectOwnedTargetIds(p.id, sites);
      const list = await StorageService.fetchQueueEntriesForTargets(ids);
      setEntries(list);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadQueue(true);
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadQueue(true);
    }, 4500);
    return () => clearInterval(timer);
  }, [loadQueue]);

  const scopedEntries = useMemo(
    () => (selectedSiteId === 'all' ? entries : entries.filter((e) => e.profile_id === selectedSiteId)),
    [entries, selectedSiteId],
  );

  const waiting = useMemo(
    () => scopedEntries.filter((e) => e.status === 'waiting').sort((a, b) => a.token - b.token),
    [scopedEntries],
  );
  const serving = useMemo(() => scopedEntries.find((e) => e.status === 'serving'), [scopedEntries]);
  const done = useMemo(() => scopedEntries.filter((e) => e.status === 'done'), [scopedEntries]);
  const totalWait = useMemo(() => waiting.reduce((s, e) => s + (e.service_minutes || 25), 0), [waiting]);

  const stats: { label: string; value: string | number; icon: React.ElementType; color: IosIconColor }[] = useMemo(
    () => [
      { label: 'In Line', value: waiting.length, icon: Users, color: 'blue' },
      { label: 'Now Serving', value: serving ? `#${serving.token}` : '—', icon: Play, color: 'green' },
      { label: 'Completed', value: done.length, icon: CheckCircle2, color: 'teal' },
      { label: 'Est. Wait', value: `${totalWait}m`, icon: Timer, color: 'orange' },
    ],
    [waiting.length, serving, done.length, totalWait],
  );

  const canManageQueue = entitlements.canUseBookingAndWhatsappCta;

  const activeSiteOptions = useMemo(() => {
    const opts: Array<{ id: string; label: string }> = [];
    if (profile?.id) opts.push({ id: profile.id, label: profile.business_name || 'Main Page' });
    for (const w of websites) {
      if (w.id !== profile?.id) opts.push({ id: w.id, label: w.name || w.slug });
    }
    return opts;
  }, [profile?.id, profile?.business_name, websites]);

  const handleServeNext = async () => {
    if (!profile || !canManageQueue) return;
    setActionError(null);
    const next = waiting[0];
    const currentServing = next
      ? scopedEntries.find((e) => e.status === 'serving' && e.profile_id === next.profile_id)
      : serving;
    try {
      if (currentServing) {
        await StorageService.updateQueueEntryAsync(currentServing.profile_id || profile.id, currentServing.id, 'done');
      }
      if (next) {
        await StorageService.updateQueueEntryAsync(next.profile_id || profile.id, next.id, 'serving');
      }
      const list = await StorageService.fetchQueueEntriesForTargets(targetIds);
      setEntries(list);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update queue.');
    }
  };

  const handleStatus = async (entryId: string, status: QueueEntry['status']) => {
    if (!profile || !canManageQueue) return;
    setActionError(null);
    const target = entries.find((e) => e.id === entryId);
    try {
      await StorageService.updateQueueEntryAsync(target?.profile_id || profile.id, entryId, status);
      const list = await StorageService.fetchQueueEntriesForTargets(targetIds);
      setEntries(list);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update queue entry.');
    }
  };

  if (!profile) {
    return (
      <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-5" role="status" aria-label="Loading queue">
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-5 flex items-center gap-3.5">
          <Skeleton className="w-12 h-12 rounded-2xl shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-6 w-52 rounded-lg" />
            <Skeleton className="h-3.5 w-72 max-w-full rounded-md" />
          </div>
        </div>
        <SkeletonStatGrid count={4} />
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <SkeletonListRows rows={4} withAvatar />
        </div>
      </div>
    );
  }

  if (!canManageQueue) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto w-full space-y-5">
        <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] flex items-center gap-3.5">
          <IosIcon icon={Ticket} color="green" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              Live Queue &amp; Booking
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
              Manage walk-in tokens and online customer bookings directly from your page.
            </p>
          </div>
        </div>
        <PlanFeatureLock
          title="Unlock Live Queue & Online Booking"
          description="Online booking, live queue tokens, and automated WhatsApp CTAs are included on the Pro plan."
          requiredPlan="pro"
          currentPlan={entitlements.planId}
          highlights={['Live Walk-In Tokens', 'Estimated Wait Time', 'WhatsApp Booking CTAs', 'One-Tap Serve Controls']}
        />
      </div>
    );
  }

  const queueOn =
    Boolean(profile.queue_enabled) ||
    profile.template_id === 'salon-pro' ||
    (profile.services?.length || 0) > 0 ||
    websites.some((w) => Boolean(w.content?.queue_enabled) || w.template_id === 'salon-pro');

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto w-full rounded-2xl bg-[#F2F2F7] space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Ticket} color="green" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Live Queue &amp; Chair Bookings
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                {queueOn
                  ? 'Customer bookings, photos, and live turn numbers sync here automatically.'
                  : 'Live queue is off. Apply the Salon template or enable Queue in My Page.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeSiteOptions.length > 1 && (
              <select
                aria-label="Filter queue by website"
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[#E5E5EA] bg-white text-[13px] font-medium text-[#1C1C1E] outline-none focus:border-[#007AFF]"
              >
                <option value="all">All Sites</option>
                {activeSiteOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => loadQueue(false)}
              className="p-2.5 rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
              aria-label="Refresh queue"
            >
              <RefreshCw className={`w-4 h-4 text-[#007AFF] ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleServeNext}
              disabled={!waiting.length}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-40 text-white text-[14px] font-semibold transition-colors"
            >
              <Play className="w-4 h-4 text-white" />
              Serve Next
            </button>
          </div>
        </div>
      </ScrollReveal>

      {actionError && (
        <div role="alert" className="rounded-xl border border-[#FF3B30]/30 bg-[#FFF5F5] px-4 py-2.5 text-[13px] font-medium text-[#C81E1E]">
          {actionError}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction="down"
            distance={28}
            delay={idx * 0.05}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className="p-4 rounded-2xl bg-white border border-[#E5E5EA] h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                  {label}
                </span>
                <IosIcon icon={icon} color={color} size="compact" />
              </div>
              <div className="mt-2 text-[24px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
                {value}
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Queue list */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        {scopedEntries.length === 0 ? (
          <div className="p-12 rounded-2xl border border-[#E5E5EA] bg-white text-center">
            <div className="flex justify-center mb-3">
              <IosIcon icon={ListOrdered} color="blue" size="feature" />
            </div>
            <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              No one in the queue yet
            </p>
            <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
              When customers book a service on your page, their name, phone, photo, and token appear here live.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
            <div className="divide-y divide-[#E5E5EA]">
              {scopedEntries.map((e) => {
                const lineIndex =
                  e.status === 'waiting' ? waiting.findIndex((w) => w.id === e.id) + 1 : null;
                const sourceName = siteNameById.get(e.profile_id);
                return (
                  <div
                    key={e.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 hover:bg-[#F9F9FB] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Token badge */}
                      <div
                        className={`w-12 h-12 shrink-0 flex flex-col items-center justify-center rounded-xl text-[14px] font-bold tabular-nums ${
                          e.status === 'serving'
                            ? 'bg-[#34C759] text-white'
                            : e.status === 'done' || e.status === 'skipped'
                              ? 'bg-[#F2F2F7] text-[#8E8E93]'
                              : 'bg-[#007AFF] text-white'
                        }`}
                      >
                        <span className="text-[9px] uppercase tracking-wider opacity-80">Tok</span>
                        #{e.token}
                      </div>

                      {/* Customer Uploaded Photo */}
                      {e.customer_photo && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoPreview({
                              src: e.customer_photo!,
                              name: e.customer_name,
                              service: e.service_name,
                              token: e.token,
                            })
                          }
                          className="w-12 h-12 rounded-xl overflow-hidden border border-[#E5E5EA] shrink-0 hover:opacity-85 transition-opacity"
                          title="View customer photo"
                        >
                          <img
                            src={e.customer_photo}
                            alt={e.customer_name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p
                            className={`text-[15px] font-semibold tracking-[-0.01em] truncate ${
                              e.status === 'done' || e.status === 'skipped'
                                ? 'text-[#8E8E93] line-through'
                                : 'text-[#1C1C1E]'
                            }`}
                          >
                            {e.customer_name}
                          </p>
                          {lineIndex !== null && (
                            <span className="text-[11px] font-bold text-[#007AFF] bg-[#007AFF]/10 px-2 py-0.5 rounded-md tabular-nums">
                              {lineIndex === 1 ? 'Next in Line' : `Turn #${lineIndex}`}
                            </span>
                          )}
                          {sourceName && activeSiteOptions.length > 1 && (
                            <span className="text-[11px] font-medium text-[#6B7280] bg-[#F2F2F7] px-2 py-0.5 rounded-md truncate max-w-[160px]">
                              {sourceName}
                            </span>
                          )}
                          {e.status === 'serving' && (
                            <span className="text-[11px] font-bold text-[#34C759] bg-[#34C759]/12 px-2 py-0.5 rounded-md">
                              In Chair Now
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-[#6B7280] truncate mt-0.5">
                          {e.service_name}
                          {typeof e.service_price === 'number' && e.service_price > 0
                            ? ` · ₹${e.service_price}`
                            : ''}
                          {e.service_minutes ? ` · ${e.service_minutes}m` : ''}
                          {e.customer_phone ? ` · ${e.customer_phone}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F2F2F7]">
                      <span
                        className={`inline-flex items-center gap-1 text-[12px] font-semibold capitalize ${statusStyles[e.status]}`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {e.status}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {e.customer_phone && (
                          <>
                            <a
                              href={`tel:${e.customer_phone.replace(/[^0-9+]/g, '')}`}
                              aria-label="Call customer"
                              className="w-8 h-8 rounded-lg border border-[#E5E5EA] flex items-center justify-center text-[#1C1C1E] hover:bg-[#F2F2F7]"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`https://wa.me/${e.customer_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                                `Hi ${e.customer_name}, your Token #${e.token} for ${e.service_name} at ${profile.business_name} is ready!`,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="WhatsApp customer"
                              className="w-8 h-8 rounded-lg bg-[#34C759]/12 text-[#34C759] flex items-center justify-center hover:bg-[#34C759]/20"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}

                        {e.status === 'waiting' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(e.id, 'serving')}
                            className="px-3.5 h-8 rounded-lg bg-[#34C759] hover:bg-[#2DB24D] text-white text-[13px] font-semibold transition-colors"
                          >
                            Serve
                          </button>
                        )}
                        {e.status === 'serving' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(e.id, 'done')}
                            className="px-3.5 h-8 rounded-lg bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors"
                          >
                            Done
                          </button>
                        )}
                        {e.status !== 'done' && e.status !== 'skipped' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(e.id, 'skipped')}
                            className="px-3 h-8 rounded-lg border border-[#E5E5EA] text-[#3C3C43] hover:bg-[#F2F2F7] text-[13px] font-medium transition-colors"
                          >
                            Skip
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </ScrollReveal>

      {/* Customer Photo Preview Lightbox */}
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
                <p className="text-sm font-bold text-[#1C1C1E] truncate">
                  Token #{photoPreview.token} · {photoPreview.name}
                </p>
                <p className="text-xs text-[#6B7280] truncate">{photoPreview.service}</p>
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

