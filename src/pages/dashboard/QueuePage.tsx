import React, { useEffect, useMemo, useState } from 'react';
import { Ticket, Play, CheckCircle2, Users, Clock, Timer, RefreshCw, ListOrdered } from 'lucide-react';
import { Profile, QueueEntry } from '../../types';
import { StorageService } from '../../lib/storage';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { Skeleton, SkeletonListRows, SkeletonStatGrid } from '../../components/common/Skeleton';

const statusStyles: Record<QueueEntry['status'], string> = {
  waiting: 'text-[#FF9500]',
  serving: 'text-[#34C759]',
  done: 'text-[#8E8E93]',
};

export const QueuePage: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [tick, setTick] = useState(0);
  const { entitlements } = usePlanEntitlements(profile?.plan);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const p = await StorageService.getCurrentUserProfile();
      if (!mounted || !p) return;
      setProfile(p);
      setEntries(StorageService.getQueueEntries(p.id));
    };
    load();
    const timer = setInterval(() => {
      load();
      setTick((t) => t + 1);
    }, 4000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [tick === 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const waiting = entries.filter((e) => e.status === 'waiting');
  const serving = entries.find((e) => e.status === 'serving');
  const done = entries.filter((e) => e.status === 'done');
  const totalWait = waiting.reduce((s, e) => s + e.service_minutes, 0);

  const stats: { label: string; value: string | number; icon: React.ElementType; color: IosIconColor }[] = useMemo(
    () => [
      { label: 'Waiting', value: waiting.length, icon: Users, color: 'blue' },
      { label: 'Now Serving', value: serving ? `#${serving.token}` : '—', icon: Play, color: 'green' },
      { label: 'Completed', value: done.length, icon: CheckCircle2, color: 'teal' },
      { label: 'Est. Wait', value: `${totalWait}m`, icon: Timer, color: 'orange' },
    ],
    [waiting.length, serving, done.length, totalWait]
  );

  const handleServeNext = () => {
    if (!profile || !entitlements.canUseBookingAndWhatsappCta) return;
    StorageService.serveNextInQueue(profile.id);
    setEntries(StorageService.getQueueEntries(profile.id));
  };

  const handleStatus = (entryId: string, status: QueueEntry['status']) => {
    if (!profile || !entitlements.canUseBookingAndWhatsappCta) return;
    StorageService.updateQueueEntry(profile.id, entryId, status);
    setEntries(StorageService.getQueueEntries(profile.id));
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

  if (!entitlements.canUseBookingAndWhatsappCta) {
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

  const queueOn = profile.queue_enabled && (profile.services?.length || 0) > 0;

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto w-full rounded-2xl bg-[#F2F2F7] space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Ticket} color="green" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Live Queue
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                {queueOn
                  ? 'Customers join from your public page — serve them in order.'
                  : 'Live queue is off. Apply an industry template to enable it.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEntries(StorageService.getQueueEntries(profile.id))}
              className="p-2.5 rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
              aria-label="Refresh queue"
            >
              <RefreshCw className="w-4 h-4 text-[#007AFF]" />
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
        {entries.length === 0 ? (
          <div className="p-12 rounded-2xl border border-[#E5E5EA] bg-white text-center">
            <div className="flex justify-center mb-3">
              <IosIcon icon={ListOrdered} color="blue" size="feature" />
            </div>
            <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              No one in the queue yet
            </p>
            <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
              When customers tap “Join Queue” on your page, their tokens appear here live.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <div className="divide-y divide-[#E5E5EA]">
            {entries.map((e) => (
              <div key={e.id} className="p-4 flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 shrink-0 flex flex-col items-center justify-center rounded-xl text-[14px] font-bold tabular-nums ${
                    e.status === 'serving'
                      ? 'bg-[#34C759] text-white'
                      : e.status === 'done'
                      ? 'bg-[#F2F2F7] text-[#8E8E93]'
                      : 'bg-[#007AFF] text-white'
                  }`}
                >
                  <span className="text-[9px] uppercase tracking-wider opacity-80">Tok</span>
                  #{e.token}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-[15px] font-semibold tracking-[-0.01em] truncate ${e.status === 'done' ? 'text-[#8E8E93] line-through' : 'text-[#1C1C1E]'}`}>
                    {e.customer_name}
                  </p>
                  <p className="text-[13px] text-[#6B7280] truncate">
                    {e.service_name}
                    {e.customer_phone ? ` · ${e.customer_phone}` : ''}
                  </p>
                </div>
                <span className={`hidden sm:inline-flex items-center gap-1 text-[13px] font-semibold capitalize ${statusStyles[e.status]}`}>
                  <Clock className="w-3.5 h-3.5" />
                  {e.status}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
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
                  {e.status !== 'done' && (
                    <button
                      type="button"
                      onClick={() => handleStatus(e.id, 'done')}
                      className="px-3 h-8 rounded-lg border border-[#E5E5EA] text-[#3C3C43] hover:bg-[#F2F2F7] text-[13px] font-medium transition-colors"
                    >
                      Skip
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          </div>
        )}
      </ScrollReveal>
    </div>
  );
};
