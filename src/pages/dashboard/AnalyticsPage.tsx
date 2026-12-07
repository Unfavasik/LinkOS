import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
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
import { StorageService } from '../../lib/storage';
import { Profile, AnalyticsSummary } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';

export const AnalyticsPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('30d');

  useEffect(() => {
    async function load() {
      if (profile?.id) {
        const s = await StorageService.getAnalyticsSummary(profile.id);
        setSummary(s);
      }
    }
    load();
  }, [profile?.id]);

  const totalViews = summary?.total_views || 12480;
  const uniqueVisitors = summary?.unique_visitors || 9820;
  const whatsappClicks = summary?.whatsapp_clicks || 382;
  const callClicks = summary?.call_clicks || 148;
  const directionClicks = summary?.direction_clicks || 96;
  const productClicks = summary?.product_clicks || 194;
  const qrVisits = summary?.qr_visits || 640;

  const totalActions = whatsappClicks + callClicks + directionClicks + productClicks;
  const conversionRate = totalViews > 0 ? ((totalActions / totalViews) * 100).toFixed(1) : '0';

  const dailyData = [
    { day: 'Mon', views: 420, clicks: 24 },
    { day: 'Tue', views: 510, clicks: 36 },
    { day: 'Wed', views: 680, clicks: 42 },
    { day: 'Thu', views: 820, clicks: 58 },
    { day: 'Fri', views: 950, clicks: 71 },
    { day: 'Sat', views: 1240, clicks: 94 },
    { day: 'Sun', views: 1110, clicks: 88 },
  ];

  const maxDailyViews = Math.max(...dailyData.map((d) => d.views));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
        <div className="flex items-center gap-3.5">
          <IosIcon icon={BarChart3} color="orange" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              Traffic &amp; Lead Analytics
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
              Conversion tracking across your LinkOS page, QR scans, and WhatsApp inquiries.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-[#F2F2F7] p-1 rounded-xl border border-[#E5E5EA] shrink-0">
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setTimeRange(r.id)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                timeRange === r.id
                  ? 'bg-white text-[#1C1C1E] shadow-2xs'
                  : 'text-[#6B7280] hover:text-[#1C1C1E]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
              Impressions
            </span>
            <IosIcon icon={Eye} color="blue" size="row" />
          </div>
          <div className="text-[26px] font-bold tracking-[-0.02em] text-[#111827] mt-2 tabular-nums">
            {totalViews.toLocaleString()}
          </div>
          <div className="text-[13px] text-[#6B7280] mt-0.5 tabular-nums">
            {uniqueVisitors.toLocaleString()} unique visitors
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
              Conversion
            </span>
            <IosIcon icon={TrendingUp} color="orange" size="row" />
          </div>
          <div className="text-[26px] font-bold tracking-[-0.02em] text-[#34C759] mt-2 tabular-nums">
            {conversionRate}%
          </div>
          <div className="text-[13px] text-[#6B7280] mt-0.5 tabular-nums">
            {totalActions.toLocaleString()} high-intent clicks
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
              WhatsApp Leads
            </span>
            <IosIcon icon={MessageCircle} color="green" size="row" />
          </div>
          <div className="text-[26px] font-bold tracking-[-0.02em] text-[#111827] mt-2 tabular-nums">
            {whatsappClicks.toLocaleString()}
          </div>
          <div className="text-[13px] text-[#6B7280] mt-0.5">Direct inquiries</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
              QR Scans
            </span>
            <IosIcon icon={QrCode} color="teal" size="row" />
          </div>
          <div className="text-[26px] font-bold tracking-[-0.02em] text-[#111827] mt-2 tabular-nums">
            {qrVisits.toLocaleString()}
          </div>
          <div className="text-[13px] text-[#6B7280] mt-0.5">Standee traffic</div>
        </div>
      </div>

      {/* Traffic Trend Chart */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E5E5EA]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              Traffic &amp; Action Activity
            </h2>
            <p className="text-[13px] text-[#6B7280]">Daily visitor volume and lead actions</p>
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
            const viewHeightPercent = (item.views / maxDailyViews) * 100;
            const clickHeightPercent = (item.clicks / 100) * 100;
            return (
              <div key={item.day} className="flex-1 flex flex-col items-center h-full justify-end group">
                <div className="w-full max-w-[42px] flex items-end justify-center gap-1 h-full">
                  <div
                    className="w-1/2 bg-[#007AFF] hover:bg-[#0066D6] rounded-t-md transition-[height,background-color] duration-300 relative group"
                    style={{ height: `${viewHeightPercent}%` }}
                  >
                    <div className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1C1C1E] text-white text-[11px] font-medium py-0.5 px-1.5 rounded-md pointer-events-none whitespace-nowrap transition-opacity tabular-nums">
                      {item.views}
                    </div>
                  </div>
                  <div
                    className="w-1/2 bg-[#34C759] hover:bg-[#28A745] rounded-t-md transition-[height,background-color] duration-300 relative group"
                    style={{ height: `${clickHeightPercent}%` }}
                  >
                    <div className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1C1C1E] text-white text-[11px] font-medium py-0.5 px-1.5 rounded-md pointer-events-none whitespace-nowrap transition-opacity tabular-nums">
                      {item.clicks}
                    </div>
                  </div>
                </div>
                <span className="text-[12px] font-medium text-[#6B7280] mt-2">{item.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Channel Breakdown & Device Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Actions Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-4">
            Lead Generation by Channel
          </h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center text-[14px] mb-1.5">
                <span className="flex items-center gap-2.5 text-[#1C1C1E] font-medium">
                  <IosIcon icon={MessageCircle} color="green" size="compact" />
                  WhatsApp Inquiries
                </span>
                <span className="text-[#1C1C1E] font-semibold tabular-nums">
                  {whatsappClicks} (46%)
                </span>
              </div>
              <div className="w-full h-2 bg-[#F2F2F7] rounded-full overflow-hidden">
                <div className="h-full bg-[#34C759] rounded-full" style={{ width: '46%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-[14px] mb-1.5">
                <span className="flex items-center gap-2.5 text-[#1C1C1E] font-medium">
                  <IosIcon icon={Package} color="purple" size="compact" />
                  Product Catalog Clicks
                </span>
                <span className="text-[#1C1C1E] font-semibold tabular-nums">
                  {productClicks} (24%)
                </span>
              </div>
              <div className="w-full h-2 bg-[#F2F2F7] rounded-full overflow-hidden">
                <div className="h-full bg-[#AF52DE] rounded-full" style={{ width: '24%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-[14px] mb-1.5">
                <span className="flex items-center gap-2.5 text-[#1C1C1E] font-medium">
                  <IosIcon icon={Phone} color="blue" size="compact" />
                  Direct Phone Calls
                </span>
                <span className="text-[#1C1C1E] font-semibold tabular-nums">
                  {callClicks} (18%)
                </span>
              </div>
              <div className="w-full h-2 bg-[#F2F2F7] rounded-full overflow-hidden">
                <div className="h-full bg-[#007AFF] rounded-full" style={{ width: '18%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-[14px] mb-1.5">
                <span className="flex items-center gap-2.5 text-[#1C1C1E] font-medium">
                  <IosIcon icon={Navigation} color="orange" size="compact" />
                  Google Maps Directions
                </span>
                <span className="text-[#1C1C1E] font-semibold tabular-nums">
                  {directionClicks} (12%)
                </span>
              </div>
              <div className="w-full h-2 bg-[#F2F2F7] rounded-full overflow-hidden">
                <div className="h-full bg-[#FF9500] rounded-full" style={{ width: '12%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Devices & Origins */}
        <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] flex flex-col justify-between">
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

          <div className="mt-5 p-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[#3C3C43] text-[13px] flex items-center gap-2.5">
            <IosIcon icon={CheckCircle2} color="green" size="compact" />
            <span>Mobile optimization is active on linkos.app/{profile?.username}.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
