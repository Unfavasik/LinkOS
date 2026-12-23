import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Globe, CheckCircle2, Clock, Trash2, ExternalLink, AlertTriangle, Loader2 } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { getConfiguredPlatformHost } from '../../lib/siteConfig';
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

interface DomainRow {
  id: string;
  website_id: string;
  domain: string;
  verified: boolean | null;
  status: string | null;
  created_at: string;
  updated_at: string | null;
  websites?: { name: string | null; slug: string | null; status: string | null } | null;
}

async function fetchDomains(): Promise<DomainRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('website_domains')
    .select('id, website_id, domain, verified, status, created_at, updated_at, websites(name, slug, status)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as DomainRow[];
}

export const AdminDomainsPage: React.FC = () => {
  const { data: domains, error, mutate } = useSWR('admin-website-domains', fetchDomains);
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const list = domains ?? [];
    const verified = list.filter((d) => Boolean(d.verified)).length;
    const pending = list.length - verified;
    return { total: list.length, verified, pending };
  }, [domains]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (domains ?? []).filter((d) => {
      if (filter === 'verified' && !d.verified) return false;
      if (filter === 'pending' && d.verified) return false;
      if (!q) return true;
      const siteName = (d.websites?.name || '').toLowerCase();
      const siteSlug = (d.websites?.slug || '').toLowerCase();
      return d.domain.toLowerCase().includes(q) || siteName.includes(q) || siteSlug.includes(q);
    });
  }, [domains, filter, query]);

  const setDomainStatus = async (row: DomainRow, nextVerified: boolean, nextStatus: 'verified' | 'pending' | 'failed') => {
    if (!supabase) return;
    setBusyId(row.id);
    try {
      const { error: rpcError } = await supabase.rpc('admin_set_website_domain_status', {
        p_domain_id: row.id,
        p_verified: nextVerified,
        p_status: nextStatus,
      });
      if (rpcError) throw rpcError;
      iosToast.saved('Domain Updated', `${row.domain} marked as ${nextStatus}.`);
      await mutate();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update domain status.';
      iosToast.error('Update Failed', msg);
    } finally {
      setBusyId(null);
    }
  };

  const deleteDomain = async (row: DomainRow) => {
    if (!supabase) return;
    setBusyId(row.id);
    try {
      const { error: delError } = await supabase.from('website_domains').delete().eq('id', row.id);
      if (delError) throw delError;
      setConfirmDeleteId(null);
      iosToast.saved('Domain Removed', `${row.domain} disconnected.`);
      await mutate();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not remove custom domain.';
      iosToast.error('Delete Failed', msg);
    } finally {
      setBusyId(null);
    }
  };

  const platformHost = getConfiguredPlatformHost();

  return (
    <div>
      <PageHeader
        title="Custom Domains"
        subtitle={`Review and verify merchant domains pointed to ${platformHost || 'your platform host'}.`}
        actions={
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Search custom domains"
            placeholder="Search domain, website, slug..."
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-5">
        {([
          { label: 'Total Domains', value: stats.total, icon: Globe, color: 'blue' as IosIconColor },
          { label: 'Verified', value: stats.verified, icon: CheckCircle2, color: 'green' as IosIconColor },
          { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'orange' as IosIconColor },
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

      <div className={`${PANEL} overflow-hidden`}>
        <div className="px-4 py-3 border-b border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            Connected Domains
          </p>
          <SegmentedControl
            label="Filter custom domains"
            value={filter}
            onChange={(v) => setFilter(v === 'pending' || v === 'verified' ? v : 'all')}
            size="sm"
          >
            <SegmentedControlItem value="all" label="All" />
            <SegmentedControlItem value="pending" label="Pending" />
            <SegmentedControlItem value="verified" label="Verified" />
          </SegmentedControl>
        </div>

        {error ? (
          <ErrorState />
        ) : !domains ? (
          <LoadingRows rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No custom domains found"
            sub={query || filter !== 'all' ? 'Try changing your filter or search query.' : 'Merchant custom domains connected in Settings will appear here.'}
            figure="router"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Domain</th>
                  <th className={TH}>Website</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Added</th>
                  <th className={`${TH} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {filtered.map((row) => {
                  const isBusy = busyId === row.id;
                  const statusLabel = row.verified ? 'Verified' : (row.status || 'pending');
                  const tone = row.verified ? 'green' : row.status === 'failed' ? 'red' : 'amber';
                  return (
                    <tr key={row.id} className="hover:bg-[#F2F2F7]/50 transition-colors">
                      <td className={TD}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13.5px] font-semibold text-[#1C1C1E]">
                            {row.domain}
                          </span>
                          <a
                            href={`https://${row.domain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${row.domain}`}
                            className="text-[#8E8E93] hover:text-[#007AFF] transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                      <td className={TD}>
                        <div className="min-w-0">
                          <p className="font-medium text-[#1C1C1E] truncate">
                            {row.websites?.name || 'Untitled Website'}
                          </p>
                          <p className="text-[12px] text-[#6B7280] font-mono truncate">
                            {row.websites?.slug ? `/${row.websites.slug}` : row.website_id}
                          </p>
                        </div>
                      </td>
                      <td className={TD}>
                        <Badge tone={tone}>
                          <span className="capitalize">{statusLabel}</span>
                        </Badge>
                      </td>
                      <td className={`${TD} text-[#6B7280] tabular-nums`}>
                        {fmtDate(row.created_at)}
                      </td>
                      <td className={`${TD} text-right`}>
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {confirmDeleteId === row.id ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 px-2.5 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] text-[12px] font-semibold text-[#1C1C1E] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => deleteDomain(row)}
                                className="h-8 px-2.5 rounded-lg bg-[#FF3B30] hover:bg-[#e0332a] text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                              >
                                {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                Remove
                              </button>
                            </>
                          ) : (
                            <>
                              {row.verified ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setDomainStatus(row, false, 'pending')}
                                  className="h-8 px-2.5 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[12px] font-semibold text-[#1C1C1E] cursor-pointer disabled:opacity-50"
                                >
                                  Mark Pending
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setDomainStatus(row, true, 'verified')}
                                    className="h-8 px-2.5 rounded-lg bg-[#34C759] hover:bg-[#2db34f] text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                    Verify
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setDomainStatus(row, false, 'failed')}
                                    className="h-8 px-2.5 rounded-lg border border-[#FF9500]/30 bg-[#FF9500]/10 hover:bg-[#FF9500]/20 text-[12px] font-semibold text-[#B45309] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Fail
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-label={`Remove ${row.domain}`}
                                onClick={() => setConfirmDeleteId(row.id)}
                                className="h-8 w-8 rounded-lg border border-[#FF3B30]/20 bg-[#FF3B30]/8 hover:bg-[#FF3B30]/15 text-[#FF3B30] inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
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

export default AdminDomainsPage;
