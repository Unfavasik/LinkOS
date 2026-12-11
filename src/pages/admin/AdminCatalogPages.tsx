import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import {
  LayoutGrid,
  CreditCard,
  ClipboardList,
  IndianRupee,
  Pencil,
  Save,
  Crown,
  Sparkles,
  Eye,
  Camera,
  Plus,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  syncBaseTemplatesToSupabase,
  PROMO_BADGES,
  templatePromoBadge,
  withPromoBadge,
  isProTemplate,
} from '../../lib/templateService';
import { coverFor } from '../../data/templateCovers';
import { StorageService } from '../../lib/storage';
import { UploadProgressBar, useUploadProgress } from '../../components/UploadProgressBar';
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

type AdminTemplateFilter = 'all' | 'pro' | 'free' | 'disabled';

export const AdminTemplatesPage: React.FC<{ proOnly?: boolean }> = ({ proOnly = false }) => {
  const { data: templates, error, mutate } = useSWR('admin-templates', fetchTemplates, { refreshInterval: 60_000 });
  const { mutate: globalMutate } = useSWRConfig();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<AdminTemplateFilter>(proOnly ? 'pro' : 'all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [promoteId, setPromoteId] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const syncedRef = useRef(false);
  const uploadProgress = useUploadProgress();

  useEffect(() => {
    setFilter(proOnly ? 'pro' : 'all');
  }, [proOnly]);

  const refreshAll = async () => {
    await mutate();
    await globalMutate('template-overrides');
  };

  useEffect(() => {
    if (!templates || syncedRef.current) return;
    syncedRef.current = true;
    syncBaseTemplatesToSupabase(templates.map((t) => t.id))
      .then((added) => {
        if (added) {
          mutate();
          globalMutate('template-overrides');
        }
      })
      .catch(() => {});
  }, [templates, mutate, globalMutate]);

  const counts = useMemo(() => {
    const list = templates ?? [];
    const pro = list.filter((t) => isProTemplate(t)).length;
    const free = list.filter((t) => !isProTemplate(t)).length;
    const disabled = list.filter((t) => t.is_active === false).length;
    return { all: list.length, pro, free, disabled };
  }, [templates]);

  const freeTemplates = useMemo(
    () => (templates ?? []).filter((t) => !isProTemplate(t)),
    [templates],
  );

  const rows = useMemo(() => {
    let list = templates ?? [];
    if (proOnly || filter === 'pro') {
      list = list.filter((t) => isProTemplate(t));
    } else if (filter === 'free') {
      list = list.filter((t) => !isProTemplate(t));
    } else if (filter === 'disabled') {
      list = list.filter((t) => t.is_active === false);
    }
    const needle = q.trim().toLowerCase();
    return needle
      ? list.filter(
          (t) =>
            t.name?.toLowerCase().includes(needle) ||
            t.category?.toLowerCase().includes(needle) ||
            (t.tags ?? []).some((tag) => tag.toLowerCase().includes(needle)),
        )
      : list;
  }, [templates, q, filter, proOnly]);

  const flashNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice((curr) => (curr?.text === text ? null : curr)), 3500);
  };

  const toggleActive = async (t: TemplateRow) => {
    setBusyId(t.id);
    try {
      const { error: upErr } = await supabase!.from('templates').update({ is_active: t.is_active === false }).eq('id', t.id);
      if (upErr) throw upErr;
      await refreshAll();
      flashNotice('success', `${t.name || t.id} ${t.is_active === false ? 'enabled' : 'disabled'} in gallery.`);
    } catch (e: any) {
      flashNotice('error', e?.message || 'Could not update template status.');
    } finally {
      setBusyId(null);
    }
  };

  const togglePro = async (t: TemplateRow, nextPro?: boolean) => {
    const target = typeof nextPro === 'boolean' ? nextPro : !isProTemplate(t);
    setBusyId(t.id);
    try {
      // Remove legacy 'Pro' tag when turning off Pro so isProTemplate stays consistent
      const cleanedTags = (t.tags ?? []).filter((x) => x !== 'Pro');
      const { error: upErr } = await supabase!
        .from('templates')
        .update({ is_pro: target, tags: cleanedTags, updated_at: new Date().toISOString() })
        .eq('id', t.id);
      if (upErr) throw upErr;
      await refreshAll();
      flashNotice(
        'success',
        target
          ? `${t.name || t.id} is now a Pro / Premium template.`
          : `${t.name || t.id} is now available as a Free template.`,
      );
    } catch (e: any) {
      flashNotice('error', e?.message || 'Could not update Pro status.');
    } finally {
      setBusyId(null);
    }
  };

  const updateBadge = async (t: TemplateRow, badge: string) => {
    setBusyId(t.id);
    try {
      const nextTags = withPromoBadge(t.tags, badge || null);
      const { error: upErr } = await supabase!
        .from('templates')
        .update({ tags: nextTags, updated_at: new Date().toISOString() })
        .eq('id', t.id);
      if (upErr) throw upErr;
      await refreshAll();
      flashNotice('success', badge ? `Badge "${badge}" set on ${t.name || t.id}.` : `Badge cleared on ${t.name || t.id}.`);
    } catch (e: any) {
      flashNotice('error', e?.message || 'Could not update badge.');
    } finally {
      setBusyId(null);
    }
  };

  const uploadCoverForTemplate = async (t: TemplateRow, file: File) => {
    setBusyId(t.id);
    try {
      const url = await uploadProgress.run('Uploading cover image…', (report) =>
        StorageService.uploadImage(file, 'logos', report),
      );
      const { error: upErr } = await supabase!
        .from('templates')
        .update({ cover_url: url, updated_at: new Date().toISOString() })
        .eq('id', t.id);
      if (upErr) throw upErr;
      await refreshAll();
      flashNotice('success', `Cover image updated for ${t.name || t.id}.`);
    } catch (e: any) {
      flashNotice('error', e?.message || 'Could not upload cover image.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <UploadProgressBar
        {...uploadProgress}
        tone="light"
        className="fixed bottom-4 left-1/2 z-50 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-xl p-3 shadow-xl"
      />

      <PageHeader
        title={proOnly ? 'Pro / Premium Templates' : 'Templates'}
        subtitle={
          proOnly
            ? `${counts.pro} Pro templates — automatically unlocked for users on plans with Premium Templates.`
            : `${templates?.filter((t) => t.is_active !== false).length ?? 0} active · ${counts.pro} Pro · ${counts.free} Free.`
        }
        actions={<SearchInput value={q} onChange={setQ} label="Search templates" placeholder="Search name, category, badge..." />}
      />

      {/* Filter tabs / Dedicated Pro quick bar */}
      {proOnly ? (
        <div className={`${PANEL} p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div className="flex items-center gap-3 min-w-0">
            <IosIcon icon={Crown} color="orange" size="feature" />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1C1E]">Promote any template to Pro</p>
              <p className="text-[12px] text-[#6B7280]">
                Templates marked Pro automatically become Premium Templates for Starter &amp; Pro subscribers.
              </p>
            </div>
          </div>
          {freeTemplates.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Select free template to promote to Pro"
                value={promoteId}
                onChange={(e) => setPromoteId(e.target.value)}
                className="h-9 rounded-xl border border-[#D1D1D6] bg-white px-3 text-[13px] font-medium text-[#1C1C1E] outline-none focus:border-[#007AFF] max-w-[200px]"
              >
                <option value="">Choose free template…</option>
                {freeTemplates.map((ft) => (
                  <option key={ft.id} value={ft.id}>
                    {ft.name || ft.id}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!promoteId || busyId === promoteId}
                onClick={() => {
                  const target = freeTemplates.find((ft) => ft.id === promoteId);
                  if (target) {
                    togglePro(target, true);
                    setPromoteId('');
                  }
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF9500] hover:bg-[#E08600] text-[13px] font-semibold text-white disabled:opacity-40 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" /> Make Pro
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-white border border-[#E5E5EA] p-1">
            {([
              { id: 'all', label: 'All', count: counts.all },
              { id: 'pro', label: 'Pro / Premium', count: counts.pro },
              { id: 'free', label: 'Free', count: counts.free },
              { id: 'disabled', label: 'Disabled', count: counts.disabled },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  filter === tab.id
                    ? 'bg-[#007AFF] text-white'
                    : 'text-[#3C3C43] hover:bg-[#F2F2F7]'
                }`}
              >
                {tab.id === 'pro' && <Crown className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    filter === tab.id ? 'bg-white/20 text-white' : 'bg-[#F2F2F7] text-[#6B7280]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/templates/pro')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#FF9500]/35 bg-[#FF9500]/10 hover:bg-[#FF9500]/18 text-[13px] font-semibold text-[#B45309] transition-colors"
          >
            <Crown className="w-3.5 h-3.5" aria-hidden="true" />
            Open Pro Templates Page
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`mb-4 rounded-xl px-4 py-2.5 text-[13px] font-medium border ${
            notice.type === 'success'
              ? 'bg-[#ECFDF3] border-[#34C759]/30 text-[#15803D]'
              : 'bg-[#FEF2F2] border-[#FF3B30]/30 text-[#B91C1C]'
          }`}
        >
          {notice.text}
        </div>
      )}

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
          <EmptyState
            title={proOnly ? 'No Pro templates yet' : 'No templates found'}
            sub={
              proOnly
                ? 'Use the selector above to mark any template as Pro / Premium.'
                : q
                  ? 'Try a different search.'
                  : 'No templates match this filter.'
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((t, idx) => {
            const isPro = isProTemplate(t);
            const promoBadge = templatePromoBadge(t);
            const coverSrc = t.cover_url?.trim() || coverFor(t.id, t.category || 'Business');
            const isBusy = busyId === t.id;

            return (
              <ScrollReveal
                key={t.id}
                direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
                distance={24}
                delay={(idx % 3) * 0.04}
                amount={0.08}
                margin="0px 0px 0px 0px"
              >
                <div className={`${PANEL} overflow-hidden flex flex-col h-full`}>
                  {/* Cover image preview + quick cover change */}
                  <div className="relative aspect-[16/9] w-full bg-[#18181B] overflow-hidden group">
                    <img
                      src={coverSrc}
                      alt={`${t.name || t.id} cover`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                    {/* Top badges */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isPro && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500 text-white text-[11px] font-bold shadow-sm">
                            <Crown className="w-3 h-3" aria-hidden="true" /> Pro
                          </span>
                        )}
                        {promoBadge && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/95 text-[#111827] text-[11px] font-bold shadow-sm">
                            <Sparkles className="w-3 h-3 text-[#007AFF]" aria-hidden="true" /> {promoBadge}
                          </span>
                        )}
                      </div>
                      <Badge tone={t.is_active === false ? 'red' : 'green'}>
                        {t.is_active === false ? 'Off' : 'Active'}
                      </Badge>
                    </div>

                    {/* Quick Cover Upload Button + Avatar */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {t.preview_url?.trim() ? (
                          <img
                            src={t.preview_url.trim()}
                            alt=""
                            aria-hidden="true"
                            className="w-9 h-9 rounded-full object-cover ring-2 ring-white/85 shrink-0 bg-white"
                          />
                        ) : (
                          <span
                            className="w-9 h-9 rounded-full ring-2 ring-white/85 flex items-center justify-center text-[13px] font-bold text-white shrink-0"
                            style={{ background: t.accent_color || '#007AFF' }}
                          >
                            {(t.name || 'T').charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-white truncate drop-shadow-xs">
                            {t.name || 'Untitled'}
                          </p>
                          <p className="text-[11px] text-white/80 truncate">{t.category || 'General'}</p>
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/65 hover:bg-black/85 backdrop-blur text-white text-[11px] font-semibold cursor-pointer transition-colors shrink-0">
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                        Cover
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={isBusy}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadCoverForTemplate(t, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Body + Inline Pro & Badge controls */}
                  <div className="p-4 flex flex-col flex-1">
                    {t.description && (
                      <p className="text-[13px] leading-[1.45] text-[#3C3C43] line-clamp-2">{t.description}</p>
                    )}

                    {/* Quick Tier & Badge Controls */}
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => togglePro(t)}
                        className={`h-9 px-2.5 rounded-xl border text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
                          isPro
                            ? 'bg-[#FF9500]/12 border-[#FF9500]/40 text-[#B45309] hover:bg-[#FF9500]/20'
                            : 'bg-[#F2F2F7] border-[#E5E5EA] text-[#3C3C43] hover:bg-[#E5E5EA]'
                        }`}
                      >
                        <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {isPro ? 'Pro Tier' : 'Set as Pro'}
                      </button>

                      <select
                        aria-label={`Badge for ${t.name || t.id}`}
                        disabled={isBusy}
                        value={promoBadge || ''}
                        onChange={(e) => updateBadge(t, e.target.value)}
                        className="h-9 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-2.5 text-[12px] font-semibold text-[#1C1C1E] outline-none focus:border-[#007AFF] focus:bg-white transition-colors disabled:opacity-50"
                      >
                        <option value="">No Badge</option>
                        {PROMO_BADGES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Footer actions */}
                    <div className="mt-auto pt-3 mt-3 border-t border-[#E5E5EA] flex items-center justify-between gap-2">
                      <span className="text-[12px] text-[#6B7280] tabular-nums">Pop: {t.popularity ?? 0}</span>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/templates/preview/${t.id}`}
                          className="p-2 rounded-lg border border-[#E5E5EA] bg-white text-[#3C3C43] hover:bg-[#F2F2F7] transition-colors"
                          title="Preview live template"
                          aria-label={`Preview ${t.name || t.id}`}
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/templates/${t.id}/edit`)}
                          className="px-3 py-1.5 rounded-lg text-[13px] font-semibold bg-[#007AFF] text-white hover:bg-[#0066D6] transition-colors"
                        >
                          <span className="inline-flex items-center gap-1">
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit Studio
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(t)}
                          disabled={isBusy}
                          className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium border border-[#E5E5EA] bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA] disabled:opacity-50 transition-colors"
                        >
                          {t.is_active === false ? 'Enable' : 'Hide'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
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
