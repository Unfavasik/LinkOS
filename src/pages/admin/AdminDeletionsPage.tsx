import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Clock, CheckCircle2, XCircle, AlertTriangle, Loader2, ShieldAlert } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { iosToast } from '../../lib/iosToastStore';
import {
  PageHeader,
  Badge,
  EmptyState,
  LoadingRows,
  ErrorState,
  SearchInput,
  PANEL,
  TH,
  TD,
  fmtDate,
} from './AdminShared';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

interface DeletionRequestRow {
  id: string;
  user_id: string;
  email: string | null;
  username: string | null;
  business_name: string | null;
  reason: string | null;
  details: string | null;
  status: string;
  requested_at: string;
  scheduled_purge_at: string;
  cancelled_at: string | null;
  completed_at: string | null;
}

async function fetchDeletionRequests(): Promise<DeletionRequestRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('account_deletion_requests')
    .select(
      'id, user_id, email, username, business_name, reason, details, status, requested_at, scheduled_purge_at, cancelled_at, completed_at',
    )
    .order('requested_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as DeletionRequestRow[];
}

function formatCountdown(iso: string): { text: string; overdue: boolean } {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return { text: 'Overdue (awaiting next hourly purge)', overdue: true };
  const totalHours = Math.ceil(diffMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return { text: `${days}d ${hours}h left`, overdue: false };
  return { text: `${totalHours}h left`, overdue: false };
}

export const AdminDeletionsPage: React.FC = () => {
  const { data: rows, error, mutate } = useSWR('admin-deletion-requests', fetchDeletionRequests);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const list = rows ?? [];
    const pending = list.filter((r) => r.status === 'pending').length;
    const overdue = list.filter(
      (r) => r.status === 'pending' && new Date(r.scheduled_purge_at).getTime() <= Date.now(),
    ).length;
    const completed = list.filter((r) => r.status === 'completed').length;
    return { pending, overdue, completed };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return (
        (r.email || '').toLowerCase().includes(q) ||
        (r.username || '').toLowerCase().includes(q) ||
        (r.business_name || '').toLowerCase().includes(q) ||
        (r.reason || '').toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  const cancelRequest = async (row: DeletionRequestRow) => {
    if (!supabase) return;
    setBusyId(row.id);
    try {
      const { error: rpcError } = await supabase.rpc('admin_cancel_account_deletion', {
        p_request_id: row.id,
      });
      if (rpcError) throw rpcError;
      setConfirmCancelId(null);
      iosToast.saved('Deletion Cancelled', `${row.email || row.username || 'Account'} will not be purged.`);
      await mutate();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not cancel deletion request.';
      iosToast.error('Action Failed', msg);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Deletion Requests"
        subtitle="Track 7-day account deletion requests. Expired requests are automatically purged every hour by pg_cron."
        actions={
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Search deletion requests"
            placeholder="Search email, @username, reason..."
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-5">
        {([
          { label: 'Pending (7-Day Grace)', value: stats.pending, icon: Clock, color: 'orange' as IosIconColor },
          { label: 'Overdue', value: stats.overdue, icon: AlertTriangle, color: 'red' as IosIconColor },
          { label: 'Completed Purges', value: stats.completed, icon: CheckCircle2, color: 'green' as IosIconColor },
        ] as const).map(({ label, value, icon, color }, idx) => (
          <ScrollReveal key={label} direction="down" distance={24} delay={idx * 0.04} amount={0.1} margin="0px 0px 0px 0px">
            <div className={`${PANEL} p-4 flex items-center gap-3`}>
              <IosIcon icon={icon} color={color} size="feature" />
              <div>
                <p className="text-[22px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums leading-tight">
                  {value}
                </p>
                <p className="text-[13px] font-medium text-[#6B7280]">{label}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <div className="mb-4 rounded-2xl bg-[#F2F2F7] border border-[#E5E5EA] px-4 py-3 flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 text-[#007AFF] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-[13px] text-[#3C3C43] leading-relaxed">
          Automatic purge schedule: <span className="font-mono font-semibold">15 * * * *</span> (<span className="font-medium">linkos-hourly-account-deletion-purge</span>). Cancel any pending request below if a user asks to keep their account before the 7-day countdown ends.
        </p>
      </div>

      <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3 border-b border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            Account Deletion Queue
          </p>
          <SegmentedControl
            label="Filter deletion requests"
            value={filter}
            onChange={(v) =>
              setFilter(v === 'pending' || v === 'completed' || v === 'cancelled' ? v : 'all')
            }
            size="sm"
          >
            <SegmentedControlItem value="all" label="All" />
            <SegmentedControlItem value="pending" label="Pending" />
            <SegmentedControlItem value="completed" label="Completed" />
            <SegmentedControlItem value="cancelled" label="Cancelled" />
          </SegmentedControl>
        </div>

        {error ? (
          <ErrorState />
        ) : !rows ? (
          <LoadingRows rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No deletion requests"
            sub={query || filter !== 'all' ? 'Try changing your filter or search query.' : 'No users have requested account deletion.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Account</th>
                  <th className={TH}>Reason</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Requested / Purge</th>
                  <th className={`${TH} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {filtered.map((row) => {
                  const isBusy = busyId === row.id;
                  const countdown = row.status === 'pending' ? formatCountdown(row.scheduled_purge_at) : null;
                  const tone =
                    row.status === 'completed'
                      ? 'green'
                      : row.status === 'cancelled'
                      ? 'slate'
                      : countdown?.overdue
                      ? 'red'
                      : 'amber';
                  return (
                    <tr key={row.id} className="hover:bg-[#F2F2F7]/50 transition-colors">
                      <td className={TD}>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1C1C1E] truncate">
                            {row.business_name || row.username || 'Unknown Account'}
                          </p>
                          <p className="text-[12.5px] text-[#6B7280] truncate">
                            {row.email || '—'}{row.username ? ` · @${row.username}` : ''}
                          </p>
                        </div>
                      </td>
                      <td className={TD}>
                        <div className="max-w-[240px]">
                          <p className="text-[13.5px] text-[#1C1C1E] truncate">
                            {row.reason || 'No reason provided'}
                          </p>
                          {row.details && (
                            <p className="text-[12px] text-[#6B7280] line-clamp-2 mt-0.5">
                              {row.details}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className={TD}>
                        <Badge tone={tone}>
                          <span className="capitalize">{row.status}</span>
                        </Badge>
                        {countdown && (
                          <p className={`text-[11.5px] mt-1 tabular-nums ${countdown.overdue ? 'text-[#FF3B30] font-semibold' : 'text-[#6B7280]'}`}>
                            {countdown.text}
                          </p>
                        )}
                      </td>
                      <td className={`${TD} text-[12.5px] text-[#6B7280] tabular-nums`}>
                        <p>Req: {fmtDate(row.requested_at)}</p>
                        <p className="mt-0.5">
                          {row.status === 'completed'
                            ? `Purged: ${fmtDate(row.completed_at)}`
                            : row.status === 'cancelled'
                            ? `Cancelled: ${fmtDate(row.cancelled_at)}`
                            : `Due: ${fmtDate(row.scheduled_purge_at)}`}
                        </p>
                      </td>
                      <td className={`${TD} text-right`}>
                        {row.status !== 'pending' ? (
                          <span className="text-[12px] text-[#8E8E93]">—</span>
                        ) : confirmCancelId === row.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelId(null)}
                              className="h-8 px-2.5 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] text-[12px] font-semibold text-[#1C1C1E] cursor-pointer"
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => cancelRequest(row)}
                              className="h-8 px-2.5 rounded-lg bg-[#007AFF] hover:bg-[#0066D6] text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                              Confirm Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(row.id)}
                            className="h-8 px-3 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[12px] font-semibold text-[#1C1C1E] cursor-pointer disabled:opacity-50"
                          >
                            Cancel Deletion
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDeletionsPage;
