import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  Store,
  FileText,
  CreditCard,
  Plus,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  UserPlus,
  MessageSquare,
  FileCheck,
  LayoutGrid,
  BarChart3,
  Crown,
  Settings,
  Rocket,
  ClipboardList,
  Inbox,
  Search,
  LifeBuoy,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { StorageService } from '../../lib/storage';
import { getCachedAdmin } from '../../lib/adminAuth';
import { can } from '../../lib/adminPermissions';
import { getEffectiveRole } from '../../lib/supportMode';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

/* ---------- types ---------- */

interface BusinessRow {
  id: string;
  business_name: string | null;
  email: string | null;
  plan: string | null;
  is_published: boolean | null;
  is_suspended: boolean | null;
  created_at: string;
  avatar_url: string | null;
  logo_url: string | null;
}

interface AdminStats {
  totalUsers: number;
  totalBusinesses: number;
  totalPages: number;
  totalRevenue: number;
  live: boolean;
}

/* ---------- data fetching ---------- */

const DEMO_STATS: AdminStats = {
  totalUsers: 12548,
  totalBusinesses: 3892,
  totalPages: 5721,
  totalRevenue: 124580,
  live: false,
};

async function fetchStats(): Promise<AdminStats> {
  if (!isSupabaseConfigured || !supabase) return DEMO_STATS;
  try {
    const [profilesRes, accountsRes, websitesRes, ordersRes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('user_profiles').select('user_id', { count: 'exact', head: true }),
      supabase.from('websites').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('total_amount'),
    ]);
    const totalBusinesses = profilesRes.count ?? 0;
    const totalUsers = accountsRes.count ?? 0;
    const totalPages = websitesRes.count ?? 0;
    const totalRevenue = (ordersRes.data ?? []).reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
    return {
      totalUsers,
      totalBusinesses,
      totalPages,
      totalRevenue,
      live: true,
    };
  } catch {
    return DEMO_STATS;
  }
}

async function fetchBusinesses(): Promise<BusinessRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data } = await supabase
      .from('profiles')
      .select('id, business_name, email, plan, is_published, is_suspended, created_at, avatar_url, logo_url')
      .order('created_at', { ascending: false })
      .limit(5);
    return (data as BusinessRow[]) ?? [];
  } catch {
    return [];
  }
}

interface SupportStats {
  totalInquiries: number;
  newThisWeek: number;
  withContact: number;
  live: boolean;
}

const DEMO_SUPPORT_STATS: SupportStats = { totalInquiries: 342, newThisWeek: 28, withContact: 291, live: false };

async function fetchSupportStats(): Promise<SupportStats> {
  if (!isSupabaseConfigured || !supabase) return DEMO_SUPPORT_STATS;
  try {
    const { data, count } = await supabase
      .from('customers')
      .select('phone, email, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(500);
    const rows = (data as { phone: string | null; email: string | null; created_at: string }[]) ?? [];
    if (!count) return DEMO_SUPPORT_STATS;
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return {
      totalInquiries: count,
      newThisWeek: rows.filter((r) => new Date(r.created_at).getTime() >= weekAgo).length,
      withContact: rows.filter((r) => r.phone || r.email).length,
      live: true,
    };
  } catch {
    return DEMO_SUPPORT_STATS;
  }
}

/* ---------- helpers ---------- */

const nf = new Intl.NumberFormat('en-IN');
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const SparkLine: React.FC<{ color: string; data: number[] }> = ({ color, data }) => (
  <ResponsiveContainer width={90} height={44}>
    <AreaChart data={data.map((v, i) => ({ i, v }))} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
      <defs>
        <linearGradient id={`spark-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.45} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#spark-${color.replace('#', '')})`} />
    </AreaChart>
  </ResponsiveContainer>
);

interface StatCardProps {
  icon: React.ElementType;
  iconColor: IosIconColor;
  label: string;
  value: string;
  delta: string;
  deltaNote: string;
  color: string;
  spark: number[];
}

const StatCard: React.FC<StatCardProps> = ({ icon, iconColor, label, value, delta, deltaNote, color, spark }) => (
  <div className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-4 sm:p-5 flex items-start justify-between gap-3 min-w-0">
    <div className="min-w-0">
      <div className="flex items-center gap-3">
        <IosIcon icon={icon} color={iconColor} size="feature" />
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#6B7280] truncate">{label}</p>
          <p className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#111827] leading-tight mt-0.5 truncate tabular-nums">
            {value}
          </p>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] min-w-0">
        <span className="flex items-center gap-1 font-semibold text-[#34C759] shrink-0 tabular-nums">
          <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
          {delta}
        </span>
        <span className="text-[#6B7280] truncate">{deltaNote}</span>
      </p>
    </div>
    <div className="hidden sm:block shrink-0 mt-1">
      <SparkLine color={color} data={spark} />
    </div>
  </div>
);

