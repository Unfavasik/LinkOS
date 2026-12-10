import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { LayoutGrid, CreditCard, ClipboardList, IndianRupee, Pencil, Save } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  PageHeader,
  Badge,
  SearchInput,
  EmptyState,
  LoadingRows,
  ErrorState,
  PANEL,
  TH,
  TD,
  fmtDate,
  planTone,
} from './AdminShared';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { DEFAULT_PLAN_CATALOG, fetchAllPlans } from '../../lib/plans';
import { PlanCatalogEditor } from './PlanCatalogEditor';

/* ---------- Templates ---------- */

interface TemplateRow {
  id: string;
  name: string | null;
  category: string | null;
  description: string | null;
  accent_color?: string | null;
  cover_url?: string | null;
  preview_url?: string | null;
  tags?: string[] | null;
  popularity: number | null;
  is_pro: boolean | null;
  is_active: boolean | null;
  created_at: string;
}

async function fetchTemplates(): Promise<TemplateRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('templates')
    .select('id, name, category, description, accent_color, cover_url, preview_url, tags, popularity, is_pro, is_active, created_at')
    .order('popularity', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as TemplateRow[];
}

export const AdminTemplatesPage: React.FC = () => {
  const { data: templates, error, mutate } = useSWR('admin-templates', fetchTemplates, { refreshInterval: 60_000 });
  const { mutate: globalMutate } = useSWRConfig();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const refreshAll = async () => {
    await mutate();
    // Revalidate the override map so user-facing previews update instantly
    await globalMutate('template-overrides');
  };

  const rows = useMemo(() => {
    const list = templates ?? [];
    const needle = q.trim().toLowerCase();
    return needle
      ? list.filter((t) => t.name?.toLowerCase().includes(needle) || t.category?.toLowerCase().includes(needle))
      : list;
  }, [templates, q]);

  const toggleActive = async (t: TemplateRow) => {
    setBusyId(t.id);
    try {
      const { error: upErr } = await supabase!.from('templates').update({ is_active: !t.is_active }).eq('id', t.id);
      if (upErr) throw upErr;
      await refreshAll();
    } catch (e) {
      console.log('[v0] template update failed:', e);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Templates"
        subtitle={`${templates?.filter((t) => t.is_active !== false).length ?? 0} active of ${templates?.length ?? 0} total.`}
        actions={<SearchInput value={q} onChange={setQ} label="Search templates" placeholder="Search name, category..." />}
      />

      {error ? (
        <div className={PANEL}>
          <ErrorState />
        </div>
      ) : !templates ? (
        <div className={PANEL}>
          <LoadingRows rows={6} />
        </div>
      ) : rows.length === 0 ? (
        <div className={PANEL}>
          <EmptyState title="No templates found" sub={q ? 'Try a different search.' : 'No templates yet.'} />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {rows.map((t, idx) => (
            <ScrollReveal
              key={t.id}
              direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
              distance={30}
              delay={(idx % 3) * 0.05}
              amount={0.08}
              margin="0px 0px 0px 0px"
            >
              <div className={`${PANEL} p-4 flex flex-col h-full`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <IosIcon icon={LayoutGrid} color="purple" size="row" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">{t.name || 'Untitled'}</p>
                      <p className="text-[12px] text-[#6B7280]">{t.category || 'General'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {t.is_pro && <Badge tone="amber">Pro</Badge>}
                    <Badge tone={t.is_active === false ? 'red' : 'green'}>{t.is_active === false ? 'Off' : 'Active'}</Badge>
                  </div>
                </div>
                {t.description && <p className="mt-2.5 text-[13px] leading-[1.45] text-[#3C3C43] line-clamp-2">{t.description}</p>}
                {(t.cover_url?.trim() || t.preview_url?.trim()) && (
                  <div className="mt-2.5 flex items-center gap-2">
                    {t.preview_url?.trim() ? <img src={t.preview_url.trim()} alt="" aria-hidden="true" className="w-8 h-8 rounded-full object-cover ring-1 ring-[#E5E5EA]" /> : null}
                    {t.cover_url?.trim() ? <img src={t.cover_url.trim()} alt="" aria-hidden="true" className="flex-1 h-10 rounded-lg object-cover border border-[#E5E5EA]" /> : null}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-[#E5E5EA] flex items-center justify-between gap-2">
                  <span className="text-[12px] text-[#6B7280] tabular-nums">Popularity: {t.popularity ?? 0}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/templates/${t.id}/edit`)}
                      className="px-3 py-1.5 rounded-lg text-[13px] font-semibold bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/18 transition-colors"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(t)}
                      disabled={busyId === t.id}
                      className="px-3 py-1.5 rounded-lg text-[13px] font-medium border border-[#E5E5EA] bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA] disabled:opacity-50 transition-colors"
                    >
                      {t.is_active === false ? 'Enable' : 'Disable'}
                    </button>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------- Plans & Payments ---------- */

interface OrderRow {
  id: string;
  customer_name: string | null;
  product_name: string | null;
  total_amount: number | null;
  status: string | null;
  created_at: string;
}

interface PlanUserRow {
  user_id: string;
  email: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  plan: string | null;
}

async function fetchOrders(): Promise<OrderRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('orders')
    .select('id, customer_name, product_name, total_amount, status, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as OrderRow[];
}

async function fetchPlanUsers(): Promise<PlanUserRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const [{ data: accounts, error: accountsError }, { data: profiles, error: profilesError }] = await Promise.all([
    supabase.from('user_profiles').select('user_id, email, username, display_name, avatar_url').order('created_at', { ascending: false }).limit(500),
    supabase.from('profiles').select('user_id, plan').limit(500),
  ]);
  if (accountsError) throw accountsError;
  if (profilesError) throw profilesError;
  const planByUser = new Map((profiles ?? []).map((profile) => [profile.user_id, profile.plan]));
  return (accounts ?? []).map((account) => ({ ...account, plan: planByUser.get(account.user_id) ?? 'free' })) as PlanUserRow[];
}

export const AdminPlansPage: React.FC = () => {
  const { mutate } = useSWRConfig();
  const { data: orders, error } = useSWR('admin-orders', fetchOrders, { refreshInterval: 60_000 });
  const { data: planUsers, error: planUsersError } = useSWR('admin-plan-users', fetchPlanUsers);
  const { data: plans = DEFAULT_PLAN_CATALOG } = useSWR('admin-plan-catalog', fetchAllPlans);
  const [search, setSearch] = useState('');
  const [draftPlans, setDraftPlans] = useState<Record<string, string>>({});
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [updateMessage, setUpdateMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const planCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(plans.map((plan) => [plan.id, 0]));
    for (const user of planUsers ?? []) {
      const key = (user.plan || 'free').toLowerCase();
      counts[key in counts ? key : 'free'] += 1;
    }
    return counts;
  }, [planUsers, plans]);

  const totalUsers = planUsers?.length || 0;
  const revenue = (orders ?? []).reduce((sum, order) => sum + (order.total_amount || 0), 0);
  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return planUsers ?? [];
    return (planUsers ?? []).filter((user) =>
      [user.display_name, user.username, user.email].some((value) => value?.toLowerCase().includes(query)),
    );
  }, [planUsers, search]);

  const savePlan = async (user: PlanUserRow) => {
    if (!supabase) return;
    const nextPlan = draftPlans[user.user_id] || user.plan || 'free';
    setSavingUserId(user.user_id);
    setUpdateMessage(null);
    const { error: updateError } = await supabase.rpc('admin_assign_user_plan', {
      p_user_id: user.user_id,
      p_plan: nextPlan,
    });
    setSavingUserId(null);
    if (updateError) {
      setUpdateMessage({ type: 'error', text: updateError.message || 'Could not update this plan.' });
      return;
    }
    setUpdateMessage({ type: 'success', text: `${user.display_name || user.email || 'User'} is now on the ${plans.find((plan) => plan.id === nextPlan)?.name || nextPlan} plan.` });
    setDraftPlans((current) => { const next = { ...current }; delete next[user.user_id]; return next; });
    await mutate('admin-plan-users');
  };

  return (
    <div>
      <PageHeader title="Plans & Payments" subtitle="Edit the public plan catalog and assign plans to users." />
      <PlanCatalogEditor />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-5">
        {plans.map((plan, index) => {
          const count = planCounts[plan.id] ?? 0;
          const pct = totalUsers ? Math.round((count / totalUsers) * 100) : 0;
          return (
            <ScrollReveal key={plan.id} direction={index === 0 ? 'left' : index === plans.length - 1 ? 'right' : 'down'} distance={28} delay={index * 0.05} amount={0.1} margin="0px 0px 0px 0px">
              <div className={`${PANEL} p-4 h-full`}>
                <div className="flex items-center justify-between"><p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{plan.name} Plan</p><Badge tone={planTone(plan.id === 'free' ? null : plan.id)}>{plan.monthly_price === 0 ? '₹0' : `₹${plan.monthly_price}/mo`}</Badge></div>
                <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">{count.toLocaleString('en-IN')}</p>
                <div className="mt-2 h-1.5 rounded-full bg-[#F2F2F7] overflow-hidden"><div className="h-full rounded-full bg-[#007AFF]" style={{ width: `${pct}%` }} /></div>
                <p className="mt-1.5 text-[12px] text-[#6B7280] tabular-nums">{pct}% of users</p>
              </div>
            </ScrollReveal>
          );
        })}
      </div>

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden mb-5`}>
          <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div><p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Assign a user plan</p><p className="text-[12px] text-[#6B7280] mt-0.5">Only LinkOS owners and admins can change plans.</p></div>
            <div className="w-full sm:w-72"><SearchInput value={search} onChange={setSearch} label="Search users" placeholder="Search name, username, or email" /></div>
          </div>
          {updateMessage && <div className={`mx-4 mt-3 rounded-lg px-3 py-2 text-[13px] ${updateMessage.type === 'success' ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{updateMessage.text}</div>}
          {planUsersError ? <div className="p-4"><ErrorState /></div> : !planUsers ? <LoadingRows rows={4} /> : visibleUsers.length === 0 ? <EmptyState title="No users found" sub="Try a different name, username, or email." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]"><thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]"><tr><th className={TH}>User</th><th className={TH}>Current plan</th><th className={TH}>Assign plan</th><th className={TH}>Action</th></tr></thead>
                <tbody className="divide-y divide-[#E5E5EA]">{visibleUsers.map((user) => {
                  const selectedPlan = draftPlans[user.user_id] || user.plan || 'free';
                  const changed = selectedPlan !== (user.plan || 'free');
                  return <tr key={user.user_id} className="hover:bg-[#F2F2F7]/60 transition-colors"><td className={TD}><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-[#E5E5EA] overflow-hidden flex items-center justify-center text-[13px] font-semibold text-[#6B7280]">{user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : (user.display_name || user.username || user.email || 'U').charAt(0).toUpperCase()}</div><div className="min-w-0"><p className="font-semibold text-[#1C1C1E] truncate">{user.display_name || user.username || 'Unnamed user'}</p><p className="text-[12px] text-[#6B7280] truncate">{user.email || (user.username ? `@${user.username}` : 'No email')}</p></div></div></td><td className={TD}><Badge tone={planTone(user.plan === 'free' ? null : user.plan)}>{plans.find((plan) => plan.id === user.plan)?.name || 'Free'}</Badge></td><td className={TD}><select value={selectedPlan} onChange={(event) => setDraftPlans((current) => ({ ...current, [user.user_id]: event.target.value }))} className="rounded-lg border border-[#D1D1D6] bg-white px-2.5 py-2 text-[13px] text-[#1C1C1E] outline-none focus:border-[#007AFF]">{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}{plan.is_active ? '' : ' (inactive)'}</option>)}</select></td><td className={TD}><button type="button" onClick={() => savePlan(user)} disabled={!changed || savingUserId === user.user_id} className="inline-flex items-center gap-1.5 rounded-lg bg-[#007AFF] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] disabled:cursor-not-allowed disabled:opacity-40"><Save className="w-3.5 h-3.5" aria-hidden="true" />{savingUserId === user.user_id ? 'Saving…' : 'Save'}</button></td></tr>;
                })}</tbody>
              </table>
            </div>
          )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
          <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex items-center justify-between"><p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] flex items-center gap-2.5"><IosIcon icon={CreditCard} color="green" size="compact" />Recent Payments</p><span className="text-[13px] font-semibold text-[#15803D] flex items-center gap-1 tabular-nums"><IndianRupee className="w-3.5 h-3.5" aria-hidden="true" />{revenue.toLocaleString('en-IN')} total</span></div>
          {error ? <ErrorState /> : !orders ? <LoadingRows rows={5} /> : orders.length === 0 ? <EmptyState title="No payments yet" sub="Orders will appear here once customers start paying." /> : <div className="overflow-x-auto"><table className="w-full min-w-[640px]"><thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]"><tr><th className={TH}>Customer</th><th className={TH}>Product</th><th className={TH}>Amount</th><th className={TH}>Status</th><th className={TH}>Date</th></tr></thead><tbody className="divide-y divide-[#E5E5EA]">{orders.slice(0, 20).map((order) => <tr key={order.id} className="hover:bg-[#F2F2F7]/60 transition-colors"><td className={`${TD} font-semibold text-[#1C1C1E]`}>{order.customer_name || '—'}</td><td className={`${TD} text-[#3C3C43]`}>{order.product_name || '—'}</td><td className={`${TD} font-semibold text-[#15803D] tabular-nums`}>₹{(order.total_amount || 0).toLocaleString('en-IN')}</td><td className={TD}><Badge tone={(order.status || '').toLowerCase() === 'paid' ? 'green' : 'amber'}>{order.status || 'Pending'}</Badge></td><td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(order.created_at)}</td></tr>)}</tbody></table></div>}
        </div>
      </ScrollReveal>
    </div>
  );
};

/* ---------- Orders & Bookings ---------- */

interface QueueRow {
  id: string;
  token: number | null;
  customer_name: string | null;
  service_name: string | null;
  status: string | null;
  created_at: string;
}

async function fetchQueue(): Promise<QueueRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('queue_entries')
    .select('id, token, customer_name, service_name, status, created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as QueueRow[];
}

export const AdminOrdersPage: React.FC = () => {
  const { data: orders, error } = useSWR('admin-orders', fetchOrders, { refreshInterval: 60_000 });
  const { data: queue, error: qErr } = useSWR('admin-queue', fetchQueue, { refreshInterval: 60_000 });

  return (
    <div>
      <PageHeader title="Orders & Bookings" subtitle="Customer orders and live queue bookings." />

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden mb-5`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex items-center gap-2.5">
          <IosIcon icon={ClipboardList} color="green" size="compact" />
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Orders</p>
        </div>
        {error ? (
          <ErrorState />
        ) : !orders ? (
          <LoadingRows rows={5} />
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet" sub="Orders placed on business pages will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>#</th>
                  <th className={TH}>Customer</th>
                  <th className={TH}>Product</th>
                  <th className={TH}>Amount</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {orders.map((o, i) => (
                  <tr key={o.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{i + 1}</td>
                    <td className={`${TD} font-semibold text-[#1C1C1E]`}>{o.customer_name || '—'}</td>
                    <td className={`${TD} text-[#3C3C43]`}>{o.product_name || '—'}</td>
                    <td className={`${TD} font-semibold text-[#15803D] tabular-nums`}>₹{(o.total_amount || 0).toLocaleString('en-IN')}</td>
                    <td className={TD}>
                      <Badge tone={(o.status || '').toLowerCase() === 'paid' ? 'green' : 'amber'}>{o.status || 'Pending'}</Badge>
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={30} delay={0.06} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3.5 border-b border-[#E5E5EA]">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Queue Bookings</p>
        </div>
        {qErr ? (
          <ErrorState />
        ) : !queue ? (
          <LoadingRows rows={4} />
        ) : queue.length === 0 ? (
          <EmptyState title="No bookings yet" sub="Live queue tokens will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Token</th>
                  <th className={TH}>Customer</th>
                  <th className={TH}>Service</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {queue.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} font-semibold text-[#007AFF] tabular-nums`}>#{t.token ?? '—'}</td>
                    <td className={`${TD} font-semibold text-[#1C1C1E]`}>{t.customer_name || '—'}</td>
                    <td className={`${TD} text-[#3C3C43]`}>{t.service_name || '—'}</td>
                    <td className={TD}>
                      <Badge
                        tone={
                          (t.status || '').toLowerCase() === 'done'
                            ? 'slate'
                            : (t.status || '').toLowerCase() === 'serving'
                              ? 'green'
                              : 'amber'
                        }
                      >
                        {t.status || 'Waiting'}
                      </Badge>
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};
