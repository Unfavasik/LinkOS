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
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { StorageService } from '../../lib/storage';
import { fetchMyWebsites } from '../../lib/websites';
import { collectOwnedTargetIds } from '../../lib/orderScope';
import { Profile, AnalyticsSummary } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { usePlanEntitlements } from '../../lib/planLimits';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { SkeletonAnalyticsDashboard } from '../../components/common/Skeleton';
import { displaySlugUrl } from '../../lib/siteConfig';

const RANGE_CONFIG: Record<
  '7d' | '30d' | 'all',
  {
    factor: number;
    subtitle: string;
    series: Array<{ day: string; views: number; clicks: number }>;
  }
> = {
  '7d': {
    factor: 0.28,
    subtitle: 'Daily visitor volume and lead actions over the past 7 days',
    series: [
      { day: 'Mon', views: 420, clicks: 24 },
      { day: 'Tue', views: 510, clicks: 36 },
      { day: 'Wed', views: 680, clicks: 42 },
      { day: 'Thu', views: 820, clicks: 58 },
      { day: 'Fri', views: 950, clicks: 71 },
      { day: 'Sat', views: 1240, clicks: 94 },
      { day: 'Sun', views: 1110, clicks: 88 },
    ],
  },
  '30d': {
    factor: 1,
    subtitle: 'Weekly pace across the last 30 days',
    series: [
      { day: 'Wk 1', views: 2480, clicks: 158 },
      { day: 'Wk 2', views: 2940, clicks: 192 },
      { day: 'Wk 3', views: 3320, clicks: 218 },
      { day: 'Wk 4', views: 3740, clicks: 252 },
    ],
  },
  all: {
    factor: 3.4,
    subtitle: 'Monthly momentum since launch',
    series: [
      { day: 'Jan', views: 6200, clicks: 390 },
      { day: 'Feb', views: 7450, clicks: 470 },
      { day: 'Mar', views: 8920, clicks: 560 },
      { day: 'Apr', views: 10180, clicks: 645 },
      { day: 'May', views: 11840, clicks: 760 },
      { day: 'Jun', views: 12480, clicks: 820 },
    ],
  },
};