/* ---------- chart data ---------- */

const VIEWS_BY_RANGE: Record<'7d' | '30d' | '90d', { day: string; views: number; clicks: number }[]> = {
  '7d': [
    { day: 'Sep 12', views: 2100, clicks: 900 },
    { day: 'Sep 13', views: 3400, clicks: 1300 },
    { day: 'Sep 14', views: 3900, clicks: 1500 },
    { day: 'Sep 15', views: 4600, clicks: 1900 },
    { day: 'Sep 16', views: 5600, clicks: 2400 },
    { day: 'Sep 17', views: 7420, clicks: 3180 },
    { day: 'Sep 18', views: 6900, clicks: 2900 },
    { day: 'Sep 19', views: 7100, clicks: 3050 },
  ],
  '30d': [
    { day: 'Aug 24', views: 14200, clicks: 5400 },
    { day: 'Aug 29', views: 16800, clicks: 6700 },
    { day: 'Sep 03', views: 19500, clicks: 7900 },
    { day: 'Sep 08', views: 22100, clicks: 9100 },
    { day: 'Sep 13', views: 24900, clicks: 10400 },
    { day: 'Sep 19', views: 28600, clicks: 12100 },
  ],
  '90d': [
    { day: 'Jul', views: 54000, clicks: 21200 },
    { day: 'Aug', views: 71400, clicks: 29800 },
    { day: 'Sep', views: 89200, clicks: 38400 },
  ],
};

const PLAN_DATA = [
  { name: 'Free', value: 62, color: '#007AFF' },
  { name: 'Pro', value: 26, color: '#AF52DE' },
  { name: 'Business', value: 10, color: '#FF9500' },
  { name: 'Others', value: 2, color: '#8E8E93' },
];

const DEMO_BUSINESSES: BusinessRow[] = [
  { id: '1', business_name: 'Urban Brew Café', email: 'sahilcafe@gmail.com', plan: 'pro', is_published: true, is_suspended: false, created_at: '2026-09-19T10:00:00Z', avatar_url: null, logo_url: null },
  { id: '2', business_name: 'Rofik Godi Centre', email: 'rofikseat@gmail.com', plan: 'business', is_published: true, is_suspended: false, created_at: '2026-09-18T10:00:00Z', avatar_url: null, logo_url: null },
  { id: '3', business_name: 'Glow & Grace Salon', email: 'glowgrace12@gmail.com', plan: 'free', is_published: true, is_suspended: false, created_at: '2026-09-18T09:00:00Z', avatar_url: null, logo_url: null },
  { id: '4', business_name: 'AutoCare Pro', email: 'autocarein@gmail.com', plan: 'pro', is_published: true, is_suspended: false, created_at: '2026-09-17T10:00:00Z', avatar_url: null, logo_url: null },
  { id: '5', business_name: 'Fresh Mart', email: 'freshmart@gmail.com', plan: 'free', is_published: false, is_suspended: true, created_at: '2026-09-17T08:00:00Z', avatar_url: null, logo_url: null },
];

