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
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  ArrowUpDown,
  ListOrdered,
  Check,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { evaluatePlanLifecycle, formatPlanStatusSummary } from '../../lib/planLifecycle';
import {
  syncBaseTemplatesToSupabase,
  PROMO_BADGES,
  templatePromoBadge,
  withPromoBadge,
  isProTemplate,
  sortTemplatesByAdminOrder,
  saveTemplatesOrder,
  type TemplateServices,
} from '../../lib/templateService';
import { coverFor } from '../../data/templateCovers';
import { StorageService } from '../../lib/storage';
import { UploadProgressBar, useUploadProgress } from '../../components/UploadProgressBar';
import { ProCornerRibbon, PromoTagBadge } from '../../components/templates/TemplateBadges';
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
  services?: TemplateServices | null;
  created_at: string;
}

async function fetchTemplates(): Promise<TemplateRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('templates')
    .select('id, name, category, description, accent_color, cover_url, preview_url, tags, popularity, is_pro, is_active, services, created_at')
    .order('popularity', { ascending: false })
    .limit(200);
  if (error) throw error;
  return sortTemplatesByAdminOrder((data ?? []) as TemplateRow[]);
}

type AdminTemplateFilter = 'all' | 'pro' | 'free' | 'disabled';
type AdminTemplateViewMode = 'grid' | 'list';