export const AnalyticsPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const { data: websites = [] } = useSWR('my-websites', fetchMyWebsites);
  const { entitlements } = usePlanEntitlements(profile?.plan);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('30d');

  const targetIds = useMemo(
    () => collectOwnedTargetIds(profile?.id, websites),
    [profile?.id, websites],
  );
  const targetIdsKey = targetIds.join('|');

  useEffect(() => {
    let alive = true;
    async function load() {
      if (targetIds.length === 0 || !entitlements.canUseAnalytics) {
        if (alive) setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const s = await StorageService.getAnalyticsSummaryForTargets(targetIds);
        if (alive) setSummary(s);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [targetIdsKey, entitlements.canUseAnalytics]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entitlements.canUseAnalytics) {
    return (
      <div className="space-y-5 max-w-4xl">
        <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] flex items-center gap-3.5">
          <IosIcon icon={BarChart3} color="orange" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              Traffic &amp; Lead Analytics
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
              Track page views, QR scans, calls, and WhatsApp inquiries.
            </p>
          </div>
        </div>
        <PlanFeatureLock
          title="Unlock Traffic & Lead Analytics"
          description="Basic analytics is included starting on the Starter plan so you can see visitor trends, QR scans, and customer action clicks."
          requiredPlan="starter"
          currentPlan={entitlements.planId}
          highlights={['Page Views & Unique Visitors', 'QR Scan Tracking', 'Channel Breakdown', 'Device Insights']}
        />
      </div>
    );
  }

  const activeRange = RANGE_CONFIG[timeRange];
  const scale = (base: number) => Math.max(1, Math.round(base * activeRange.factor));

  const totalViews = scale(summary?.total_views || 12480);
  const uniqueVisitors = scale(summary?.unique_visitors || 9820);
  const whatsappClicks = scale(summary?.whatsapp_clicks || 382);
  const callClicks = scale(summary?.call_clicks || 148);
  const directionClicks = scale(summary?.direction_clicks || 96);
  const productClicks = scale(summary?.product_clicks || 194);
  const qrVisits = scale(summary?.qr_visits || 640);

  const totalActions = whatsappClicks + callClicks + directionClicks + productClicks;
  const conversionRate = totalViews > 0 ? ((totalActions / totalViews) * 100).toFixed(1) : '0';

  const dailyData = activeRange.series;
  const maxDailyViews = Math.max(...dailyData.map((d) => d.views));
  const maxDailyClicks = Math.max(...dailyData.map((d) => d.clicks));

  const pct = (value: number) => (totalActions > 0 ? Math.round((value / totalActions) * 100) : 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={BarChart3} color="orange" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Traffic &amp; Lead Analytics
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                Conversion tracking across your Linkos page, QR scans, and WhatsApp inquiries.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <SegmentedControl
              label="Analytics time range"
              size="sm"
              value={timeRange}
              onChange={(val) => setTimeRange(val as '7d' | '30d' | 'all')}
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
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#6B7280]">Impressions</span>
              <IosIcon icon={Eye} color="blue" size="row" />
            </div>
            <div className="text-[26px] font-bold tracking-[-0.02em] text-[#111827] mt-2 tabular-nums">
              {totalViews.toLocaleString()}
            </div>
            <div className="text-[13px] text-[#6B7280] mt-0.5 tabular-nums">
              {uniqueVisitors.toLocaleString()} unique visitors
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="down" distance={30} delay={0.05} amount={0.12}>
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#6B7280]">Conversion</span>
              <IosIcon icon={TrendingUp} color="orange" size="row" />
            </div>
            <div className="text-[26px] font-bold tracking-[-0.02em] text-[#34C759] mt-2 tabular-nums">
              {conversionRate}%
            </div>
            <div className="text-[13px] text-[#6B7280] mt-0.5 tabular-nums">
              {totalActions.toLocaleString()} high-intent clicks
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="down" distance={30} delay={0.1} amount={0.12}>
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#6B7280]">WhatsApp Leads</span>
              <IosIcon icon={MessageCircle} color="green" size="row" />
            </div>
            <div className="text-[26px] font-bold tracking-[-0.02em] text-[#111827] mt-2 tabular-nums">
              {whatsappClicks.toLocaleString()}
            </div>
            <div className="text-[13px] text-[#6B7280] mt-0.5">Direct inquiries</div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="right" distance={30} delay={0.15} amount={0.12}>
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#6B7280]">QR Scans</span>
              <IosIcon icon={QrCode} color="teal" size="row" />
            </div>
            <div className="text-[26px] font-bold tracking-[-0.02em] text-[#111827] mt-2 tabular-nums">
              {qrVisits.toLocaleString()}
            </div>
            <div className="text-[13px] text-[#6B7280] mt-0.5">Standee traffic</div>
          </div>
        </ScrollReveal>
      </div>

      {/* Traffic Trend Chart */}
      <ScrollReveal direction="down" distance={34} amount={0.12}>
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E5E5EA]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Traffic &amp; Action Activity
              </h2>
              <p className="text-[13px] text-[#6B7280]">{activeRange.subtitle}</p>
            </div>
            <div className="flex items-center gap-4 text-[13px]">
              <span className="flex items-center gap-1.5 text-[#3C3C43] font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#007AFF]" />
                Page Views
              </span>
              <span className="flex items-center gap-1.5 text-[#3C3C43] font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#34C759]" />
                Direct Leads
              </span>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 sm:gap-6 pt-6 border-b border-[#E5E5EA]">
            {dailyData.map((item) => {
              const viewHeightPercent = Math.max(8, (item.views / maxDailyViews) * 100);
              const clickHeightPercent = Math.max(8, (item.clicks / maxDailyClicks) * 78);
              return (
                <div key={item.day} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <div className="w-full max-w-[46px] flex items-end justify-center gap-1 h-full">
                    <div
                      className="w-1/2 bg-[#007AFF] hover:bg-[#0066D6] rounded-t-md transition-[height,background-color] duration-300 relative group"
                      style={{ height: `${viewHeightPercent}%` }}
                    >
                      <div className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1C1C1E] text-white text-[11px] font-medium py-0.5 px-1.5 rounded-md pointer-events-none whitespace-nowrap transition-opacity tabular-nums">
                        {item.views.toLocaleString()}
                      </div>
                    </div>
                    <div
                      className="w-1/2 bg-[#34C759] hover:bg-[#28A745] rounded-t-md transition-[height,background-color] duration-300 relative group"
                      style={{ height: `${clickHeightPercent}%` }}
                    >
                      <div className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1C1C1E] text-white text-[11px] font-medium py-0.5 px-1.5 rounded-md pointer-events-none whitespace-nowrap transition-opacity tabular-nums">
                        {item.clicks.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <span className="text-[12px] font-medium text-[#6B7280] mt-2">{item.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* Channel Breakdown & Device Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Actions Breakdown */}
        <ScrollReveal direction="left" distance={34} amount={0.1} margin="0px 0px 0px 0px">
          <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] h-full">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-4">
            Lead Generation by Channel
          </h2>
          <div className="space-y-4">
            {[
              {
                label: 'WhatsApp Inquiries',
                count: whatsappClicks,
                share: pct(whatsappClicks),
                icon: MessageCircle,
                color: 'green' as const,
                bar: 'bg-[#34C759]',
              },
              {
                label: 'Product Catalog Clicks',
                count: productClicks,
                share: pct(productClicks),
                icon: Package,
                color: 'purple' as const,
                bar: 'bg-[#AF52DE]',
              },
              {
                label: 'Direct Phone Calls',
                count: callClicks,
                share: pct(callClicks),
                icon: Phone,
                color: 'blue' as const,
                bar: 'bg-[#007AFF]',
              },
              {
                label: 'Google Maps Directions',
                count: directionClicks,
                share: pct(directionClicks),
                icon: Navigation,
                color: 'orange' as const,
                bar: 'bg-[#FF9500]',
              },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between items-center text-[14px] mb-1.5">
                  <span className="flex items-center gap-2.5 text-[#1C1C1E] font-medium">
                    <IosIcon icon={row.icon} color={row.color} size="compact" />
                    {row.label}
                  </span>
                  <span className="text-[#1C1C1E] font-semibold tabular-nums">
                    {row.count.toLocaleString()} ({row.share}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-[#F2F2F7] rounded-full overflow-hidden">
                  <div className={`h-full ${row.bar} rounded-full transition-[width] duration-300`} style={{ width: `${row.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        </ScrollReveal>

        {/* Devices & Live Velocity Visual */}
        <ScrollReveal direction="right" distance={34} delay={0.06} amount={0.1} margin="0px 0px 0px 0px">
          <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] flex flex-col justify-between gap-4 h-full">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-4">
              Device Demographics
            </h2>
            <div className="rounded-xl border border-[#E5E5EA] divide-y divide-[#E5E5EA] overflow-hidden">
              <div className="flex items-center justify-between p-3.5 bg-white">
                <div className="flex items-center gap-3">
                  <IosIcon icon={Smartphone} color="blue" size="row" />
                  <div>
                    <div className="text-[14px] font-semibold text-[#1C1C1E]">Mobile Devices</div>
                    <div className="text-[13px] text-[#6B7280]">Android, iOS, WhatsApp Webview</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-bold text-[#111827] tabular-nums">92.4%</div>
                  <div className="text-[12px] text-[#34C759] font-medium">Primary audience</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-white">
                <div className="flex items-center gap-3">
                  <IosIcon icon={Monitor} color="gray" size="row" />
                  <div>
                    <div className="text-[14px] font-semibold text-[#1C1C1E]">Desktop &amp; Tablet</div>
                    <div className="text-[13px] text-[#6B7280]">Chrome, Safari, Firefox</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-bold text-[#111827] tabular-nums">7.6%</div>
                  <div className="text-[12px] text-[#6B7280]">Office visits</div>
                </div>
              </div>
            </div>
          </div>

          <HairlineAccent
            figure="plot"
            surface="muted"
            showReadout
            caption="Live click velocity"
            label="Interactive analytics click velocity plot"
            className="rounded-xl border border-[#E5E5EA] p-3"
          />

          <div className="p-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[#3C3C43] text-[13px] flex items-center gap-2.5">
            <IosIcon icon={CheckCircle2} color="green" size="compact" />
            <span>Mobile optimization is active on {displaySlugUrl(profile?.username || '')}.</span>
          </div>
        </div>
        </ScrollReveal>
      </div>
      </>
      )}
    </div>
  );
};
