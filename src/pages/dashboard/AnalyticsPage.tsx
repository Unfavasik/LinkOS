import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import useSWR from 'swr';
import {
  Eye,
  MessageCircle,
  Phone,
  Navigation,
  Package,
  QrCode,
  TrendingUp,
  Smartphone,
  Monitor,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { Heading } from '@astryxdesign/core/Heading';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { collectOwnedTargetIds } from '../../lib/orderScope';
import { Profile, AnalyticsEvent } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { SkeletonAnalyticsDashboard } from '../../components/common/Skeleton';
import { displaySlugUrl } from '../../lib/siteConfig';
import { triggerHaptic } from '../../lib/haptics';

type TimeRange = '7d' | '30d' | 'all';

const RANGE_SUBTITLES: Record<TimeRange, string> = {
  '7d': 'Daily visitor volume and lead actions over the past 7 days',
  '30d': 'Weekly activity across the last 30 days',
  all: 'Recorded activity across all time',
};

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function isActionEvent(type: AnalyticsEvent['event_type']): boolean {
  return (
    type === 'whatsapp_click' ||
    type === 'call_click' ||
    type === 'directions_click' ||
    type === 'product_click' ||
    type === 'link_click'
  );
}

function buildSeries(
  events: AnalyticsEvent[],
  range: TimeRange,
  nowMs: number,
): Array<{ label: string; views: number; clicks: number }> {
  if (range === '7d') {
    const buckets: Array<{ label: string; start: number; end: number; views: number; clicks: number }> = [];
    const todayStart = new Date(nowMs);
    todayStart.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) {
      const start = todayStart.getTime() - i * DAY_MS;
      const d = new Date(start);
      buckets.push({
        label: WEEKDAYS[d.getDay()],
        start,
        end: start + DAY_MS,
        views: 0,
        clicks: 0,
      });
    }
    for (const ev of events) {
      const ts = Date.parse(ev.created_at);
      if (!Number.isFinite(ts)) continue;
      const bucket = buckets.find((b) => ts >= b.start && ts < b.end);
      if (!bucket) continue;
      if (ev.event_type === 'page_view' || ev.event_type === 'qr_visit') bucket.views++;
      else if (isActionEvent(ev.event_type)) bucket.clicks++;
    }
    return buckets.map(({ label, views, clicks }) => ({ label, views, clicks }));
  }

  if (range === '30d') {
    const buckets: Array<{ label: string; start: number; end: number; views: number; clicks: number }> = [];
    const endDay = new Date(nowMs);
    endDay.setHours(23, 59, 59, 999);
    const windowStart = endDay.getTime() - 28 * DAY_MS + 1;
    for (let w = 0; w < 4; w++) {
      const start = windowStart + w * 7 * DAY_MS;
      buckets.push({
        label: `Wk ${w + 1}`,
        start,
        end: start + 7 * DAY_MS,
        views: 0,
        clicks: 0,
      });
    }
    for (const ev of events) {
      const ts = Date.parse(ev.created_at);
      if (!Number.isFinite(ts)) continue;
      const bucket = buckets.find((b) => ts >= b.start && ts < b.end);
      if (!bucket) continue;
      if (ev.event_type === 'page_view' || ev.event_type === 'qr_visit') bucket.views++;
      else if (isActionEvent(ev.event_type)) bucket.clicks++;
    }
    return buckets.map(({ label, views, clicks }) => ({ label, views, clicks }));
  }

  // 'all' — group by calendar month across the last 6 months (or months present in events)
  const monthMap = new Map<string, { sortKey: number; label: string; views: number; clicks: number }>();
  const current = new Date(nowMs);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(current.getFullYear(), current.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthMap.set(key, { sortKey: d.getTime(), label: MONTHS[d.getMonth()], views: 0, clicks: 0 });
  }
  for (const ev of events) {
    const ts = Date.parse(ev.created_at);
    if (!Number.isFinite(ts)) continue;
    const d = new Date(ts);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const existing = monthMap.get(key);
    const entry =
      existing ||
      {
        sortKey: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
        label: `${MONTHS[d.getMonth()]} '${String(d.getFullYear()).slice(-2)}`,
        views: 0,
        clicks: 0,
      };
    if (ev.event_type === 'page_view' || ev.event_type === 'qr_visit') entry.views++;
    else if (isActionEvent(ev.event_type)) entry.clicks++;
    monthMap.set(key, entry);
  }
  return Array.from(monthMap.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-6)
    .map(({ label, views, clicks }) => ({ label, views, clicks }));
}

