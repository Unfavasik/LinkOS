import QRCode from 'qrcode';
import { supabase, isSupabaseConfigured } from './supabase';

export interface CafeTableRow {
  id: string;
  owner_id?: string;
  profile_id: string;
  table_number: number;
  label: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function fetchMyCafeTables(profileId: string): Promise<CafeTableRow[]> {
  if (!isSupabaseConfigured || !supabase || !profileId) return [];
  const { data, error } = await supabase
    .from('cafe_tables')
    .select('*')
    .eq('profile_id', profileId)
    .order('table_number', { ascending: true });
  if (error) throw error;
  return (data ?? []) as CafeTableRow[];
}

export async function fetchPublicCafeTables(
  profileId: string,
  fallbackOwnerProfileId?: string,
): Promise<CafeTableRow[]> {
  if (!isSupabaseConfigured || !supabase || !profileId || profileId.startsWith('preview_')) {
    return [];
  }
  const { data, error } = await supabase
    .from('cafe_tables')
    .select('id, profile_id, table_number, label, is_active, created_at, updated_at')
    .eq('profile_id', profileId)
    .eq('is_active', true)
    .order('table_number', { ascending: true });
  if (!error && data && data.length > 0) {
    return data as CafeTableRow[];
  }
  if (fallbackOwnerProfileId && fallbackOwnerProfileId !== profileId) {
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('cafe_tables')
      .select('id, profile_id, table_number, label, is_active, created_at, updated_at')
      .eq('profile_id', fallbackOwnerProfileId)
      .eq('is_active', true)
      .order('table_number', { ascending: true });
    if (!fallbackError && fallbackData) {
      return fallbackData as CafeTableRow[];
    }
  }
  return [];
}

export async function syncCafeTableCount(input: {
  ownerId: string;
  profileId: string;
  targetCount: number;
  existing: CafeTableRow[];
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Backend connection required to update tables.');
  }
  const clamped = Math.max(0, Math.min(50, Math.floor(input.targetCount)));
  const sorted = [...input.existing].sort((a, b) => a.table_number - b.table_number);
  const byNumber = new Map(sorted.map((t) => [t.table_number, t]));

  // Activate/create tables 1..clamped
  for (let n = 1; n <= clamped; n++) {
    const found = byNumber.get(n);
    if (!found) {
      await addCafeTable({
        ownerId: input.ownerId,
        profileId: input.profileId,
        tableNumber: n,
        label: `Table ${n}`,
      });
    } else if (!found.is_active) {
      await updateCafeTable(found.id, { is_active: true });
    }
  }

  // Deactivate any tables above clamped so the public menu shows exact count
  for (const t of sorted) {
    if (t.table_number > clamped && t.is_active) {
      await updateCafeTable(t.id, { is_active: false });
    }
  }
}

export async function addCafeTable(input: {
  ownerId: string;
  profileId: string;
  tableNumber: number;
  label?: string;
}): Promise<CafeTableRow> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Backend connection required to save tables.');
  }
  const cleanLabel = (input.label || `Table ${input.tableNumber}`).trim().slice(0, 40);
  const { data, error } = await supabase
    .from('cafe_tables')
    .insert({
      owner_id: input.ownerId,
      profile_id: input.profileId,
      table_number: input.tableNumber,
      label: cleanLabel || `Table ${input.tableNumber}`,
      is_active: true,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as CafeTableRow;
}

export async function updateCafeTable(
  id: string,
  patch: { label?: string; is_active?: boolean },
): Promise<CafeTableRow> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Backend connection required to update tables.');
  }
  const { data, error } = await supabase
    .from('cafe_tables')
    .update({
      ...(patch.label !== undefined ? { label: patch.label.trim().slice(0, 40) } : {}),
      ...(patch.is_active !== undefined ? { is_active: patch.is_active } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as CafeTableRow;
}

export async function deleteCafeTable(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Backend connection required to delete tables.');
  }
  const { error } = await supabase.from('cafe_tables').delete().eq('id', id);
  if (error) throw error;
}

export function getNextAvailableTableNumber(existing: CafeTableRow[]): number {
  const used = new Set(existing.map((t) => t.table_number));
  for (let n = 1; n <= 200; n++) {
    if (!used.has(n)) return n;
  }
  return existing.length + 1;
}

export function resolveCafeTableLabel(
  rows: Array<Pick<CafeTableRow, 'table_number' | 'label'>>,
  fromUrl: string,
  options?: { isPreview?: boolean },
): string {
  if (rows.length > 0) {
    const urlNumMatch = fromUrl.match(/(\d+)$/);
    if (urlNumMatch) {
      const matched = rows.find((r) => String(r.table_number) === urlNumMatch[1]);
      return matched ? matched.label : rows[0].label;
    }
    return rows[0].label;
  }
  if (options?.isPreview) {
    return fromUrl || 'Table 1';
  }
  return 'Counter Pickup';
}

/**
 * Generates a print-ready Table Tent QR card PNG (600x820) containing the
 * business name, table label, high-error-correction scannable QR code, and CTA.
 */
export async function renderTableQrPosterDataUrl(input: {
  url: string;
  businessName: string;
  tableLabel: string;
}): Promise<string> {
  const qrUrl = await QRCode.toDataURL(input.url, {
    width: 440,
    margin: 1,
    color: { dark: '#1F1612', light: '#FFFFFF' },
    errorCorrectionLevel: 'H',
  });

  if (typeof document === 'undefined') return qrUrl;

  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrUrl;

  // Warm parchment background
  ctx.fillStyle = '#FAF5EF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle rounded border card
  ctx.strokeStyle = '#E2D4C3';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  // Top dark accent band
  ctx.fillStyle = '#2A1B14';
  ctx.fillRect(24, 24, canvas.width - 48, 128);

  // Business name
  ctx.fillStyle = '#FAF5EF';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(input.businessName.slice(0, 26), canvas.width / 2, 92);

  ctx.fillStyle = '#D9B896';
  ctx.font = '600 18px Inter, Arial, sans-serif';
  ctx.fillText('SCAN TO ORDER FROM YOUR TABLE', canvas.width / 2, 128);

  // Table badge pill
  ctx.fillStyle = '#C26D3A';
  ctx.beginPath();
  ctx.roundRect(canvas.width / 2 - 115, 184, 230, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px Inter, Arial, sans-serif';
  ctx.fillText(input.tableLabel.toUpperCase().slice(0, 14), canvas.width / 2, 222);

  // QR white frame
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E5DACB';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(100, 270, 400, 400, 24);
  ctx.fill();
  ctx.stroke();

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = qrUrl;
  });
  ctx.drawImage(img, 120, 290, 360, 360);

  // Bottom helper text
  ctx.fillStyle = '#1F1612';
  ctx.font = 'bold 22px Inter, Arial, sans-serif';
  ctx.fillText('1. Open Camera   2. Scan QR   3. Order', canvas.width / 2, 720);

  ctx.fillStyle = '#7A6356';
  ctx.font = '500 16px Inter, Arial, sans-serif';
  ctx.fillText(input.url.replace(/^https?:\/\//i, '').slice(0, 48), canvas.width / 2, 758);

  return canvas.toDataURL('image/png');
}
