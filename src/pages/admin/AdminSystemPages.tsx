import React, { useMemo } from 'react';
import useSWR from 'swr';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { BarChart3, MousePointerClick, Eye, Settings as SettingsIcon, UserPlus, ShieldCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PageHeader, Badge, EmptyState, LoadingRows, ErrorState, PANEL, TH, TD, fmtDate } from './AdminShared';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';

/* ---------- Analytics ---------- */

interface EventRow {
  id: string;
  event_type: string | null;
  created_at: string;
}

async function fetchEvents(): Promise<EventRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('analytics_events')
    .select('id, event_type, created_at')
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []) as EventRow[];
}

export const AdminAnalyticsPage: React.FC = () => {
  const { data: events, error } = useSWR('admin-analytics-events', fetchEvents, { refreshInterval: 60_000 });

  const { byDay, views, clicks } = useMemo(() => {
    const list = events ?? [];
    const days: Record<string, number> = {};
    let v = 0;
    let c = 0;
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days[d.toISOString().slice(0, 10)] = 0;
    }
    for (const e of list) {
      const key = e.created_at?.slice(0, 10);
      if (key && key in days) days[key] += 1;
      const t = (e.event_type || '').toLowerCase();
      if (t.includes('view')) v += 1;
      if (t.includes('click')) c += 1;
    }
    return {
      byDay: Object.entries(days).map(([date, count]) => ({
        date: new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        events: count,
      })),
      views: v,
      clicks: c,
    };
  }, [events]);

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Platform-wide visitor events from the last 14 days." />

      <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-5">
        {([
          { label: 'Total Events', value: events?.length ?? 0, icon: BarChart3, color: 'orange' as IosIconColor },
          { label: 'Page Views', value: views, icon: Eye, color: 'blue' as IosIconColor },
          { label: 'Link Clicks', value: clicks, icon: MousePointerClick, color: 'purple' as IosIconColor },
        ] as const).map(({ label, value, icon, color }) => (
          <div key={label} className={`${PANEL} p-4`}>
            <IosIcon icon={icon} color={color} size="feature" />
            <p className="mt-2.5 text-[22px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">{value.toLocaleString('en-IN')}</p>
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{label}</p>
          </div>
        ))}
      </div>

      <div className={`${PANEL} p-4 mb-5`}>
        <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-3">Events per day</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={byDay} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="evtGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#007AFF" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#007AFF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(0,0,0,0.06)" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#6B7280', fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 13, color: '#1C1C1E' }}
                labelStyle={{ color: '#6B7280' }}
              />
              <Area type="monotone" dataKey="events" stroke="#007AFF" strokeWidth={2.5} fill="url(#evtGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Recent Events</p>
        </div>
        {error ? (
          <ErrorState />
        ) : !events ? (
          <LoadingRows rows={5} />
        ) : events.length === 0 ? (
          <EmptyState title="No events yet" sub="Visitor activity will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Event</th>
                  <th className={TH}>Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {events.slice(0, 15).map((e) => (
                  <tr key={e.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#1C1C1E] capitalize`}>{(e.event_type || 'event').replace(/_/g, ' ')}</td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{new Date(e.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- Settings ---------- */

interface AdminAccount {
  id: string;
  email: string | null;
  role: string | null;
  is_active: boolean | null;
  created_at: string;
}

interface AdminInvite {
  id: string;
  email: string | null;
  role: string | null;
  status: string | null;
  created_at: string;
}

async function fetchAdminAccounts(): Promise<AdminAccount[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.from('admins').select('id, email, role, is_active, created_at');
  if (error) throw error;
  return (data ?? []) as AdminAccount[];
}

async function fetchInvites(): Promise<AdminInvite[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('admin_invites')
    .select('id, email, role, status, created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as AdminInvite[];
}

export const AdminSettingsPage: React.FC = () => {
  const { data: accounts, error } = useSWR('admin-accounts', fetchAdminAccounts);
  const { data: invites } = useSWR<AdminInvite[]>('admin-invites', fetchInvites);

  return (
    <div>
      <PageHeader title="Settings" subtitle="Admin accounts, invites and site configuration." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        {([
          { label: 'Version', value: 'Linkos Admin v1.0.0', icon: SettingsIcon, color: 'gray' as IosIconColor },
          { label: 'Support', value: 'support@linkos.app', icon: ShieldCheck, color: 'green' as IosIconColor },
          { label: 'Admin Accounts', value: String(accounts?.length ?? 0), icon: UserPlus, color: 'purple' as IosIconColor },
        ] as const).map(({ label, value, icon, color }) => (
          <div key={label} className={`${PANEL} p-4 flex items-center gap-3`}>
            <IosIcon icon={icon} color={color} size="feature" />
            <div className="min-w-0">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{label}</p>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className={`${PANEL} overflow-hidden mb-5`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Admin Accounts</p>
        </div>
        {error ? (
          <ErrorState />
        ) : !accounts ? (
          <LoadingRows rows={3} />
        ) : accounts.length === 0 ? (
          <EmptyState title="No admin accounts" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Email</th>
                  <th className={TH}>Role</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Since</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {accounts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#1C1C1E]`}>{a.email || '—'}</td>
                    <td className={TD}>
                      <Badge tone={(a.role || '').toLowerCase() === 'owner' ? 'amber' : 'blue'}>{a.role || 'admin'}</Badge>
                    </td>
                    <td className={TD}>
                      <Badge tone={a.is_active ? 'green' : 'red'}>{a.is_active ? 'Active' : 'Disabled'}</Badge>
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Admin Invites</p>
        </div>
        {!invites ? (
          <LoadingRows rows={2} />
        ) : invites.length === 0 ? (
          <EmptyState title="No invites yet" sub="Invited admins will be listed here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Email</th>
                  <th className={TH}>Role</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Invited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {invites.map((v) => (
                  <tr key={v.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#1C1C1E]`}>{v.email || '—'}</td>
                    <td className={`${TD} text-[#3C3C43]`}>{v.role || 'admin'}</td>
                    <td className={TD}>
                      <Badge tone={v.status === 'accepted' ? 'green' : 'amber'}>{v.status || 'pending'}</Badge>
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(v.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