export const AnalyticsPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const { data: websites = [] } = useSWR('my-websites', fetchMyWebsites);
  const { entitlements } = usePlanEntitlements(profile);
  const [allEvents, setAllEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');

  const targetIds = useMemo(
    () => collectOwnedTargetIds(profile?.id, websites),
    [profile?.id, websites],
  );
  const targetIdsKey = targetIds.join('|');

  useEffect(() => {
    let alive = true;
    async function load() {
      if (targetIds.length === 0 || !entitlements.canUseAnalytics) {
        if (alive) {
          setAllEvents([]);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const results = await Promise.all(
          targetIds.map((id) => StorageService.getAnalytics(id).catch(() => null)),
        );
        if (!alive) return;
        const byId = new Map<string, AnalyticsEvent>();
        for (const res of results) {
          if (!res?.events) continue;
          for (const ev of res.events) {
            if (!byId.has(ev.id)) byId.set(ev.id, ev);
          }
        }
        setAllEvents(Array.from(byId.values()));
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [targetIdsKey, entitlements.canUseAnalytics]); // eslint-disable-line react-hooks/exhaustive-deps

  const nowMs = Date.now();
  const filteredEvents = useMemo(() => {
    if (timeRange === 'all') return allEvents;
    const days = timeRange === '7d' ? 7 : 30;
    const cutoff = nowMs - days * DAY_MS;
    return allEvents.filter((ev) => {
      const ts = Date.parse(ev.created_at);
      return Number.isFinite(ts) && ts >= cutoff;
    });
  }, [allEvents, timeRange, nowMs]);

  const metrics = useMemo(() => {
    let totalViews = 0;
    let whatsappClicks = 0;
    let callClicks = 0;
    let directionClicks = 0;
    let productClicks = 0;
    let linkClicks = 0;
    let qrVisits = 0;
    let mobileCount = 0;
    let desktopCount = 0;
    const visitorKeys = new Set<string>();

    for (const ev of filteredEvents) {
      switch (ev.event_type) {
        case 'page_view':
          totalViews++;
          break;
        case 'whatsapp_click':
          whatsappClicks++;
          break;
        case 'call_click':
          callClicks++;
          break;
        case 'directions_click':
          directionClicks++;
          break;
        case 'product_click':
          productClicks++;
          break;
        case 'link_click':
          linkClicks++;
          break;
        case 'qr_visit':
          qrVisits++;
          break;
      }
      const meta = (ev.metadata || {}) as Record<string, unknown>;
      const visitorId = meta.visitor_id ?? meta.session_id;
      if (typeof visitorId === 'string' && visitorId.trim()) {
        visitorKeys.add(visitorId.trim());
      }
      const dev = String(meta.device || '').toLowerCase();
      const ua = String(meta.user_agent || meta.userAgent || '').toLowerCase();
      if (dev === 'mobile' || dev === 'tablet' || /android|iphone|ipad|mobile/.test(ua)) {
        mobileCount++;
      } else if (dev === 'desktop' || ua.length > 0) {
        desktopCount++;
      }
    }

    const totalActions = whatsappClicks + callClicks + directionClicks + productClicks + linkClicks;
    const conversionRate = totalViews > 0 ? ((totalActions / totalViews) * 100).toFixed(1) : '0.0';
    const trackedDeviceTotal = mobileCount + desktopCount;

    return {
      totalViews,
      uniqueVisitors: visitorKeys.size > 0 ? visitorKeys.size : null,
      whatsappClicks,
      callClicks,
      directionClicks,
      productClicks,
      linkClicks,
      qrVisits,
      totalActions,
      conversionRate,
      mobilePct: trackedDeviceTotal > 0 ? ((mobileCount / trackedDeviceTotal) * 100).toFixed(1) : null,
      desktopPct: trackedDeviceTotal > 0 ? ((desktopCount / trackedDeviceTotal) * 100).toFixed(1) : null,
    };
  }, [filteredEvents]);

  const seriesData = useMemo(
    () => buildSeries(filteredEvents, timeRange, nowMs),
    [filteredEvents, timeRange, nowMs],
  );

  if (!entitlements.canUseAnalytics) {
    return (
      <div className="space-y-5 max-w-4xl">
        <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[20px] flex items-center gap-3.5">
          <IosIcon icon={BarChart3} color="orange" size="feature" />
          <div>
            <Heading
              level={1}
              className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
            >
              Traffic &amp; Lead Analytics
            </Heading>
            <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
              Track page views, QR scans, calls, and WhatsApp inquiries.
            </p>
          </div>
        </div>
        <PlanFeatureLock
          title="Unlock Traffic & Lead Analytics"
          description="Basic analytics is included starting on the Starter plan so you can see visitor trends, QR scans, and customer action clicks."
          requiredPlan="starter"
          currentPlan={entitlements.planId}
          highlights={['Page Views & QR Scans', 'Action Clicks', 'Channel Breakdown', 'Time Range Filters']}
        />
      </div>
    );
  }

  const maxDailyViews = Math.max(1, ...seriesData.map((d) => d.views));
  const maxDailyClicks = Math.max(1, ...seriesData.map((d) => d.clicks));
  const hasAnySeriesActivity = seriesData.some((d) => d.views > 0 || d.clicks > 0);
  const pct = (value: number) =>
    metrics.totalActions > 0 ? Math.round((value / metrics.totalActions) * 100) : 0;

  return (
    <div className="max-w-6xl space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="d21-settings-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={BarChart3} color="orange" size="feature" />
            <div>
              <Heading
                level={1}
                className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
              >
                Traffic &amp; Lead Analytics
              </Heading>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
                Real event counts across your Linkos page, QR scans, and customer actions.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <SegmentedControl
              label="Analytics time range"
              size="sm"
              value={timeRange}
              onChange={(val) => {
                triggerHaptic('selection');
                setTimeRange(val as TimeRange);
              }}
            >
              <SegmentedControlItem value="7d" label="7 Days" />
              <SegmentedControlItem value="30d" label="30 Days" />
              <SegmentedControlItem value="all" label="All Time" />
            </SegmentedControl>
          </div>
        </div>
      </ScrollReveal>

      {loading ? (
        <SkeletonAnalyticsDashboard />
      ) : (
        <>
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <ScrollReveal direction="left" distance={30} delay={0} amount={0.12}>
              <div className="d21-settings-card bg-white dark:bg-[#141416] p-4 sm:p-5 rounded-[18px] h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">Page Views</span>
                  <IosIcon icon={Eye} color="blue" size="row" />
                </div>
                <div className="d21-display text-[26px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white mt-2 tabular-nums">
                  {metrics.totalViews.toLocaleString()}
                </div>
                <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 tabular-nums">
                  {metrics.uniqueVisitors !== null
                    ? `${metrics.uniqueVisitors.toLocaleString()} unique visitors`
                    : 'Recorded views in range'}
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="down" distance={30} delay={0.05} amount={0.12}>
              <div className="d21-settings-card bg-white dark:bg-[#141416] p-4 sm:p-5 rounded-[18px] h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">Conversion</span>
                  <IosIcon icon={TrendingUp} color="orange" size="row" />
                </div>
                <div className="d21-display text-[26px] font-bold tracking-[-0.025em] text-[#34C759] dark:text-[#30D158] mt-2 tabular-nums">
                  {metrics.conversionRate}%
                </div>
                <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 tabular-nums">
                  {metrics.totalActions.toLocaleString()} recorded actions
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="down" distance={30} delay={0.1} amount={0.12}>
              <div className="d21-settings-card bg-white dark:bg-[#141416] p-4 sm:p-5 rounded-[18px] h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">WhatsApp Leads</span>
                  <IosIcon icon={MessageCircle} color="green" size="row" />
                </div>
                <div className="d21-display text-[26px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white mt-2 tabular-nums">
                  {metrics.whatsappClicks.toLocaleString()}
                </div>
                <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5">Direct inquiries</div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right" distance={30} delay={0.15} amount={0.12}>
              <div className="d21-settings-card bg-white dark:bg-[#141416] p-4 sm:p-5 rounded-[18px] h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">QR Scans</span>
                  <IosIcon icon={QrCode} color="teal" size="row" />
                </div>
                <div className="d21-display text-[26px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white mt-2 tabular-nums">
                  {metrics.qrVisits.toLocaleString()}
                </div>
                <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5">Standee traffic</div>
              </div>
            </ScrollReveal>
          </div>

          {/* Traffic Trend Chart */}
          <ScrollReveal direction="down" distance={34} amount={0.12}>
            <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 sm:p-6 rounded-[18px]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                    Traffic &amp; Action Activity
                  </h2>
                  <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">{RANGE_SUBTITLES[timeRange]}</p>
                </div>
                <div className="flex items-center gap-4 text-[13px]">
                  <span className="flex items-center gap-1.5 text-[#454a54] dark:text-[#d4d4d8] font-medium">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#007AFF]" />
                    Page Views
                  </span>
                  <span className="flex items-center gap-1.5 text-[#454a54] dark:text-[#d4d4d8] font-medium">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#34C759]" />
                    Direct Actions
                  </span>
                </div>
              </div>

              {!hasAnySeriesActivity ? (
                <div className="h-52 flex flex-col items-center justify-center rounded-[14px] bg-[#f7f8fa] dark:bg-white/[0.03] border border-dashed border-[#e5e8ed] dark:border-white/[0.12] text-center px-4">
                  <BarChart3 className="w-7 h-7 text-[#9aa1ad] dark:text-[#636366] mb-2" />
                  <p className="d21-display text-[14px] font-semibold text-[#17181c] dark:text-white">No events recorded in this period</p>
                  <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 max-w-sm">
                    Share your Linkos page or QR code to start recording real views and clicks.
                  </p>
                </div>
              ) : (
                <div className="h-52 flex items-end justify-between gap-2 sm:gap-6 pt-6 border-b border-[#e5e8ed] dark:border-white/[0.08]">
                  {seriesData.map((item) => {
                    const viewHeightPercent = item.views > 0 ? Math.max(8, (item.views / maxDailyViews) * 100) : 0;
                    const clickHeightPercent = item.clicks > 0 ? Math.max(8, (item.clicks / maxDailyClicks) * 78) : 0;
                    return (
                      <div key={item.label} className="flex-1 flex flex-col items-center h-full justify-end group">
                        <div className="w-full max-w-[46px] flex items-end justify-center gap-1 h-full">
                          <div
                            className="w-1/2 bg-[#007AFF] hover:bg-[#0066D6] rounded-t-md transition-[height,background-color] duration-300 relative group"
                            style={{ height: `${viewHeightPercent}%` }}
                          >
                            {item.views > 0 && (
                              <div className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-[#17181c] dark:bg-[#2c2c2e] text-white text-[11px] font-medium py-0.5 px-1.5 rounded-md pointer-events-none whitespace-nowrap transition-opacity tabular-nums">
                                {item.views.toLocaleString()}
                              </div>
                            )}
                          </div>
                          <div
                            className="w-1/2 bg-[#34C759] hover:bg-[#28A745] rounded-t-md transition-[height,background-color] duration-300 relative group"
                            style={{ height: `${clickHeightPercent}%` }}
                          >
                            {item.clicks > 0 && (
                              <div className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-[#17181c] dark:bg-[#2c2c2e] text-white text-[11px] font-medium py-0.5 px-1.5 rounded-md pointer-events-none whitespace-nowrap transition-opacity tabular-nums">
                                {item.clicks.toLocaleString()}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] mt-2">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollReveal>

          {/* Channel Breakdown & Device Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Actions Breakdown */}
            <ScrollReveal direction="left" distance={34} amount={0.1} margin="0px 0px 0px 0px">
              <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[18px] h-full">
                <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white mb-4">
                  Lead Generation by Channel
                </h2>
                {metrics.totalActions === 0 ? (
                  <div className="py-10 text-center text-[13px] text-[#646b78] dark:text-[#8e8e93]">
                    No channel actions recorded in this period yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[
                      {
                        label: 'WhatsApp Inquiries',
                        count: metrics.whatsappClicks,
                        share: pct(metrics.whatsappClicks),
                        icon: MessageCircle,
                        color: 'green' as const,
                        bar: 'bg-[#34C759]',
                      },
                      {
                        label: 'Product Catalog Clicks',
                        count: metrics.productClicks,
                        share: pct(metrics.productClicks),
                        icon: Package,
                        color: 'purple' as const,
                        bar: 'bg-[#AF52DE]',
                      },
                      {
                        label: 'Direct Phone Calls',
                        count: metrics.callClicks,
                        share: pct(metrics.callClicks),
                        icon: Phone,
                        color: 'blue' as const,
                        bar: 'bg-[#007AFF]',
                      },
                      {
                        label: 'Google Maps Directions',
                        count: metrics.directionClicks,
                        share: pct(metrics.directionClicks),
                        icon: Navigation,
                        color: 'orange' as const,
                        bar: 'bg-[#FF9500]',
                      },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="flex justify-between items-center text-[14px] mb-1.5">
                          <span className="flex items-center gap-2.5 text-[#17181c] dark:text-white font-medium">
                            <IosIcon icon={row.icon} color={row.color} size="compact" />
                            {row.label}
                          </span>
                          <span className="text-[#17181c] dark:text-white font-semibold tabular-nums">
                            {row.count.toLocaleString()} ({row.share}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#f7f8fa] dark:bg-white/[0.08] rounded-full overflow-hidden">
                          <div className={`h-full ${row.bar} rounded-full transition-[width] duration-300`} style={{ width: `${row.share}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </ScrollReveal>

            {/* Devices */}
            <ScrollReveal direction="right" distance={34} delay={0.06} amount={0.1} margin="0px 0px 0px 0px">
              <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[18px] flex flex-col justify-between gap-4 h-full">
                <div>
                  <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white mb-4">
                    Device Demographics
                  </h2>
                  {metrics.mobilePct === null || metrics.desktopPct === null ? (
                    <div className="rounded-[14px] border border-dashed border-[#e5e8ed] dark:border-white/[0.12] bg-[#f7f8fa] dark:bg-white/[0.03] p-6 text-center">
                      <p className="d21-display text-[14px] font-semibold text-[#17181c] dark:text-white">
                        Device breakdown not recorded yet
                      </p>
                      <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-1">
                        Events recorded without device metadata are shown as uncategorized rather than estimated.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-[#e5e8ed] dark:border-white/[0.08] overflow-hidden">
                      <div className="relative flex items-center justify-between p-3.5 bg-white dark:bg-[#1c1c1e]">
                        <div className="flex items-center gap-3">
                          <IosIcon icon={Smartphone} color="blue" size="row" />
                          <div>
                            <div className="text-[14px] font-semibold text-[#17181c] dark:text-white">Mobile &amp; Tablet</div>
                            <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">Android, iOS, mobile webviews</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[15px] font-bold text-[#17181c] dark:text-white tabular-nums">{metrics.mobilePct}%</div>
                        </div>
                        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 left-[56px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]" />
                      </div>

                      <div className="flex items-center justify-between p-3.5 bg-white dark:bg-[#1c1c1e]">
                        <div className="flex items-center gap-3">
                          <IosIcon icon={Monitor} color="gray" size="row" />
                          <div>
                            <div className="text-[14px] font-semibold text-[#17181c] dark:text-white">Desktop</div>
                            <div className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">Desktop browsers</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[15px] font-bold text-[#17181c] dark:text-white tabular-nums">{metrics.desktopPct}%</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <HairlineAccent
                  figure="plot"
                  surface="muted"
                  showReadout
                  caption="Activity overview"
                  label="Analytics activity plot"
                  className="rounded-[14px] border border-[#e5e8ed] dark:border-white/[0.08] p-3"
                />

                <div className="p-3.5 rounded-[14px] bg-[#f7f8fa] dark:bg-white/[0.05] border border-[#e5e8ed] dark:border-white/[0.08] text-[#454a54] dark:text-[#d4d4d8] text-[13px] flex items-center gap-2.5">
                  <IosIcon icon={CheckCircle2} color="green" size="compact" />
                  <span>
                    {profile?.username
                      ? `Mobile optimization is active on ${displaySlugUrl(profile.username)}.`
                      : 'Set a public page address to start tracking visits.'}
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </>
      )}
    </div>
  );
};
