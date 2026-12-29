import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import useSWR from 'swr';
import QRCode from 'qrcode';
import {
  Printer,
  Copy,
  Check,
  Sparkles,
  QrCode,
  Link2,
  Download,
  ExternalLink,
  UtensilsCrossed,
  Plus,
  Minus,
  Globe,
  Trash2,
  Pencil,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Profile } from '../../types';
import { QrCodeCard } from '../../components/common/QrCodeCard';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { iosToast } from '../../lib/iosToastStore';
import { triggerHaptic } from '../../lib/haptics';
import {
  addCafeTable,
  deleteCafeTable,
  fetchMyCafeTables,
  getNextAvailableTableNumber,
  renderTableQrPosterDataUrl,
  syncCafeTableCount,
  updateCafeTable,
  type CafeTableRow,
} from '../../lib/cafeTables';
import { fetchMyWebsites } from '../../lib/websites';

interface TableQrTileProps {
  table: CafeTableRow;
  baseUrl: string;
  businessName: string;
  username: string;
  busy: boolean;
  onRename: (table: CafeTableRow, nextLabel: string) => Promise<void>;
  onToggleActive: (table: CafeTableRow) => Promise<void>;
  onDelete: (table: CafeTableRow) => Promise<void>;
}

const TableQrTile: React.FC<TableQrTileProps> = ({
  table,
  baseUrl,
  businessName,
  username,
  busy,
  onRename,
  onToggleActive,
  onDelete,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(table.label);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const tableUrl = `${baseUrl}?table=${table.table_number}`;

  useEffect(() => {
    setDraftLabel(table.label);
  }, [table.label]);

  useEffect(() => {
    QRCode.toDataURL(tableUrl, {
      width: 320,
      margin: 1.5,
      color: { dark: '#1F1612', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [tableUrl]);

  const handleDownloadPoster = async () => {
    triggerHaptic('selection');
    setDownloading(true);
    try {
      const poster = await renderTableQrPosterDataUrl({
        url: tableUrl,
        businessName,
        tableLabel: table.label,
      });
      const a = document.createElement('a');
      a.href = poster;
      a.download = `${username}-table-${table.table_number}-standee.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      triggerHaptic('success');
      iosToast.saved('QR Downloaded', `${table.label} print-ready card saved.`);
    } catch {
      iosToast.error('Download Failed', 'Could not generate table QR PNG.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = () => {
    triggerHaptic('selection');
    navigator.clipboard?.writeText(tableUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draftLabel.trim();
    if (!clean || clean === table.label) {
      setEditing(false);
      setDraftLabel(table.label);
      return;
    }
    await onRename(table, clean);
    setEditing(false);
  };

  return (
    <div
      className={`d21-settings-card bg-white dark:bg-[#141416] rounded-[18px] p-4 flex flex-col items-center text-center break-inside-avoid transition-opacity ${
        table.is_active ? '' : 'border border-dashed border-[#c7c7cc] dark:border-white/20 opacity-75 print:hidden'
      }`}
    >
      {editing ? (
        <form onSubmit={handleSaveLabel} className="w-full flex items-center gap-1.5 mb-1">
          <input
            type="text"
            autoFocus
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
            maxLength={40}
            aria-label="Edit table name"
            className="flex-1 min-w-0 h-8 px-2.5 rounded-[10px] border border-[#007AFF] bg-[#f7f8fa] dark:bg-[#1c1c1e] text-[#17181c] dark:text-white text-[12px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
          />
          <Button type="submit" variant="primary" size="sm" isDisabled={busy} label="Save" />
        </form>
      ) : (
        <div className="flex items-center gap-1.5">
          <Badge
            variant="warning"
            label={table.label}
            icon={<UtensilsCrossed className="w-3 h-3" aria-hidden="true" />}
          />
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setEditing(true);
            }}
            aria-label={`Rename ${table.label}`}
            className="w-7 h-7 inline-flex items-center justify-center rounded-[8px] text-[#8e8e93] hover:text-[#007AFF] dark:hover:text-[#0A84FF] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] cursor-pointer print:hidden"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <p className="d21-display text-[13px] font-semibold text-[#17181c] dark:text-white mt-1.5 truncate max-w-full">
        {businessName}
      </p>

      <div className="qr-light-surface my-3 p-2.5 bg-white dark:bg-white rounded-[14px] border border-[#e5e8ed]">
        {qrUrl ? (
          <img
            src={qrUrl}
            alt={`QR code for ${table.label}`}
            className="w-32 h-32 mx-auto"
          />
        ) : (
          <div className="w-32 h-32 rounded-lg bg-[#f7f8fa] animate-pulse" />
        )}
      </div>

      <p className="text-[11px] font-medium text-[#646b78] dark:text-[#8e8e93] mb-3">
        {table.is_active ? 'Scan to open menu & order' : 'Hidden from menu picker'}
      </p>

      <div className="flex items-center gap-1.5 w-full print:hidden">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${table.label} URL`}
          className="flex-1 h-8 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[11.5px] font-semibold text-[#17181c] dark:text-[#f4f4f5] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          {copied ? <Check className="w-3 h-3 text-[#34C759]" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
          {copied ? 'Copied' : 'Link'}
        </button>
        <button
          type="button"
          onClick={handleDownloadPoster}
          disabled={!qrUrl || downloading}
          title="Download printable Table Tent PNG"
          aria-label={`Download printable QR for ${table.label}`}
          className="w-8 h-8 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5] inline-flex items-center justify-center cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Download className="w-3.5 h-3.5" aria-hidden="true" />}
        </button>
        <a
          href={tableUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Test table menu link"
          aria-label={`Open ${table.label} menu`}
          onClick={() => triggerHaptic('selection')}
          className="w-8 h-8 rounded-[10px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#007AFF] dark:text-[#0A84FF] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="flex items-center justify-between gap-1.5 w-full mt-2.5 pt-2.5 border-t border-[#e5e8ed] dark:border-white/[0.08] print:hidden">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            triggerHaptic('selection');
            void onToggleActive(table);
          }}
          className="min-h-[28px] px-1.5 rounded-md text-[11.5px] font-medium text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          {table.is_active ? <Eye className="w-3 h-3" aria-hidden="true" /> : <EyeOff className="w-3 h-3" aria-hidden="true" />}
          {table.is_active ? 'Active' : 'Paused'}
        </button>

        {confirmDelete ? (
          <span className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[28px] px-2 rounded-md text-[11px] font-semibold text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              No
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                triggerHaptic('warning');
                await onDelete(table);
                setConfirmDelete(false);
              }}
              className="min-h-[28px] text-[11px] font-semibold text-white bg-[#FF3B30] hover:bg-[#e0332a] px-2.5 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
            >
              Remove
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              triggerHaptic('warning');
              setConfirmDelete(true);
            }}
            aria-label={`Remove ${table.label}`}
            className="min-h-[28px] px-1.5 rounded-md text-[11.5px] font-medium text-[#FF3B30] dark:text-[#FF453A] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
          >
            <Trash2 className="w-3 h-3" aria-hidden="true" />
            Remove
          </button>
        )}
      </div>
    </div>
  );
};

export const QrCodePage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const [copied, setCopied] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('auto');

  const profileId = profile?.id || '';
  const ownerId = profile?.user_id || '';
  const {
    data: tables = [],
    isLoading: tablesLoading,
    mutate: mutateTables,
  } = useSWR(profileId ? ['cafe-tables', profileId] : null, () => fetchMyCafeTables(profileId), {
    revalidateOnFocus: false,
  });

  const { data: myWebsites = [] } = useSWR(
    ownerId ? 'my-websites' : null,
    () => fetchMyWebsites(),
    { revalidateOnFocus: false },
  );

  if (!profile) {
    return (
      <div className="p-8 text-center text-[14px] text-[#646b78] dark:text-[#8e8e93]">
        Loading QR Code generator...
      </div>
    );
  }

  const cafeFirstWebsite = myWebsites.find((w) => w.template_id === 'roast-craft-cafe') || myWebsites[0] || null;
  const resolvedSite =
    selectedTargetId === 'profile'
      ? null
      : selectedTargetId === 'auto'
        ? cafeFirstWebsite
        : myWebsites.find((w) => w.id === selectedTargetId) || null;

  const username = (resolvedSite?.slug || profile.username || '').trim();
  const hasUsername = username.length > 0;
  const fullUrl = hasUsername
    ? resolvedSite
      ? `${window.location.origin}/site/${resolvedSite.slug}`
      : `${window.location.origin}/${username}`
    : '';
  const businessName = resolvedSite?.name || profile.business_name || username;
  const activeTablesCount = tables.filter((t) => t.is_active).length;

  const handleCopy = () => {
    if (!fullUrl) return;
    triggerHaptic('selection');
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    if (!hasUsername) return;
    triggerHaptic('selection');
    window.print();
  };

  const handleAddTable = async (labelOverride?: string) => {
    if (!ownerId || !profileId) return;
    triggerHaptic('selection');
    setBusy(true);
    try {
      const nextNum = getNextAvailableTableNumber(tables);
      const label = (labelOverride ?? customLabel).trim() || `Table ${nextNum}`;
      await addCafeTable({ ownerId, profileId, tableNumber: nextNum, label });
      setCustomLabel('');
      await mutateTables();
      triggerHaptic('success');
      iosToast.saved('Table Added', `${label} QR code is ready to print.`);
    } catch (err) {
      iosToast.error('Could Not Add Table', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetTableCount = async (targetCount: number) => {
    if (!ownerId || !profileId) return;
    triggerHaptic('selection');
    setBusy(true);
    try {
      await syncCafeTableCount({ ownerId, profileId, targetCount, existing: tables });
      await mutateTables();
      triggerHaptic('success');
      iosToast.saved('Tables Updated', `Active tables set to ${Math.max(0, targetCount)}.`);
    } catch (err) {
      iosToast.error('Update Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (table: CafeTableRow, nextLabel: string) => {
    setBusy(true);
    try {
      await updateCafeTable(table.id, { label: nextLabel });
      await mutateTables();
      triggerHaptic('success');
      iosToast.saved('Table Renamed', `Updated to "${nextLabel}".`);
    } catch (err) {
      iosToast.error('Rename Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (table: CafeTableRow) => {
    setBusy(true);
    try {
      await updateCafeTable(table.id, { is_active: !table.is_active });
      await mutateTables();
    } catch (err) {
      iosToast.error('Update Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (table: CafeTableRow) => {
    setBusy(true);
    try {
      await deleteCafeTable(table.id);
      await mutateTables();
      iosToast.deleted('Table Removed', `${table.label} deleted.`);
    } catch (err) {
      iosToast.error('Remove Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl space-y-6">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="d21-settings-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px] print:hidden">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={QrCode} color="teal" size="feature" />
            <div>
              <Heading
                level={1}
                className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white"
              >
                QR Code &amp; Table Manager
              </Heading>
              <Text type="supporting" color="secondary" as="p" className="mt-0.5 text-[13.5px] text-[#646b78] dark:text-[#8e8e93]">
                Add, rename, or remove tables anytime — download or print scannable Table Tent QR codes.
              </Text>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              disabled={!hasUsername}
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-medium text-[#17181c] dark:text-[#f4f4f5] whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
            >
              {copied ? <Check className="w-4 h-4 text-[#34C759]" aria-hidden="true" /> : <Copy className="w-4 h-4 text-[#646b78] dark:text-[#8e8e93]" aria-hidden="true" />}
              <span>{copied ? 'Copied' : 'Copy URL'}</span>
            </button>
            <button
              type="button"
              disabled={!hasUsername}
              onClick={handlePrint}
              className="d21-btn-primary inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-[12px] text-[13.5px] font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4 text-white" aria-hidden="true" />
              <span>Print All Tables</span>
            </button>
          </div>
        </div>
      </ScrollReveal>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:hidden">
        <ScrollReveal direction="left" distance={36} amount={0.1} className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-sm">
            {hasUsername ? (
              <div id="printable-standee-section">
                <QrCodeCard profile={profile} />
              </div>
            ) : (
              <div className="d21-settings-card bg-white dark:bg-[#141416] rounded-[18px] border border-dashed border-[#c7c7cc] dark:border-white/20 p-8 text-center">
                <div className="flex justify-center mb-3">
                  <IosIcon icon={QrCode} color="teal" size="feature" />
                </div>
                <Heading level={2} className="d21-display text-[16px] font-semibold text-[#17181c] dark:text-white">
                  Set your page address first
                </Heading>
                <Text type="supporting" color="secondary" as="p" className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#8e8e93]">
                  Choose a public username in Settings to generate a scannable QR standee for your business.
                </Text>
              </div>
            )}
          </div>
        </ScrollReveal>

        <div className="lg:col-span-5 space-y-4">
          <ScrollReveal direction="right" distance={34} amount={0.12}>
            <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[18px]">
              <div className="flex items-center gap-3 mb-3.5">
                <IosIcon icon={Sparkles} color="orange" size="row" />
                <Heading level={2} className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                  How Table QR Ordering Works
                </Heading>
              </div>
              <ol className="space-y-3 text-[13.5px] text-[#454a54] dark:text-[#d4d4d8] leading-[1.45]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] mt-0.5 shrink-0">01.</span>
                  <span>
                    <strong className="font-semibold text-[#17181c] dark:text-white">Add or Remove Tables:</strong> Every table is saved to your account — add a rooftop seat or remove a closed table anytime.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] mt-0.5 shrink-0">02.</span>
                  <span>
                    <strong className="font-semibold text-[#17181c] dark:text-white">Download &amp; Print:</strong> Tap the download icon on any card for a print-ready Table Tent PNG, or press Print All Tables.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] mt-0.5 shrink-0">03.</span>
                  <span>
                    <strong className="font-semibold text-[#17181c] dark:text-white">Instant Orders:</strong> Scanning a table QR opens the menu with that exact table selected and sends orders straight to Dashboard → Orders.
                  </span>
                </li>
              </ol>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" distance={34} delay={0.08} amount={0.1} margin="0px 0px 0px 0px">
            <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[18px]">
              <div className="flex items-center gap-3 mb-3">
                <IosIcon icon={Link2} color="blue" size="row" />
                <Heading level={2} className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                  Direct Link
                </Heading>
              </div>
              <div className="p-3.5 bg-[#f7f8fa] dark:bg-[#1c1c1e] rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.08] font-mono text-[13px] text-[#17181c] dark:text-white break-all select-all">
                {hasUsername ? fullUrl : 'Not set yet — configure your page URL in Settings'}
              </div>
              <HairlineAccent
                figure="hub"
                surface="muted"
                showReadout
                caption="Counter & table QR routing"
                label="Interactive QR routing hub"
                className="mt-4 rounded-[14px] border border-[#e5e8ed] dark:border-white/[0.08] p-3"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* Persistent Owner Table QR Manager */}
      {hasUsername && (
        <section className="space-y-4">
          <div className="d21-settings-card bg-white dark:bg-[#141416] p-5 rounded-[18px] space-y-4 print:hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IosIcon icon={UtensilsCrossed} color="orange" size="feature" />
                <div>
                  <Heading level={2} className="d21-display text-[18px] font-bold tracking-[-0.015em] text-[#17181c] dark:text-white">
                    Your Café Tables ({activeTablesCount} active / {tables.length} total)
                  </Heading>
                  <Text type="supporting" color="secondary" as="p" className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">
                    Only active tables appear on your public menu — adjust table count or hide individual tables anytime.
                  </Text>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Exact Table Count Stepper */}
                <div className="inline-flex items-center rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.08] bg-[#f7f8fa] dark:bg-[#1c1c1e] p-1 gap-1">
                  <button
                    type="button"
                    disabled={busy || activeTablesCount <= 0}
                    onClick={() => handleSetTableCount(Math.max(0, activeTablesCount - 1))}
                    aria-label="Decrease active tables"
                    className="w-7 h-7 rounded-[9px] bg-white dark:bg-[#2c2c2e] border border-[#e5e8ed] dark:border-white/[0.08] flex items-center justify-center text-[#17181c] dark:text-white hover:bg-[#ebedf2] dark:hover:bg-white/[0.15] disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-2.5 text-[12.5px] font-semibold text-[#17181c] dark:text-white tabular-nums">
                    {activeTablesCount} {activeTablesCount === 1 ? 'Table' : 'Tables'}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSetTableCount(activeTablesCount + 1)}
                    aria-label="Increase active tables"
                    className="w-7 h-7 rounded-[9px] bg-white dark:bg-[#2c2c2e] border border-[#e5e8ed] dark:border-white/[0.08] flex items-center justify-center text-[#17181c] dark:text-white hover:bg-[#ebedf2] dark:hover:bg-white/[0.15] disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {[2, 4, 6, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={busy}
                    onClick={() => handleSetTableCount(n)}
                    className={`h-9 px-3 rounded-[11px] border text-[12.5px] font-semibold cursor-pointer disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] ${
                      activeTablesCount === n
                        ? 'border-[#007AFF] bg-[#007AFF]/12 text-[#007AFF] dark:text-[#0A84FF]'
                        : 'border-[#e5e8ed] dark:border-white/[0.08] bg-[#f7f8fa] dark:bg-[#1c1c1e] hover:bg-[#ebedf2] dark:hover:bg-white/[0.1] text-[#17181c] dark:text-[#f4f4f5]'
                    }`}
                  >
                    {n} Tables
                  </button>
                ))}
              </div>
            </div>

            {myWebsites.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-3 border-t border-[#e5e8ed] dark:border-white/[0.08]">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#454a54] dark:text-[#d4d4d8] shrink-0">
                  <Globe className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" aria-hidden="true" />
                  QR Destination Website:
                </span>
                <select
                  value={resolvedSite ? resolvedSite.id : 'profile'}
                  onChange={(e) => {
                    triggerHaptic('selection');
                    setSelectedTargetId(e.target.value);
                  }}
                  aria-label="Select QR destination website"
                  className="h-9.5 px-3 rounded-[11px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] text-[13px] font-medium text-[#17181c] dark:text-white outline-none focus:border-[#007AFF] focus-visible:ring-2 focus-visible:ring-[#007AFF]/30 cursor-pointer"
                >
                  {myWebsites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name || site.slug} (/site/{site.slug})
                    </option>
                  ))}
                  {profile.username && (
                    <option value="profile">
                      Main Profile (/{profile.username})
                    </option>
                  )}
                </select>
              </div>
            )}

            {/* Add Custom or Next Table Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAddTable();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                maxLength={40}
                placeholder={`Optional name (e.g. Window Seat, Rooftop 1) — defaults to Table ${getNextAvailableTableNumber(tables)}`}
                aria-label="New table label"
                className="flex-1 h-10 px-3.5 rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#636366] focus:border-[#007AFF] text-[13.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#007AFF]/30"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                isDisabled={busy}
                label="Add Table"
                icon={busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
              />
            </form>
          </div>

          {tablesLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="d21-settings-card h-64 rounded-[18px] bg-white dark:bg-[#141416] animate-pulse" />
              ))}
            </div>
          ) : tables.length === 0 ? (
            <div className="d21-settings-card bg-white dark:bg-[#141416] rounded-[18px] border border-dashed border-[#c7c7cc] dark:border-white/20 p-10 text-center space-y-2 print:hidden">
              <UtensilsCrossed className="w-7 h-7 text-[#C26D3A] mx-auto opacity-80" />
              <p className="d21-display text-[15px] font-semibold text-[#17181c] dark:text-white">No tables added yet</p>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] max-w-md mx-auto">
                Click <strong>Add Table</strong> or use <strong>4 Tables</strong> above to generate persistent QR standees you can download and print for each table.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {tables.map((table) => (
                <TableQrTile
                  key={table.id}
                  table={table}
                  baseUrl={fullUrl}
                  businessName={businessName}
                  username={username}
                  busy={busy}
                  onRename={handleRename}
                  onToggleActive={handleToggleActive}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
