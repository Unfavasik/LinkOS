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
import { Heading } from '@astryxdesign/core/Heading';
import { Profile, QueueEntry } from '../../types';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites, type WebsiteRecord } from '../../lib/websites';
import { collectOwnedTargetIds } from '../../lib/orderScope';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { Skeleton, SkeletonListRows, SkeletonStatGrid } from '../../components/common/Skeleton';
import { triggerHaptic } from '../../lib/haptics';

const statusStyles: Record<QueueEntry['status'], string> = {
  waiting: 'text-[#FF9500] dark:text-[#FF9F0A]',
  serving: 'text-[#34C759] dark:text-[#30D158]',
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
    triggerHaptic('success');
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
    triggerHaptic(status === 'skipped' ? 'warning' : 'selection');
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
      <div className="max-w-6xl space-y-5" role="status" aria-label="Loading queue">
        <div className="d21-settings-card rounded-[20px] bg-white dark:bg-[#141416] p-5 flex items-center gap-3.5">
          <Skeleton className="w-12 h-12 rounded-[14px] shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-6 w-52 rounded-lg" />
            <Skeleton className="h-3.5 w-72 max-w-full rounded-md" />
          </div>
        </div>
        <SkeletonStatGrid count={4} />
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
          <SkeletonListRows rows={4} withAvatar />
        </div>
      </div>
    );
  }

  if (!canManageQueue) {
    return (
      <div className="max-w-4xl space-y-5">
        <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[20px] flex items-center gap-3.5">
          <IosIcon icon={Ticket} color="green" size="feature" />
          <div>
            <Heading
              level={1}
              className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
            >
              Live Queue &amp; Booking
            </Heading>
            <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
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
    <div className="max-w-6xl space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="d21-settings-card flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Ticket} color="green" size="feature" />
            <div>
              <Heading
                level={1}
                className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
              >
                Live Queue &amp; Chair Bookings
              </Heading>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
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
                onChange={(e) => {
                  triggerHaptic('selection');
                  setSelectedSiteId(e.target.value);
                }}
                className="h-10 px-3 rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] text-[13px] font-medium text-[#17181c] dark:text-white outline-none focus:border-[#007AFF] cursor-pointer"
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
              onClick={() => {
                triggerHaptic('selection');
                void loadQueue(false);
              }}
              className="p-2.5 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
              aria-label="Refresh queue"
            >
              <RefreshCw className={`w-4 h-4 text-[#007AFF] dark:text-[#0A84FF] ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleServeNext}
              disabled={!waiting.length}
              className="d21-btn-primary inline-flex items-center gap-2 px-4 h-10 rounded-[12px] disabled:opacity-40 text-white text-[13.5px] font-semibold cursor-pointer"
            >
              <Play className="w-4 h-4 text-white" />
              Serve Next
            </button>
          </div>
        </div>
      </ScrollReveal>

      {actionError && (
        <div role="alert" className="rounded-[14px] border border-[#FF3B30]/30 bg-[#FFF5F5] dark:bg-[#2C1416] px-4 py-2.5 text-[13px] font-medium text-[#C81E1E] dark:text-[#FCA5A5]">
          {actionError}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {stats.map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction="down"
            distance={28}
            delay={idx * 0.05}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className="d21-settings-card p-4 rounded-[18px] bg-white dark:bg-[#141416] h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">
                  {label}
                </span>
                <IosIcon icon={icon} color={color} size="compact" />
              </div>
              <div className="d21-display mt-2 text-[24px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white tabular-nums">
                {value}
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Queue list */}
      <ScrollReveal direction="down" distance={32} delay={0.08} amount={0.05} margin="0px 0px 0px 0px">
        {scopedEntries.length === 0 ? (
          <div className="d21-settings-card p-12 rounded-[18px] bg-white dark:bg-[#141416] text-center">
            <div className="flex justify-center mb-3">
              <IosIcon icon={ListOrdered} color="blue" size="feature" />
            </div>
            <p className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
              No one in the queue yet
            </p>
            <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-1 leading-[1.45]">
              When customers book a service on your page, their name, phone, photo, and token appear here live.
            </p>
          </div>
        ) : (
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
            <div>
              {scopedEntries.map((e, idx) => {
                const lineIndex =
                  e.status === 'waiting' ? waiting.findIndex((w) => w.id === e.id) + 1 : null;
                const sourceName = siteNameById.get(e.profile_id);
                return (
                  <div
                    key={e.id}
                    className="relative p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-3.5 hover:bg-[#f7f8fa]/70 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Token badge */}
                      <div
                        className={`w-12 h-12 shrink-0 flex flex-col items-center justify-center rounded-[12px] text-[14px] font-bold tabular-nums ${
                          e.status === 'serving'
                            ? 'bg-[#34C759] text-white'
                            : e.status === 'done' || e.status === 'skipped'
                              ? 'bg-[#f7f8fa] dark:bg-white/[0.08] text-[#8e8e93]'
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
                          onClick={() => {
                            triggerHaptic('selection');
                            setPhotoPreview({
                              src: e.customer_photo!,
                              name: e.customer_name,
                              service: e.service_name,
                              token: e.token,
                            });
                          }}
                          className="w-12 h-12 rounded-[12px] overflow-hidden border border-[#e5e8ed] dark:border-white/[0.1] shrink-0 hover:opacity-85 transition-opacity cursor-pointer"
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
                            className={`d21-display text-[15px] font-semibold tracking-[-0.015em] truncate ${
                              e.status === 'done' || e.status === 'skipped'
                                ? 'text-[#8e8e93] line-through'
                                : 'text-[#17181c] dark:text-white'
                            }`}
                          >
                            {e.customer_name}
                          </p>
                          {lineIndex !== null && (
                            <span className="text-[11px] font-bold text-[#007AFF] dark:text-[#0A84FF] bg-[#007AFF]/10 dark:bg-[#0A84FF]/15 px-2 py-0.5 rounded-[7px] tabular-nums">
                              {lineIndex === 1 ? 'Next in Line' : `Turn #${lineIndex}`}
                            </span>
                          )}
                          {sourceName && activeSiteOptions.length > 1 && (
                            <span className="text-[11px] font-medium text-[#646b78] dark:text-[#8e8e93] bg-[#f7f8fa] dark:bg-white/[0.06] px-2 py-0.5 rounded-[7px] truncate max-w-[160px]">
                              {sourceName}
                            </span>
                          )}
                          {e.status === 'serving' && (
                            <span className="text-[11px] font-bold text-[#34C759] dark:text-[#30D158] bg-[#34C759]/12 px-2 py-0.5 rounded-[7px]">
                              In Chair Now
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5">
                          {e.service_name}
                          {typeof e.service_price === 'number' && e.service_price > 0
                            ? ` · ₹${e.service_price}`
                            : ''}
                          {e.service_minutes ? ` · ${e.service_minutes}m` : ''}
                          {e.customer_phone ? ` · ${e.customer_phone}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#e5e8ed] dark:border-white/[0.07]">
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
                              onClick={() => triggerHaptic('selection')}
                              className="w-8 h-8 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.08] flex items-center justify-center text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] transition-colors"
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
                              onClick={() => triggerHaptic('selection')}
                              className="w-8 h-8 rounded-[10px] bg-[#34C759]/12 text-[#34C759] dark:text-[#30D158] flex items-center justify-center hover:bg-[#34C759]/20 transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}

                        {e.status === 'waiting' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(e.id, 'serving')}
                            className="px-3.5 h-8 rounded-[10px] bg-[#34C759] hover:bg-[#2DB24D] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                          >
                            Serve
                          </button>
                        )}
                        {e.status === 'serving' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(e.id, 'done')}
                            className="d21-btn-primary px-3.5 h-8 rounded-[10px] text-white text-[13px] font-semibold cursor-pointer"
                          >
                            Done
                          </button>
                        )}
                        {e.status !== 'done' && e.status !== 'skipped' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(e.id, 'skipped')}
                            className="px-3 h-8 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.08] text-[#454a54] dark:text-[#d4d4d8] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium transition-colors cursor-pointer"
                          >
                            Skip
                          </button>
                        )}
                      </div>
                    </div>

                    {idx < scopedEntries.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 left-[76px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                      />
                    )}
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
            className="d21-settings-card ios-modal-solid bg-white dark:bg-[#141416] rounded-[22px] overflow-hidden max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e8ed] dark:border-white/[0.08]">
              <div className="min-w-0">
                <p className="d21-display text-sm font-bold text-[#17181c] dark:text-white truncate">
                  Token #{photoPreview.token} · {photoPreview.name}
                </p>
                <p className="text-xs text-[#646b78] dark:text-[#8e8e93] truncate">{photoPreview.service}</p>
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

