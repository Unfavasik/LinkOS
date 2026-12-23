import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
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
} from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Profile } from '../../types';
import { QrCodeCard } from '../../components/common/QrCodeCard';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

interface TableQrTileProps {
  tableNumber: number;
  baseUrl: string;
  businessName: string;
  username: string;
}

const TableQrTile: React.FC<TableQrTileProps> = ({
  tableNumber,
  baseUrl,
  businessName,
  username,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const tableUrl = `${baseUrl}?table=${tableNumber}`;

  useEffect(() => {
    QRCode.toDataURL(tableUrl, {
      width: 320,
      margin: 1.5,
      color: { dark: '#1F1612', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [tableUrl]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${username}-table-${tableNumber}-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(tableUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E5E5EA] p-4 flex flex-col items-center text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] break-inside-avoid">
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C26D3A]/12 text-[#8F471F] text-[11px] font-bold uppercase tracking-[0.06em]">
        <UtensilsCrossed className="w-3 h-3" aria-hidden="true" />
        Table {tableNumber}
      </span>
      <p className="text-[13px] font-semibold text-[#1C1C1E] mt-1.5 truncate max-w-full">
        {businessName}
      </p>
      <div className="my-3 p-2 bg-[#FAF5EF] rounded-xl border border-[#E5E5EA]">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR code for Table ${tableNumber}`}
            className="w-32 h-32 mx-auto"
          />
        ) : (
          <div className="w-32 h-32 rounded-lg bg-[#F2F2F7] animate-pulse" />
        )}
      </div>
      <p className="text-[11px] font-medium text-[#6B7280] mb-3">
        Scan to open menu &amp; order
      </p>
      <div className="flex items-center gap-1.5 w-full print:hidden">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy Table ${tableNumber} URL`}
          className="flex-1 h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[11.5px] font-semibold text-[#1C1C1E] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-[#34C759]" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Link'}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={!dataUrl}
          aria-label={`Download Table ${tableNumber} QR`}
          className="w-8 h-8 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[#1C1C1E] inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
        <a
          href={tableUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open Table ${tableNumber} menu`}
          className="w-8 h-8 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[#007AFF] inline-flex items-center justify-center"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
};

export const QrCodePage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const [copied, setCopied] = useState(false);
  const [tableCount, setTableCount] = useState<number>(6);

  if (!profile) {
    return (
      <div className="p-8 text-center text-[14px] text-[#6B7280]">
        Loading QR Code generator...
      </div>
    );
  }

  const username = (profile.username || '').trim();
  const hasUsername = username.length > 0;
  const fullUrl = hasUsername ? `${window.location.origin}/${username}` : '';

  const handleCopy = () => {
    if (!fullUrl) return;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    if (!hasUsername) return;
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA] print:hidden">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={QrCode} color="teal" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                QR Code &amp; Table Standees
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                Generate counter standees and per-table QR codes for instant café menu ordering.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="md"
              isDisabled={!hasUsername}
              label={copied ? 'Copied' : 'Copy URL'}
              icon={copied ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4" />}
              onClick={handleCopy}
            />
            <Button
              variant="primary"
              size="md"
              isDisabled={!hasUsername}
              label="Print QR Codes"
              icon={<Printer className="w-4 h-4" />}
              onClick={handlePrint}
            />
          </div>
        </div>
      </ScrollReveal>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:hidden">
        {/* Standee Card Preview */}
        <ScrollReveal direction="left" distance={36} amount={0.1} className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-sm">
            {hasUsername ? (
              <div id="printable-standee-section">
                <QrCodeCard profile={profile} />
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-[#C7C7CC] p-8 text-center">
                <div className="flex justify-center mb-3">
                  <IosIcon icon={QrCode} color="teal" size="feature" />
                </div>
                <h2 className="text-[16px] font-semibold text-[#1C1C1E]">Set your page address first</h2>
                <p className="text-[13.5px] text-[#6B7280] mt-1">
                  Choose a public username in Settings to generate a scannable QR standee for your business.
                </p>
              </div>
            )}
          </div>
        </ScrollReveal>

        {/* Placement Guide & Direct Link */}
        <div className="lg:col-span-5 space-y-4">
          <ScrollReveal direction="right" distance={34} amount={0.12}>
            <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
              <div className="flex items-center gap-3 mb-3.5">
                <IosIcon icon={Sparkles} color="orange" size="row" />
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Table &amp; Counter Best Practices
                </h2>
              </div>
              <ol className="space-y-3 text-[14px] text-[#3C3C43] leading-[1.45]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] mt-0.5 shrink-0">01.</span>
                  <span>
                    <strong className="font-semibold text-[#1C1C1E]">Per-Table QR Tents:</strong> Print a unique QR for each café table so orders automatically include the exact table number.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] mt-0.5 shrink-0">02.</span>
                  <span>
                    <strong className="font-semibold text-[#1C1C1E]">Live Dashboard Orders:</strong> Every scan-and-order lands straight in Dashboard → Orders with a Table badge.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-[#007AFF] mt-0.5 shrink-0">03.</span>
                  <span>
                    <strong className="font-semibold text-[#1C1C1E]">Packaging &amp; Counter:</strong> Place the main QR on takeaway bags or billing counters for repeat orders.
                  </span>
                </li>
              </ol>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" distance={34} delay={0.08} amount={0.1} margin="0px 0px 0px 0px">
            <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA]">
              <div className="flex items-center gap-3 mb-3">
                <IosIcon icon={Link2} color="blue" size="row" />
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Direct Link
                </h2>
              </div>
              <div className="p-3.5 bg-[#F2F2F7] rounded-xl border border-[#E5E5EA] font-mono text-[13px] text-[#1C1C1E] break-all select-all">
                {hasUsername ? fullUrl : 'Not set yet — configure your page URL in Settings'}
              </div>
              <p className="text-[13px] text-[#6B7280] mt-2 leading-[1.45]">
                Append <span className="font-mono font-semibold text-[#1C1C1E]">?table=1</span> (or generate below) to pre-select a café table automatically.
              </p>
              <HairlineAccent
                figure="hub"
                surface="muted"
                showReadout
                caption="Counter QR routing"
                label="Interactive QR routing hub"
                className="mt-4 rounded-xl border border-[#E5E5EA] p-3"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* Café & Restaurant Per-Table QR Generator */}
      {hasUsername && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-[#E5E5EA] print:hidden">
            <div className="flex items-center gap-3">
              <IosIcon icon={UtensilsCrossed} color="orange" size="feature" />
              <div>
                <h2 className="text-[18px] font-bold tracking-[-0.01em] text-[#111827]">
                  Café Table QR Codes
                </h2>
                <p className="text-[13px] text-[#6B7280]">
                  Each QR opens your menu with the table number auto-selected — orders go straight to Dashboard → Orders.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {[4, 6, 8, 12].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTableCount(preset)}
                  className={`h-9 px-3 rounded-xl text-[13px] font-semibold border transition-colors cursor-pointer ${
                    tableCount === preset
                      ? 'bg-[#2A1B14] text-white border-[#2A1B14]'
                      : 'bg-[#F2F2F7] text-[#1C1C1E] border-[#E5E5EA] hover:bg-[#E5E5EA]'
                  }`}
                >
                  {preset} Tables
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={20}
                value={tableCount}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                  setTableCount(v);
                }}
                aria-label="Number of tables"
                className="w-16 h-9 px-2.5 rounded-xl border border-[#E5E5EA] bg-white text-[13px] font-semibold text-center tabular-nums outline-none focus:border-[#007AFF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: tableCount }, (_, i) => (
              <TableQrTile
                key={i + 1}
                tableNumber={i + 1}
                baseUrl={fullUrl}
                businessName={profile.business_name || username}
                username={username}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