export const AdminTemplatesPage: React.FC<{ proOnly?: boolean }> = ({ proOnly = false }) => {
  const { data: templates, error, mutate } = useSWR('admin-templates', fetchTemplates, { refreshInterval: 60_000 });
  const { mutate: globalMutate } = useSWRConfig();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<AdminTemplateFilter>(proOnly ? 'pro' : 'all');
  const [viewMode, setViewMode] = useState<AdminTemplateViewMode>('list');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [promoteId, setPromoteId] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const syncedRef = useRef(false);
  const touchDragIdRef = useRef<string | null>(null);
  const dragOverIdRef = useRef<string | null>(null);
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

  /** Commit a reordered visible list back into the master template list and save to Supabase. */
  const commitVisibleOrder = async (nextVisibleRows: TemplateRow[], successMessage?: string) => {
    if (!templates || templates.length === 0) return;
    const prevMaster = templates;
    const visibleIds = new Set(rows.map((r) => r.id));
    let visibleIdx = 0;
    const mergedMaster = prevMaster.map((item) => {
      if (visibleIds.has(item.id)) {
        const replacement = nextVisibleRows[visibleIdx++];
        return replacement || item;
      }
      return item;
    });

    const stampedMaster: TemplateRow[] = mergedMaster.map((item, idx) => ({
      ...item,
      services: {
        ...(item.services || {}),
        tags: Array.isArray(item.services?.tags) ? item.services!.tags : [],
        items: Array.isArray(item.services?.items) ? item.services!.items : [],
        sort_order: idx + 1,
      },
    }));

    setSavingOrder(true);
    // Optimistic instant update in admin UI
    mutate(stampedMaster, false);
    try {
      const res = await saveTemplatesOrder(stampedMaster);
      if (res.error) throw new Error(res.error);
      await globalMutate('template-overrides');
      flashNotice('success', successMessage || 'Display order saved — users now see this order.');
    } catch (e: any) {
      mutate(prevMaster, false);
      flashNotice('error', e?.message || 'Could not save template order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const reorderByIds = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const fromIdx = rows.findIndex((r) => r.id === sourceId);
    const toIdx = rows.findIndex((r) => r.id === targetId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const next = [...rows];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    void commitVisibleOrder(next, `"${moved.name || moved.id}" moved to position #${toIdx + 1}.`);
  };

  const moveRowByStep = (id: string, delta: -1 | 1) => {
    const idx = rows.findIndex((r) => r.id === id);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= rows.length) return;
    const next = [...rows];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    void commitVisibleOrder(next, `"${moved.name || moved.id}" moved to #${targetIdx + 1}.`);
  };

  const moveRowToTop = (id: string) => {
    const idx = rows.findIndex((r) => r.id === id);
    if (idx <= 0) return;
    const next = [...rows];
    const [moved] = next.splice(idx, 1);
    next.unshift(moved);
    void commitVisibleOrder(next, `"${moved.name || moved.id}" pinned to #1 Top for all users.`);
  };

  // Touch & pointer drag handlers so mobile admins can drag rows smoothly by the grip handle
  const startPointerDrag = (id: string, e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    touchDragIdRef.current = id;
    dragOverIdRef.current = id;
    setDraggingId(id);
    setDragOverId(id);

    const onMove = (ev: PointerEvent) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const rowEl = el?.closest?.('[data-template-row-id]') as HTMLElement | null;
      const overId = rowEl?.getAttribute('data-template-row-id');
      if (overId && overId !== dragOverIdRef.current) {
        dragOverIdRef.current = overId;
        setDragOverId(overId);
      }
    };

    const onEnd = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      const src = touchDragIdRef.current;
      const dst = dragOverIdRef.current;
      touchDragIdRef.current = null;
      dragOverIdRef.current = null;
      setDraggingId(null);
      setDragOverId(null);
      if (src && dst && src !== dst) {
        reorderByIds(src, dst);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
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
          <div className="flex flex-wrap items-center gap-2">
            {/* View Switcher: Order List vs Grid Cards */}
            <div className="inline-flex items-center rounded-xl bg-white border border-[#E5E5EA] p-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'list' ? 'bg-[#111827] text-white' : 'text-[#3C3C43] hover:bg-[#F2F2F7]'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
                Order List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'grid' ? 'bg-[#111827] text-white' : 'text-[#3C3C43] hover:bg-[#F2F2F7]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                Cards
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/templates/pro')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#FF9500]/35 bg-[#FF9500]/10 hover:bg-[#FF9500]/18 text-[13px] font-semibold text-[#B45309] transition-colors whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" aria-hidden="true" />
              Pro Page
            </button>
          </div>
        </div>
      )}

      {/* Pro page view switcher */}
      {proOnly && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="text-[12px] text-[#6B7280]">
            Drag rows or tap <strong className="text-[#111827]">Top</strong> / arrows to order Pro templates.
          </p>
          <div className="inline-flex items-center rounded-xl bg-white border border-[#E5E5EA] p-1 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'list' ? 'bg-[#111827] text-white' : 'text-[#3C3C43] hover:bg-[#F2F2F7]'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
              Order List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'grid' ? 'bg-[#111827] text-white' : 'text-[#3C3C43] hover:bg-[#F2F2F7]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              Cards
            </button>
          </div>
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
      ) : viewMode === 'list' ? (
        <div className={`${PANEL} overflow-hidden`}>
          {/* Reorder list header */}
          <div className="px-4 py-3 border-b border-[#E5E5EA] bg-[#FAFAFC] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ArrowUpDown className="w-4 h-4 text-[#007AFF] shrink-0" aria-hidden="true" />
              <p className="text-[13px] font-medium text-[#3C3C43]">
                Drag by handle or tap <span className="font-semibold text-[#111827]">Top / Up / Down</span> — position <span className="font-semibold text-[#111827] tabular-nums">#1</span> shows first to users.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] shrink-0">
              {savingOrder ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#007AFF]" aria-hidden="true" />
                  Saving order…
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-[#34C759]" aria-hidden="true" />
                  Auto-saved
                </>
              )}
            </span>
          </div>

          <ul className="divide-y divide-[#E5E5EA]" role="list" aria-label="Reorderable templates list">
            {rows.map((t, idx) => {
              const isPro = isProTemplate(t);
              const promoBadge = templatePromoBadge(t);
              const coverSrc = t.cover_url?.trim() || coverFor(t.id, t.category || 'Business');
              const isBusy = busyId === t.id || savingOrder;
              const isDragging = draggingId === t.id;
              const isDropTarget = dragOverId === t.id && draggingId !== null && draggingId !== t.id;
              const isFirst = idx === 0;
              const isLast = idx === rows.length - 1;

              return (
                <li
                  key={t.id}
                  data-template-row-id={t.id}
                  draggable={!savingOrder}
                  onDragStart={(e) => {
                    setDraggingId(t.id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', t.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== t.id) setDragOverId(t.id);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const srcId = draggingId || e.dataTransfer.getData('text/plain');
                    setDraggingId(null);
                    setDragOverId(null);
                    if (srcId && srcId !== t.id) reorderByIds(srcId, t.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  className={`px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors select-none ${
                    isDragging
                      ? 'bg-[#007AFF]/[0.07] opacity-80'
                      : 'bg-white hover:bg-[#F9FAFB]'
                  } ${isDropTarget ? 'border-t-2 border-t-[#007AFF]' : ''}`}
                >
                  {/* Left: drag handle + rank + thumbnail + info */}
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onPointerDown={(e) => startPointerDrag(t.id, e)}
                      aria-label={`Drag to reorder ${t.name || t.id}`}
                      title="Drag to reorder"
                      className="touch-none cursor-grab active:cursor-grabbing w-9 h-10 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <GripVertical className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <div
                      className={`w-10 text-center shrink-0 tabular-nums font-bold ${
                        isFirst ? 'text-[#007AFF]' : 'text-[#6B7280]'
                      }`}
                    >
                      <span className="text-[14px] block leading-none">#{idx + 1}</span>
                      {isFirst && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#007AFF] block mt-0.5">
                          Top
                        </span>
                      )}
                    </div>

                    <div className="relative w-16 h-10 rounded-lg overflow-hidden bg-[#18181B] border border-[#E5E5EA] shrink-0">
                      <img
                        src={coverSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-[14px] font-semibold text-[#111827] truncate">
                          {t.name || 'Untitled'}
                        </p>
                        {t.is_active === false && (
                          <span className="text-[11px] font-semibold text-[#DC2626] shrink-0">Hidden</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[12px] text-[#6B7280]">
                        <span>{t.category || 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isPro ? 'font-semibold text-[#B45309]' : ''}>
                          {isPro ? 'Pro' : 'Free'}
                        </span>
                        {promoBadge && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#007AFF]">{promoBadge}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: one-tap Top / Up / Down + Quick Pro / Edit */}
                  <div className="flex items-center justify-between sm:justify-end gap-1.5 pl-11 sm:pl-0 shrink-0">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isFirst || isBusy}
                        onClick={() => moveRowToTop(t.id)}
                        title="Move to #1 Top"
                        aria-label={`Move ${t.name || t.id} to top`}
                        className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-[#007AFF]/30 bg-[#007AFF]/[0.08] hover:bg-[#007AFF]/15 text-[#007AFF] text-[12px] font-semibold disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                      >
                        <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />
                        Top
                      </button>
                      <button
                        type="button"
                        disabled={isFirst || isBusy}
                        onClick={() => moveRowByStep(t.id, -1)}
                        title="Move up"
                        aria-label={`Move ${t.name || t.id} up`}
                        className="w-9 h-9 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[#1C1C1E] flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowUp className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={isLast || isBusy}
                        onClick={() => moveRowByStep(t.id, 1)}
                        title="Move down"
                        aria-label={`Move ${t.name || t.id} down`}
                        className="w-9 h-9 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[#1C1C1E] flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowDown className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="h-5 w-px bg-[#E5E5EA] mx-0.5 hidden sm:block" aria-hidden="true" />

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => togglePro(t)}
                        title={isPro ? 'Switch to Free' : 'Mark as Pro'}
                        className={`h-9 px-2.5 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap ${
                          isPro
                            ? 'bg-[#FF9500]/12 border-[#FF9500]/40 text-[#B45309] hover:bg-[#FF9500]/20'
                            : 'bg-[#F2F2F7] border-[#E5E5EA] text-[#3C3C43] hover:bg-[#E5E5EA]'
                        }`}
                      >
                        <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden md:inline">{isPro ? 'Pro' : 'Free'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/templates/${t.id}/edit`)}
                        className="h-9 px-3 rounded-lg text-[12px] font-semibold bg-[#007AFF] text-white hover:bg-[#0066D6] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((t, idx) => {
            const isPro = isProTemplate(t);
            const promoBadge = templatePromoBadge(t);
            const coverSrc = t.cover_url?.trim() || coverFor(t.id, t.category || 'Business');
            const isBusy = busyId === t.id || savingOrder;
            const isDragging = draggingId === t.id;
            const isDropTarget = dragOverId === t.id && draggingId !== null && draggingId !== t.id;
            const isFirst = idx === 0;

            return (
              <div
                key={t.id}
                data-template-row-id={t.id}
                draggable={!savingOrder}
                onDragStart={(e) => {
                  setDraggingId(t.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', t.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverId !== t.id) setDragOverId(t.id);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const srcId = draggingId || e.dataTransfer.getData('text/plain');
                  setDraggingId(null);
                  setDragOverId(null);
                  if (srcId && srcId !== t.id) reorderByIds(srcId, t.id);
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOverId(null);
                }}
                className={`${PANEL} relative overflow-hidden flex flex-col h-full transition-all ${
                  isDragging ? 'opacity-65 scale-[0.99]' : ''
                } ${isDropTarget ? 'ring-2 ring-[#007AFF]' : ''}`}
              >
                {isPro && <ProCornerRibbon />}

                {/* Cover image preview + quick cover change */}
                <div className="relative aspect-[16/9] w-full bg-[#18181B] overflow-hidden group">
                  <img
                    src={coverSrc}
                    alt={`${t.name || t.id} cover`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                  {/* Top-left: rank + upgraded promo badge + off state */}
                  <div className="absolute top-2.5 left-2.5 right-24 flex items-center gap-1.5 flex-wrap">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 backdrop-blur text-white text-[11px] font-bold tabular-nums cursor-grab"
                      title="Drag card to reorder"
                    >
                      <GripVertical className="w-3 h-3 opacity-80" aria-hidden="true" />
                      #{idx + 1}
                    </span>
                    {promoBadge && <PromoTagBadge badge={promoBadge} size="sm" />}
                    {t.is_active === false && (
                      <Badge tone="red">Hidden</Badge>
                    )}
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

                  {/* Footer actions + Move to Top */}
                  <div className="mt-auto pt-3 mt-3 border-t border-[#E5E5EA] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isFirst || isBusy}
                        onClick={() => moveRowToTop(t.id)}
                        title="Move to #1 Top"
                        className="inline-flex items-center gap-1 h-8 px-2 rounded-lg border border-[#007AFF]/30 bg-[#007AFF]/[0.08] hover:bg-[#007AFF]/15 text-[#007AFF] text-[11px] font-semibold disabled:opacity-35 transition-colors whitespace-nowrap"
                      >
                        <ArrowUpToLine className="w-3 h-3" aria-hidden="true" />
                        Top
                      </button>
                      <button
                        type="button"
                        disabled={isFirst || isBusy}
                        onClick={() => moveRowByStep(t.id, -1)}
                        aria-label={`Move ${t.name || t.id} up`}
                        className="w-8 h-8 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[#1C1C1E] flex items-center justify-center disabled:opacity-35 transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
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
  plan_status?: string | null;
  plan_expires_at?: string | null;
  plan_grace_until?: string | null;
  previous_plan?: string | null;
  plan_billing_cycle?: string | null;
}

const DURATION_OPTIONS: Array<{ value: string; label: string; days: number | null; cycle: string | null }> = [
  { value: 'none', label: 'No expiry', days: null, cycle: null },
  { value: '30', label: '30 days (Monthly)', days: 30, cycle: 'monthly' },
  { value: '90', label: '90 days', days: 90, cycle: 'custom' },
  { value: '365', label: '365 days (Yearly)', days: 365, cycle: 'yearly' },
  { value: 'grace', label: 'Grace period (-1d)', days: -1, cycle: 'monthly' },
  { value: 'expire', label: 'Expire now', days: 0, cycle: null },
];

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
  const [{ data: accounts, error: accountsError }, profileRes] = await Promise.all([
    supabase.from('user_profiles').select('user_id, email, username, display_name, avatar_url').order('created_at', { ascending: false }).limit(500),
    supabase.from('profiles').select('user_id, plan, plan_status, plan_expires_at, plan_grace_until, previous_plan, plan_billing_cycle').limit(500),
  ]);
  if (accountsError) throw accountsError;
  let profiles: Array<Record<string, unknown>> = (profileRes.data ?? []) as Array<Record<string, unknown>>;
  // Fallback if lifecycle migration columns are not applied yet
  if (profileRes.error) {
    const fallback = await supabase.from('profiles').select('user_id, plan').limit(500);
    if (fallback.error) throw fallback.error;
    profiles = (fallback.data ?? []) as Array<Record<string, unknown>>;
  }
  const profileByUser = new Map(profiles.map((profile) => [String(profile.user_id), profile]));
  return (accounts ?? []).map((account) => {
    const p = profileByUser.get(account.user_id);
    return {
      ...account,
      plan: (p?.plan as string | null) ?? 'free',
      plan_status: (p?.plan_status as string | null) ?? null,
      plan_expires_at: (p?.plan_expires_at as string | null) ?? null,
      plan_grace_until: (p?.plan_grace_until as string | null) ?? null,
      previous_plan: (p?.previous_plan as string | null) ?? null,
      plan_billing_cycle: (p?.plan_billing_cycle as string | null) ?? null,
    };
  }) as PlanUserRow[];
}

export const AdminPlansPage: React.FC = () => {
  const { mutate } = useSWRConfig();
  const { data: orders, error } = useSWR('admin-orders', fetchOrders, { refreshInterval: 60_000 });
  const { data: planUsers, error: planUsersError } = useSWR('admin-plan-users', fetchPlanUsers);
  const { data: plans = DEFAULT_PLAN_CATALOG } = useSWR('admin-plan-catalog', fetchAllPlans);
  const [search, setSearch] = useState('');
  const [draftPlans, setDraftPlans] = useState<Record<string, string>>({});
  const [draftDurations, setDraftDurations] = useState<Record<string, string>>({});
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [syncingExpired, setSyncingExpired] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const planCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(plans.map((plan) => [plan.id, 0]));
    for (const user of planUsers ?? []) {
      const effective = evaluatePlanLifecycle(user).effectivePlan;
      counts[effective in counts ? effective : 'free'] += 1;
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

  const runExpirySync = async () => {
    if (!supabase || syncingExpired) return;
    setSyncingExpired(true);
    setUpdateMessage(null);
    const { data, error: syncError } = await supabase.rpc('process_expired_linkos_plans');
    setSyncingExpired(false);
    if (syncError) {
      setUpdateMessage({
        type: 'error',
        text: syncError.message || 'Could not run expiry sync. Please try again.',
      });
      return;
    }
    const res = (data ?? {}) as { processed?: number; expired?: number; in_grace?: number };
    setUpdateMessage({
      type: 'success',
      text: `Expiry sync completed: ${res.processed ?? 0} checked, ${res.expired ?? 0} downgraded to Free, ${res.in_grace ?? 0} in grace period.`,
    });
    await mutate('admin-plan-users');
  };

  const savePlan = async (user: PlanUserRow) => {
    if (!supabase) return;
    const nextPlan = draftPlans[user.user_id] || user.plan || 'free';
    const durationKey = draftDurations[user.user_id] ?? 'none';
    const durationSpec = DURATION_OPTIONS.find((d) => d.value === durationKey) ?? DURATION_OPTIONS[0];
    setSavingUserId(user.user_id);
    setUpdateMessage(null);

    const payload: Record<string, unknown> = {
      p_user_id: user.user_id,
      p_plan: nextPlan,
    };
    if (durationSpec.days !== null) {
      payload.p_duration_days = durationSpec.days;
      payload.p_billing_cycle = durationSpec.cycle;
    }

    let { error: updateError } = await supabase.rpc('admin_assign_user_plan', payload);
    // Graceful fallback if the 5-arg RPC migration hasn't been pushed yet
    if (updateError && durationSpec.days !== null && /function.*admin_assign_user_plan/i.test(updateError.message || '')) {
      const retry = await supabase.rpc('admin_assign_user_plan', {
        p_user_id: user.user_id,
        p_plan: nextPlan,
      });
      updateError = retry.error;
    }

    setSavingUserId(null);
    if (updateError) {
      setUpdateMessage({ type: 'error', text: updateError.message || 'Could not update this plan.' });
      return;
    }
    const planLabel = plans.find((plan) => plan.id === nextPlan)?.name || nextPlan;
    const durationNote =
      durationSpec.days === 0
        ? ' (expired & excess websites paused)'
        : durationSpec.days !== null
        ? ` (${durationSpec.label})`
        : '';
    setUpdateMessage({
      type: 'success',
      text: `${user.display_name || user.email || 'User'} updated to ${planLabel}${durationNote}. Website quotas synced automatically.`,
    });
    setDraftPlans((current) => { const next = { ...current }; delete next[user.user_id]; return next; });
    setDraftDurations((current) => { const next = { ...current }; delete next[user.user_id]; return next; });
    await mutate('admin-plan-users');
  };

  return (
    <div>
      <PageHeader title="Plans & Payments" subtitle="Edit the public plan catalog, assign timed plans, and run expiry reconciliation." />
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
          <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div><p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Assign a user plan &amp; expiry</p><p className="text-[12px] text-[#6B7280] mt-0.5">Downgrades and expiries automatically pause excess websites without deleting data; renewals restore them.</p></div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={runExpirySync}
                disabled={syncingExpired}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#D1D1D6] bg-white hover:bg-[#F2F2F7] text-[12.5px] font-semibold text-[#1C1C1E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#007AFF] ${syncingExpired ? 'animate-spin' : ''}`} aria-hidden="true" />
                {syncingExpired ? 'Syncing…' : 'Run Expiry Sync'}
              </button>
              <div className="w-full sm:w-64"><SearchInput value={search} onChange={setSearch} label="Search users" placeholder="Search name, username, or email" /></div>
            </div>
          </div>
          {updateMessage && <div className={`mx-4 mt-3 rounded-lg px-3 py-2 text-[13px] ${updateMessage.type === 'success' ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{updateMessage.text}</div>}
          {planUsersError ? <div className="p-4"><ErrorState /></div> : !planUsers ? <LoadingRows rows={4} /> : visibleUsers.length === 0 ? <EmptyState title="No users found" sub="Try a different name, username, or email." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]"><thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]"><tr><th className={TH}>User</th><th className={TH}>Plan &amp; Status</th><th className={TH}>Assign plan</th><th className={TH}>Duration / Expiry</th><th className={TH}>Action</th></tr></thead>
                <tbody className="divide-y divide-[#E5E5EA]">{visibleUsers.map((user) => {
                  const selectedPlan = draftPlans[user.user_id] || user.plan || 'free';
                  const selectedDuration = draftDurations[user.user_id] ?? 'none';
                  const changed = selectedPlan !== (user.plan || 'free') || selectedDuration !== 'none';
                  const life = evaluatePlanLifecycle(user);
                  return (
                    <tr key={user.user_id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                      <td className={TD}><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-[#E5E5EA] overflow-hidden flex items-center justify-center text-[13px] font-semibold text-[#6B7280]">{user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : (user.display_name || user.username || user.email || 'U').charAt(0).toUpperCase()}</div><div className="min-w-0"><p className="font-semibold text-[#1C1C1E] truncate">{user.display_name || user.username || 'Unnamed user'}</p><p className="text-[12px] text-[#6B7280] truncate">{user.email || (user.username ? `@${user.username}` : 'No email')}</p></div></div></td>
                      <td className={TD}>
                        <div className="flex flex-col gap-0.5">
                          <div><Badge tone={planTone(life.effectivePlan === 'free' ? null : life.effectivePlan)}>{plans.find((plan) => plan.id === life.effectivePlan)?.name || 'Free'}</Badge></div>
                          <span className={`text-[11.5px] tabular-nums ${life.isExpired ? 'text-[#B91C1C] font-medium' : life.isInGracePeriod ? 'text-[#B45309] font-medium' : 'text-[#6B7280]'}`}>
                            {formatPlanStatusSummary(life)}
                          </span>
                        </div>
                      </td>
                      <td className={TD}><select aria-label={`Plan for ${user.email || user.username || 'user'}`} value={selectedPlan} onChange={(event) => setDraftPlans((current) => ({ ...current, [user.user_id]: event.target.value }))} className="rounded-lg border border-[#D1D1D6] bg-white px-2.5 py-2 text-[13px] text-[#1C1C1E] outline-none focus:border-[#007AFF]">{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}{plan.is_active ? '' : ' (inactive)'}</option>)}</select></td>
                      <td className={TD}><select aria-label={`Duration for ${user.email || user.username || 'user'}`} value={selectedDuration} onChange={(event) => setDraftDurations((current) => ({ ...current, [user.user_id]: event.target.value }))} className="rounded-lg border border-[#D1D1D6] bg-white px-2.5 py-2 text-[13px] text-[#1C1C1E] outline-none focus:border-[#007AFF]">{DURATION_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></td>
                      <td className={TD}><button type="button" onClick={() => savePlan(user)} disabled={!changed || savingUserId === user.user_id} className="inline-flex items-center gap-1.5 rounded-lg bg-[#007AFF] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"><Save className="w-3.5 h-3.5" aria-hidden="true" />{savingUserId === user.user_id ? 'Saving…' : 'Save'}</button></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
          <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex items-center justify-between"><p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] flex items-center gap-2.5"><IosIcon icon={CreditCard} color="green" size="compact" />Recent Storefront Orders</p><span className="text-[13px] font-semibold text-[#15803D] flex items-center gap-1 tabular-nums"><IndianRupee className="w-3.5 h-3.5" aria-hidden="true" />{revenue.toLocaleString('en-IN')} GMV</span></div>
          {error ? <ErrorState /> : !orders ? <LoadingRows rows={5} /> : orders.length === 0 ? <EmptyState title="No storefront orders yet" sub="Customer orders placed on merchant storefronts will appear here." /> : <div className="overflow-x-auto"><table className="w-full min-w-[640px]"><thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]"><tr><th className={TH}>Customer</th><th className={TH}>Product</th><th className={TH}>Amount</th><th className={TH}>Status</th><th className={TH}>Date</th></tr></thead><tbody className="divide-y divide-[#E5E5EA]">{orders.slice(0, 20).map((order) => <tr key={order.id} className="hover:bg-[#F2F2F7]/60 transition-colors"><td className={`${TD} font-semibold text-[#1C1C1E]`}>{order.customer_name || '—'}</td><td className={`${TD} text-[#3C3C43]`}>{order.product_name || '—'}</td><td className={`${TD} font-semibold text-[#15803D] tabular-nums`}>₹{(order.total_amount || 0).toLocaleString('en-IN')}</td><td className={TD}><Badge tone={(order.status || '').toLowerCase() === 'paid' ? 'green' : 'amber'}>{order.status || 'Pending'}</Badge></td><td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(order.created_at)}</td></tr>)}</tbody></table></div>}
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