const ACTIVITY: { icon: React.ElementType; color: IosIconColor; title: string; sub: string; time: string }[] = [
  { icon: UserPlus, color: 'blue', title: 'New user registered', sub: 'hasanali@gmail.com', time: '2 min ago' },
  { icon: Store, color: 'purple', title: 'New business created', sub: 'Urban Brew Café', time: '5 min ago' },
  { icon: CreditCard, color: 'green', title: 'Payment received', sub: '₹1,999 (Pro Plan)', time: '12 min ago' },
  { icon: MessageSquare, color: 'orange', title: 'New inquiry', sub: 'From Rofik Godi Centre', time: '18 min ago' },
  { icon: FileCheck, color: 'teal', title: 'Page published', sub: 'Glow & Grace Salon', time: '25 min ago' },
];

const ChartTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-white border border-[#E5E5EA] px-3.5 py-2.5 shadow-xl">
      <p className="text-[12px] font-medium text-[#6B7280] mb-1">{label}, 2026</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1C1C1E] tabular-nums">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
          {p.name === 'views' ? `${nf.format(p.value)} Views` : `${nf.format(p.value)} Clicks`}
        </p>
      ))}
    </div>
  );
};

/* ---------- page ---------- */

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: stats } = useSWR<AdminStats>('admin-stats', fetchStats, { refreshInterval: 60_000 });
  const { data: businesses } = useSWR<BusinessRow[]>('admin-businesses', fetchBusinesses, { refreshInterval: 60_000 });
  const role = getEffectiveRole(getCachedAdmin()?.role);
  const { data: supportStats } = useSWR<SupportStats>(
    role === 'support' ? 'admin-support-stats' : null,
    fetchSupportStats,
    { refreshInterval: 60_000 }
  );
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const chartData = VIEWS_BY_RANGE[range];

  const s = stats ?? DEMO_STATS;
  const sup = supportStats ?? DEMO_SUPPORT_STATS;
  const rows = businesses && businesses.length > 0 ? businesses : DEMO_BUSINESSES;

  const adminName = useMemo(() => {
    const raw = StorageService.getActiveUser()?.email?.split('@')[0] || 'Admin';
    const cleaned = raw.replace(/^(hello|hi|hey|admin)[._-]/i, '').replace(/[._-]+/g, ' ').trim();
    return (
      cleaned
        .split(' ')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ') || 'Admin'
    );
  }, []);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const today = useMemo(
    () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }),
    []
  );

  const planBadge = (plan: string | null) => {
    if (plan === 'pro')
      return <span className="text-[13px] font-semibold text-[#C27000]">Pro</span>;
    if (plan === 'business')
      return <span className="text-[13px] font-semibold text-[#AF52DE]">Business</span>;
    return <span className="text-[13px] font-medium text-[#6B7280]">Free</span>;
  };

  const statusBadge = (row: BusinessRow) =>
    row.is_suspended ? (
      <span className="text-[13px] font-semibold text-[#FF3B30]">Inactive</span>
    ) : (
      <span className="text-[13px] font-semibold text-[#34C759]">Active</span>
    );

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Greeting row */}
      <ScrollReveal direction="down" distance={26} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[14px] text-[#6B7280]">{greeting},</p>
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#111827] leading-[1.15]">
              {adminName}
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-1">
              {role === 'support'
                ? 'Here are the tickets and accounts you can help with today.'
                : "Here's what's happening on Linkos today."}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{today}</p>
              <p className="text-[13px] text-[#6B7280]">Platform overview</p>
            </div>
            {role === 'owner' && (
              <button
                type="button"
                onClick={() => navigate('/admin/businesses')}
                className="flex items-center gap-2 h-11 px-5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
              >
                <Plus className="w-4 h-4 text-white" aria-hidden="true" />
                Add New Business
              </button>
            )}
          </div>
        </div>
      </ScrollReveal>

      {/* Stat cards */}
      {role === 'support' ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <ScrollReveal direction="down" distance={26} delay={0} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={LifeBuoy} iconColor="blue" label="Open Inquiries" value={nf.format(sup.totalInquiries)} delta="Live" deltaNote="customer ticket queue" color="#007AFF" spark={[3, 4, 3.5, 5, 4.5, 6, 7]} />
          </ScrollReveal>
          <ScrollReveal direction="down" distance={26} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={Inbox} iconColor="teal" label="New This Week" value={nf.format(sup.newThisWeek)} delta="+9%" deltaNote="vs last week" color="#30B0C7" spark={[2, 3, 2.8, 4, 3.6, 5, 6]} />
          </ScrollReveal>
          <ScrollReveal direction="down" distance={26} delay={0.1} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={MessageSquare} iconColor="green" label="With Contact Info" value={nf.format(sup.withContact)} delta="Reachable" deltaNote="phone or email on file" color="#34C759" spark={[2, 2.6, 3, 2.8, 4, 4.6, 5.4]} />
          </ScrollReveal>
          <ScrollReveal direction="down" distance={26} delay={0.15} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={Users} iconColor="purple" label="User Lookup" value="Search" delta="Basic view" deltaNote="email-based lookup" color="#AF52DE" spark={[1.5, 2, 1.8, 2.6, 3, 3.8, 4.6]} />
          </ScrollReveal>
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <ScrollReveal direction="down" distance={26} delay={0} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={Users} iconColor="blue" label="Total Users" value={nf.format(s.totalUsers)} delta="+12%" deltaNote="+1,340 this month" color="#007AFF" spark={[3, 4, 3.5, 5, 4.5, 6, 7]} />
          </ScrollReveal>
          <ScrollReveal direction="down" distance={26} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={Store} iconColor="purple" label="Total Businesses" value={nf.format(s.totalBusinesses)} delta="+18%" deltaNote="+600 this month" color="#AF52DE" spark={[2, 3, 2.8, 4, 3.6, 5, 6]} />
          </ScrollReveal>
          <ScrollReveal direction="down" distance={26} delay={0.1} amount={0.1} margin="0px 0px 0px 0px">
            <StatCard icon={FileText} iconColor="teal" label="Total Pages" value={nf.format(s.totalPages)} delta="+22%" deltaNote="+1,020 this month" color="#30B0C7" spark={[2, 2.6, 3, 2.8, 4, 4.6, 5.4]} />
          </ScrollReveal>
          <ScrollReveal direction="down" distance={26} delay={0.15} amount={0.1} margin="0px 0px 0px 0px">
            {can.viewRevenue(role) ? (
              <StatCard icon={CreditCard} iconColor="green" label="Total Revenue" value={inr.format(s.totalRevenue)} delta="+28%" deltaNote="+₹27,400 this month" color="#34C759" spark={[1.5, 2, 1.8, 2.6, 3, 3.8, 4.6]} />
            ) : (
              <StatCard icon={ClipboardList} iconColor="orange" label="Pending Issues" value="View" delta="Queue" deltaNote="orders & bookings" color="#FF9500" spark={[1.5, 2, 1.8, 2.6, 3, 3.8, 4.6]} />
            )}
          </ScrollReveal>
        </div>
      )}

      {/* Charts row */}
      {role === 'support' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ScrollReveal direction="left" distance={32} amount={0.08} margin="0px 0px 0px 0px">
            <section className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 h-full" aria-label="Support quick actions">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Quick Actions</h2>
              <ul className="mt-4 space-y-2.5">
                {(
                  [
                    { icon: Search, color: 'blue' as IosIconColor, title: 'Look up a user', sub: 'Find account by email or name', to: '/admin/users' },
                    { icon: Inbox, color: 'teal' as IosIconColor, title: 'Open ticket queue', sub: 'Reply, assign and resolve inquiries', to: '/admin/inquiries' },
                    { icon: Store, color: 'purple' as IosIconColor, title: 'Preview a business page', sub: 'Check the public profile', to: '/admin/businesses' },
                  ] as const
                ).map(({ icon, color, title, sub, to }) => (
                  <li key={title}>
                    <Link
                      to={to}
                      className="flex items-center gap-3 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7]/50 p-3.5 hover:border-[#007AFF]/50 hover:bg-[#F2F2F7] transition-colors"
                    >
                      <IosIcon icon={icon} color={color} size="row" />
                      <span className="flex-1 min-w-0">
                        <span className="block text-[14px] font-semibold text-[#1C1C1E]">{title}</span>
                        <span className="block text-[13px] text-[#6B7280] mt-0.5">{sub}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </ScrollReveal>
          <ScrollReveal direction="right" distance={32} delay={0.06} amount={0.08} margin="0px 0px 0px 0px">
            <section className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 h-full" aria-label="Support scope note">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Your Access</h2>
              <p className="mt-2 text-[14px] text-[#3C3C43] leading-[1.45]">
                As a support agent you can manage tickets, look up basic account information, and preview public pages. Billing, analytics, admin management, and system settings are restricted to the owner.
              </p>
              <ul className="mt-4 space-y-2">
                {['Ticket management', 'Basic user lookup', 'Public page preview'].map((t) => (
                  <li key={t} className="flex items-center gap-2 text-[13px] font-medium text-[#15803D]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" aria-hidden="true" /> {t}
                  </li>
                ))}
                {['Billing & payments', 'Full analytics', 'Role management'].map((t) => (
                  <li key={t} className="flex items-center gap-2 text-[13px] text-[#6B7280]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8E8E93]" aria-hidden="true" /> {t} — owner only
                  </li>
                ))}
              </ul>
            </section>
          </ScrollReveal>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
          {/* Views & Clicks */}
          <ScrollReveal direction="left" distance={34} amount={0.08} margin="0px 0px 0px 0px">
            <section className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 h-full" aria-label="Views and clicks chart">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Views &amp; Clicks</h2>
                <div className="flex items-center gap-4 mt-1.5">
                  <span className="flex items-center gap-1.5 text-[13px] text-[#3C3C43]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#007AFF]" aria-hidden="true" /> Page Views
                  </span>
                  <span className="flex items-center gap-1.5 text-[13px] text-[#3C3C43]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#AF52DE]" aria-hidden="true" /> Link Clicks
                  </span>
                </div>
              </div>
              <SegmentedControl
                label="Chart date range"
                value={range}
                onChange={(val) => setRange((val as '7d' | '30d' | '90d') || '7d')}
                size="sm"
              >
                <SegmentedControlItem value="7d" label="7 Days" />
                <SegmentedControlItem value="30d" label="30 Days" />
                <SegmentedControlItem value="90d" label="90 Days" />
              </SegmentedControl>
            </div>
            <div className="mt-4 h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#007AFF" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#007AFF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="clicksFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#AF52DE" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#AF52DE" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} dy={8} />
                  <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(0,0,0,0.12)', strokeDasharray: '4 4' }} />
                  <Area type="monotone" dataKey="views" name="views" stroke="#007AFF" strokeWidth={2.5} fill="url(#viewsFill)" dot={false} activeDot={{ r: 4, fill: '#007AFF', stroke: '#fff', strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="clicks" name="clicks" stroke="#AF52DE" strokeWidth={2.5} fill="url(#clicksFill)" dot={false} activeDot={{ r: 4, fill: '#AF52DE', stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            </section>
          </ScrollReveal>

          {/* Plan Distribution */}
          {can.viewRevenue(role) && (
            <ScrollReveal direction="right" distance={34} delay={0.07} amount={0.08} margin="0px 0px 0px 0px">
              <section className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 h-full" aria-label="Plan distribution chart">
                <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Plan Distribution</h2>
                <div className="relative mt-2 h-[210px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={PLAN_DATA} dataKey="value" innerRadius={68} outerRadius={95} paddingAngle={2} strokeWidth={0} startAngle={90} endAngle={-270}>
                        {PLAN_DATA.map((p) => (
                          <Cell key={p.name} fill={p.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [`${value}%`, String(name)]}
                        contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 13, color: '#1C1C1E' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-[22px] font-bold text-[#111827] leading-none tabular-nums">12.5K</p>
                    <p className="text-[12px] text-[#6B7280] mt-1">Users</p>
                  </div>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {PLAN_DATA.map((p) => (
                    <li key={p.name} className="flex items-center gap-2.5 text-[14px]">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} aria-hidden="true" />
                      <span className="text-[#3C3C43] font-medium flex-1">{p.name}</span>
                      <span className="text-[#1C1C1E] font-semibold tabular-nums">{p.value}%</span>
                    </li>
                  ))}
                </ul>
              </section>
            </ScrollReveal>
          )}
        </div>
      )}

      {/* Table + activity */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
        {/* Recent Businesses */}
        <ScrollReveal direction="left" distance={34} amount={0.08} margin="0px 0px 0px 0px">
          <section className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 h-full" aria-label="Recent businesses">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Recent Businesses</h2>
            <Link to="/admin/businesses" className="flex items-center gap-1 text-[14px] font-semibold text-[#007AFF] hover:underline transition-colors">
              View All <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[12px] font-semibold text-[#6B7280] border-b border-[#E5E5EA]">
                  <th className="py-2.5 pr-3 font-semibold w-10">#</th>
                  <th className="py-2.5 pr-3 font-semibold">Business Name</th>
                  <th className="py-2.5 pr-3 font-semibold">Owner</th>
                  <th className="py-2.5 pr-3 font-semibold">Plan</th>
                  <th className="py-2.5 pr-3 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b, i) => (
                  <tr key={b.id} className="border-b border-[#E5E5EA] last:border-0 hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className="py-3 pr-3 text-[13px] text-[#6B7280] tabular-nums">{i + 1}</td>
                    <td className="py-3 pr-3">
                      <span className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-[#F2F2F7] border border-[#E5E5EA] flex items-center justify-center text-[12px] font-semibold text-[#1C1C1E] shrink-0 overflow-hidden">
                          {b.avatar_url?.trim() || b.logo_url?.trim() ? (
                            <img src={b.avatar_url?.trim() || b.logo_url?.trim()} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                          ) : (
                            (b.business_name || 'B').slice(0, 1).toUpperCase()
                          )}
                        </span>
                        <span className="text-[14px] font-semibold text-[#1C1C1E] whitespace-nowrap">{b.business_name || 'Unnamed'}</span>
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-[13px] text-[#6B7280] whitespace-nowrap">{b.email || '—'}</td>
                    <td className="py-3 pr-3">{planBadge(b.plan)}</td>
                    <td className="py-3 pr-3">{statusBadge(b)}</td>
                    <td className="py-3 text-[13px] text-[#6B7280] whitespace-nowrap tabular-nums">{dateLabel(b.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </section>
        </ScrollReveal>

        {/* Recent Activity */}
        <ScrollReveal direction="right" distance={34} delay={0.07} amount={0.08} margin="0px 0px 0px 0px">
          <section className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 h-full" aria-label="Recent activity">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Recent Activity</h2>
              <Link to="/admin/analytics" className="flex items-center gap-1 text-[14px] font-semibold text-[#007AFF] hover:underline transition-colors">
                View All <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-[#E5E5EA]">
              {ACTIVITY.map(({ icon, color, title, sub, time }) => (
                <li key={title} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <IosIcon icon={icon} color={color} size="row" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-[#1C1C1E]">{title}</p>
                    <p className="text-[13px] text-[#6B7280] truncate">{sub}</p>
                  </div>
                  <span className="text-[12px] text-[#6B7280] whitespace-nowrap tabular-nums">{time}</span>
                </li>
              ))}
            </ul>
          </section>
        </ScrollReveal>
      </div>

      {/* Interactive Platform Architecture Strip (Hairline) */}
      {role !== 'support' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Platform systems overview">
          {[
            {
              figure: 'cabinet' as const,
              title: 'Tenant Workspaces',
              caption: `${nf.format(s.totalBusinesses)} active business profiles`,
              to: '/admin/businesses',
            },
            {
              figure: 'plot' as const,
              title: 'Traffic Telemetry',
              caption: `${nf.format(s.totalPages)} published pages indexed`,
              to: '/admin/analytics',
            },
            {
              figure: 'vault' as const,
              title: 'Access & Security',
              caption: 'Role-scoped admin permissions active',
              to: '/admin/manage-admins',
            },
          ].map((card, idx) => (
            <ScrollReveal
              key={card.title}
              direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'down'}
              distance={32}
              delay={idx * 0.06}
              amount={0.1}
              margin="0px 0px 0px 0px"
            >
              <Link
                to={card.to}
                className="group rounded-2xl bg-white border border-[#E5E5EA] hover:border-[#C7C7CC] overflow-hidden transition-colors flex flex-col h-full"
              >
                <div className="px-4 pt-3 pb-1 bg-white">
                  <HairlineAccent
                    figure={card.figure}
                    intensity={0.5}
                    play
                    surface="white"
                    showReadout
                    caption={card.title}
                    label={card.title}
                  />
                </div>
                <div className="px-4 py-3 border-t border-[#E5E5EA] flex items-center justify-between gap-2">
                  <span className="text-[13px] text-[#6B7280] truncate">{card.caption}</span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] shrink-0 transition-colors" />
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </section>
      )}

      {/* Bottom row */}
      {role !== 'support' && (
        <ScrollReveal direction="down" distance={30} amount={0.08} margin="0px 0px 0px 0px">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] gap-4">
            <div className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 flex items-center gap-4">
              <IosIcon icon={Rocket} color="blue" size="feature" />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Help Local Businesses Grow</p>
                <p className="text-[13px] text-[#6B7280] mt-0.5">More tools. More customers. A stronger local economy.</p>
              </div>
              <Link
                to="/admin/plans"
                className="flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[14px] font-semibold text-white transition-colors whitespace-nowrap"
              >
                View Plans <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
              </Link>
            </div>
            {(
              [
                { icon: LayoutGrid, color: 'purple' as IosIconColor, title: 'Manage Templates', sub: 'Edit or add new templates', to: '/admin/templates', ownerOnly: false },
                { icon: BarChart3, color: 'orange' as IosIconColor, title: 'View Reports', sub: 'Detailed analytics', to: '/admin/analytics', ownerOnly: false },
                { icon: Crown, color: 'orange' as IosIconColor, title: 'Manage Plans', sub: 'Pricing & features', to: '/admin/plans', ownerOnly: true },
                { icon: Settings, color: 'gray' as IosIconColor, title: 'Site Settings', sub: 'General configuration', to: '/admin/settings', ownerOnly: true },
              ] as const
            )
              .filter((item) => !item.ownerOnly || role === 'owner')
              .map(({ icon, color, title, sub, to }) => (
                <Link
                  key={title}
                  to={to}
                  className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-4 flex items-center gap-3 text-left hover:border-[#007AFF]/40 transition-colors"
                >
                  <IosIcon icon={icon} color={color} size="feature" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold text-[#1C1C1E] truncate">{title}</span>
                    <span className="block text-[12px] text-[#6B7280] mt-0.5 truncate">{sub}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                </Link>
              ))}
          </div>
        </ScrollReveal>
      )}

      {!s.live && (
        <p className="text-center text-[12px] text-[#6B7280]">
          Showing sample metrics — live Supabase data appears when business records exist.
        </p>
      )}
    </div>
  );
};
