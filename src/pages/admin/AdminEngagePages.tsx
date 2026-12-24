import React, { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import QRCode from 'qrcode';
import {
  Star,
  QrCode,
  Megaphone,
  Download,
  Trash2,
  Send,
  Eye,
  EyeOff,
  Globe,
  Bell,
  Users,
  User as UserIcon,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { iosToast } from '../../lib/iosToastStore';
import {
  PageHeader,
  Badge,
  EmptyState,
  LoadingRows,
  ErrorState,
  PANEL,
  TH,
  TD,
  fmtDate,
  initials,
} from './AdminShared';
import {
  loadAnnouncements,
  addAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
  type Announcement,
} from '../../lib/announcements';
import { sendNotification } from '../../lib/userNotifications';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { displaySlugUrl } from '../../lib/siteConfig';

/* ---------- Inquiries / Leads ---------- */

interface CustomerRow {
  id: string;
  profile_id: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
}

async function fetchCustomers(): Promise<CustomerRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('customers')
    .select('id, profile_id, name, phone, email, notes, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as CustomerRow[];
}

async function fetchBizNames(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured || !supabase) return {};
  const { data, error } = await supabase.from('profiles').select('id, business_name').limit(300);
  if (error) return {};
  return Object.fromEntries((data ?? []).map((p) => [p.id, p.business_name || '—']));
}

export const AdminInquiriesPage: React.FC = () => {
  const { data: customers, error } = useSWR('admin-customers', fetchCustomers, { refreshInterval: 60_000 });
  const { data: bizNames } = useSWR('admin-biz-names', fetchBizNames, { refreshInterval: 60_000 });

  return (
    <div>
      <PageHeader title="Inquiries / Leads" subtitle="Customer inquiries collected from business pages." />

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState />
        ) : !customers ? (
          <LoadingRows rows={6} />
        ) : customers.length === 0 ? (
          <EmptyState title="No inquiries yet" sub="Leads captured on business pages will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-[#F2F2F7]/70 border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>#</th>
                  <th className={TH}>Name</th>
                  <th className={TH}>Contact</th>
                  <th className={TH}>Business</th>
                  <th className={TH}>Notes</th>
                  <th className={TH}>Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {customers.map((c, i) => (
                  <tr key={c.id} className="hover:bg-[#F2F2F7]/60 transition-colors">
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{i + 1}</td>
                    <td className={TD}>
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-[#30B0C7]/15 text-[#0E7490] text-[12px] font-semibold flex items-center justify-center shrink-0">
                          {initials(c.name)}
                        </span>
                        <span className="font-semibold text-[#1C1C1E]">{c.name || '—'}</span>
                      </div>
                    </td>
                    <td className={TD}>
                      <p className="text-[#1C1C1E]">{c.phone || '—'}</p>
                      <p className="text-[12px] text-[#6B7280]">{c.email || ''}</p>
                    </td>
                    <td className={`${TD} text-[#3C3C43]`}>{(c.profile_id && bizNames?.[c.profile_id]) || '—'}</td>
                    <td className={`${TD} max-w-[220px] truncate text-[#6B7280]`} title={c.notes || ''}>
                      {c.notes || '—'}
                    </td>
                    <td className={`${TD} text-[#6B7280] tabular-nums`}>{fmtDate(c.created_at)}</td>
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

/* ---------- Reviews & Reports ---------- */

interface ReviewItem {
  business: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

async function fetchReviews(): Promise<ReviewItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.from('profiles').select('business_name, reviews').limit(200);
  if (error) throw error;
  const out: ReviewItem[] = [];
  for (const p of data ?? []) {
    const list = Array.isArray(p.reviews) ? p.reviews : [];
    for (const r of list) {
      if (r && typeof r === 'object') {
        const o = r as Record<string, unknown>;
        out.push({
          business: p.business_name || '—',
          author: String(o.name || o.author || o.customer_name || 'Anonymous'),
          rating: Number(o.rating || o.stars || 0),
          comment: String(o.comment || o.text || o.review || ''),
          date: String(o.date || o.created_at || ''),
        });
      }
    }
  }
  return out;
}

export const AdminReviewsPage: React.FC = () => {
  const { data: reviews, error } = useSWR('admin-reviews', fetchReviews, { refreshInterval: 60_000 });

  const avg = reviews?.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <div>
      <PageHeader
        title="Reviews & Reports"
        subtitle={
          reviews?.length
            ? `${reviews.length} reviews · average ${avg.toFixed(1)} / 5`
            : 'Customer reviews across all business pages.'
        }
      />

      {error ? (
        <div className={PANEL}>
          <ErrorState />
        </div>
      ) : !reviews ? (
        <div className={PANEL}>
          <LoadingRows rows={6} />
        </div>
      ) : reviews.length === 0 ? (
        <div className={PANEL}>
          <EmptyState title="No reviews yet" sub="Reviews left on business pages will appear here." />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          {reviews.slice(0, 40).map((r, i) => (
            <ScrollReveal
              key={i}
              direction={i % 2 === 0 ? 'left' : 'right'}
              distance={28}
              delay={(i % 2) * 0.05}
              amount={0.08}
              margin="0px 0px 0px 0px"
            >
              <div className={`${PANEL} p-4 h-full`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <IosIcon icon={Star} color="orange" size="row" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{r.author}</p>
                      <p className="text-[12px] text-[#6B7280] truncate">{r.business}</p>
                    </div>
                  </div>
                  <span className="text-[13px] font-bold text-[#FF9500] shrink-0">
                    {'★'.repeat(Math.max(0, Math.min(5, Math.round(r.rating))))}
                  </span>
                </div>
                {r.comment && <p className="mt-2.5 text-[14px] leading-[1.45] text-[#3C3C43]">{r.comment}</p>}
              </div>
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------- QR Codes ---------- */

interface QrBiz {
  id: string;
  business_name: string | null;
  username: string | null;
  is_published: boolean | null;
}

async function fetchQrBiz(): Promise<QrBiz[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id, business_name, username, is_published')
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as QrBiz[];
}

const QrCanvas: React.FC<{ value: string; size?: number; 'aria-label'?: string }> = ({
  value,
  size = 128,
  'aria-label': ariaLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) return;
    void QRCode.toCanvas(canvas, value, {
      width: size,
      margin: 0,
      color: { dark: '#1C1C1E', light: '#FFFFFF' },
    });
  }, [value, size]);

  return <canvas ref={canvasRef} width={size} height={size} aria-label={ariaLabel} />;
};

export const AdminQrCodesPage: React.FC = () => {
  const { data: bizList, error } = useSWR('admin-qr-biz', fetchQrBiz);

  const download = (username: string, evt: React.MouseEvent) => {
    const canvas = (evt.currentTarget.closest('[data-qr-card]') as HTMLElement | null)?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${username}-qr.png`;
    a.click();
  };

  return (
    <div>
      <PageHeader title="QR Codes" subtitle="Scan-to-open QR codes for every published business page." />

      {error ? (
        <div className={PANEL}>
          <ErrorState />
        </div>
      ) : !bizList ? (
        <div className={PANEL}>
          <LoadingRows rows={4} />
        </div>
      ) : bizList.length === 0 ? (
        <div className={PANEL}>
          <EmptyState title="No pages yet" sub="Create a business page to generate its QR code." />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {bizList.map((b, idx) => {
            const url = b.username ? `${window.location.origin}/${b.username}` : '';
            return (
              <ScrollReveal
                key={b.id}
                direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
                distance={30}
                delay={(idx % 3) * 0.05}
                amount={0.08}
                margin="0px 0px 0px 0px"
              >
                <div data-qr-card className={`${PANEL} p-4 flex flex-col items-center text-center h-full`}>
                  <div className="flex items-center gap-2.5 self-stretch mb-3">
                    <IosIcon icon={QrCode} color="teal" size="row" />
                    <div className="min-w-0 flex-1 text-left">
                      <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{b.business_name || 'Untitled'}</p>
                      <p className="text-[12px] text-[#6B7280] truncate">/{b.username || '—'}</p>
                    </div>
                    {b.is_published ? <Badge tone="green">Live</Badge> : <Badge tone="slate">Draft</Badge>}
                  </div>
                  {b.username ? (
                    <>
                      <div className="p-2.5 bg-white border border-[#E5E5EA] rounded-xl">
                        <QrCanvas value={url} size={128} aria-label={`QR code for ${b.business_name}`} />
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => download(b.username!, e)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold bg-[#007AFF] text-white hover:bg-[#0066D6] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                          Download PNG
                        </button>
                        <a
                          href={`/${b.username}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg text-[13px] font-medium border border-[#E5E5EA] bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA] transition-colors"
                        >
                          Open
                        </a>
                      </div>
                    </>
                  ) : (
                    <EmptyState title="No username" sub="Set a username to generate a QR." />
                  )}
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------- Announcements ---------- */

export const AdminAnnouncementsPage: React.FC = () => {
  const [items, setItems] = useState<Announcement[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [publishNow, setPublishNow] = useState(true);
  const [sentStatus, setSentStatus] = useState<'published' | 'draft' | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAnnouncements().then((rows) => {
      if (!cancelled) setItems(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = () => {
    loadAnnouncements().then(setItems);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const wasPublished = publishNow;
    const saved = await addAnnouncement({ title, body, published: wasPublished });
    if (!saved) {
      iosToast.error('Save Failed', 'Could not save the announcement. Please try again.');
      return;
    }
    // A published announcement also lands in every user's notifications.
    if (wasPublished) {
      await sendNotification({
        kind: 'announcement',
        title: saved.title,
        body: saved.body,
        link: '/announcements',
      });
    }
    setTitle('');
    setBody('');
    setPublishNow(true);
    refresh();
    setSentStatus(wasPublished ? 'published' : 'draft');
    if (wasPublished) {
      iosToast.published('Announcement Published', 'Visible to all users now.');
    } else {
      iosToast.saved('Draft Saved', 'Announcement saved as draft.');
    }
    window.setTimeout(() => setSentStatus(null), 2500);
  };

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Publish platform-wide announcements. Published items appear on the public Announcements page."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <ScrollReveal direction="left" distance={32} amount={0.08} margin="0px 0px 0px 0px" className="lg:col-span-2">
          <form onSubmit={submit} className={`${PANEL} p-4 h-fit`} aria-label="New announcement">
          <label htmlFor="ann-title" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">
            Title
          </label>
          <input
            id="ann-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. New Pro features are live"
            className="w-full h-10 px-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
          />
          <label htmlFor="ann-body" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5 mt-3.5">
            Message
          </label>
          <textarea
            id="ann-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Write the announcement..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors resize-none"
          />
          <label htmlFor="ann-publish" className="mt-3.5 flex items-center gap-3 cursor-pointer select-none">
            <input
              id="ann-publish"
              type="checkbox"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
              className="w-4 h-4 accent-[#007AFF]"
            />
            <span className="text-[14px] font-medium text-[#1C1C1E]">
              Publish immediately (visible to all users)
            </span>
          </label>
          <button
            type="submit"
            className="mt-3.5 inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[15px] font-semibold text-white transition-colors"
          >
            <Send className="w-4 h-4 text-white" aria-hidden="true" />
            Save Announcement
          </button>
          {sentStatus && (
            <p className="mt-2 text-[13px] font-medium text-[#15803D] text-center" role="status">
              Announcement saved{sentStatus === 'published' ? ' and published' : ' as draft'}.
            </p>
          )}
          </form>
        </ScrollReveal>

        <ScrollReveal direction="right" distance={32} delay={0.06} amount={0.08} margin="0px 0px 0px 0px" className="lg:col-span-3">
          <div className={`${PANEL} overflow-hidden`}>
          <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex items-center gap-2.5">
            <IosIcon icon={Megaphone} color="orange" size="compact" />
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">All Announcements</p>
            <a
              href="/announcements"
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1 text-[13px] font-semibold text-[#007AFF] hover:underline transition-colors"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              View public page
            </a>
          </div>
          {items.length === 0 ? (
            <EmptyState title="Nothing saved yet" sub="Announcements you save will be listed here." />
          ) : (
            <ul className="divide-y divide-[#E5E5EA]">
              {items.map((a) => (
                <li key={a.id} className="px-4 py-3.5 flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{a.title}</p>
                      <Badge tone={a.published ? 'green' : 'amber'}>
                        {a.published ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[14px] leading-[1.45] text-[#3C3C43]">{a.body}</p>
                    <p className="mt-1 text-[12px] text-[#6B7280]">{fmtDate(a.created_at)}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={a.published ? `Unpublish ${a.title}` : `Publish ${a.title}`}
                    title={a.published ? 'Unpublish' : 'Publish'}
                    onClick={async () => {
                      const publishing = !a.published;
                      const ok = await updateAnnouncement(a.id, { published: publishing });
                      if (!ok) {
                        iosToast.error('Update Failed', `Could not ${publishing ? 'publish' : 'unpublish'} "${a.title}".`);
                        return;
                      }
                      // Publishing a draft fans it out to user notifications too.
                      if (publishing) {
                        await sendNotification({
                          kind: 'announcement',
                          title: a.title,
                          body: a.body,
                          link: '/announcements',
                        });
                      }
                      refresh();
                      if (publishing) {
                        iosToast.published('Announcement Published', `"${a.title}" is now public.`);
                      } else {
                        iosToast.unpublished('Announcement Unpublished', `"${a.title}" moved to draft.`);
                      }
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#007AFF] hover:bg-[#007AFF]/10 transition-colors shrink-0"
                  >
                    {a.published ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${a.title}`}
                    onClick={async () => {
                      const ok = await deleteAnnouncement(a.id);
                      if (!ok) {
                        iosToast.error('Delete Failed', `Could not delete "${a.title}".`);
                        return;
                      }
                      iosToast.deleted('Announcement Deleted', `"${a.title}" removed.`);
                      refresh();
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
};

/* ---------- Send Notifications ---------- */

interface ProfileOption {
  id: string;
  user_id: string;
  business_name: string | null;
  username: string | null;
}

export const AdminNotificationsPage: React.FC = () => {
  const [mode, setMode] = useState<'all' | 'personal'>('all');
  const [users, setUsers] = useState<ProfileOption[]>([]);
  const [recipient, setRecipient] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (isSupabaseConfigured && supabase) {
      supabase
        .from('profiles')
        .select('id, user_id, business_name, username')
        .order('created_at', { ascending: false })
        .limit(300)
        .then(({ data }) => {
          if (!cancelled) setUsers((data ?? []) as ProfileOption[]);
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredUsers = users.filter((u) => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return true;
    return (u.business_name || '').toLowerCase().includes(q) || (u.username || '').toLowerCase().includes(q);
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (mode === 'personal' && !recipient) {
      setError('Pick a user to send the personal notification to.');
      return;
    }
    setSending(true);
    setError(null);
    const ok = await sendNotification({
      recipientId: mode === 'personal' ? recipient : null,
      kind: 'general',
      title,
      body,
      link: link.trim() || null,
    });
    setSending(false);
    if (!ok) {
      setError('Could not send the notification. Please try again.');
      return;
    }
    setTitle('');
    setBody('');
    setLink('');
    setRecipient('');
    setSent(true);
    window.setTimeout(() => setSent(false), 2500);
  };

  return (
    <div>
      <PageHeader
        title="Send Notifications"
        subtitle="Notify every user at once, or message one user personally. Notifications appear in the user's dashboard bell."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <ScrollReveal direction="left" distance={32} amount={0.08} margin="0px 0px 0px 0px" className="lg:col-span-2">
          <form onSubmit={submit} className={`${PANEL} p-4 h-fit`} aria-label="New notification">
          {/* Audience toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] mb-4">
            <button
              type="button"
              onClick={() => setMode('all')}
              className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-[14px] font-semibold transition-all ${
                mode === 'all' ? 'bg-white text-[#1C1C1E] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              All Users
            </button>
            <button
              type="button"
              onClick={() => setMode('personal')}
              className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-[14px] font-semibold transition-all ${
                mode === 'personal' ? 'bg-white text-[#1C1C1E] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
              }`}
            >
              <UserIcon className="w-4 h-4" aria-hidden="true" />
              Personal
            </button>
          </div>

          {mode === 'personal' && (
            <div className="mb-4">
              <label htmlFor="notif-user" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">
                Send to user
              </label>
              <input
                id="notif-user"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search by business name or username…"
                className="w-full h-10 px-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
              />
              <div className="mt-2 max-h-44 overflow-y-auto rounded-xl border border-[#E5E5EA] divide-y divide-[#E5E5EA] bg-white">
                {filteredUsers.length === 0 ? (
                  <p className="px-3 py-3 text-[13px] text-[#6B7280]">No users match your search.</p>
                ) : (
                  filteredUsers.slice(0, 30).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setRecipient(u.user_id);
                        setUserQuery(u.business_name || u.username || u.user_id);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${
                        recipient === u.user_id ? 'bg-[#007AFF]/8' : 'hover:bg-[#F2F2F7]'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-full bg-[#007AFF]/12 text-[#007AFF] text-[11px] font-semibold flex items-center justify-center shrink-0">
                        {initials(u.business_name || u.username)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold text-[#1C1C1E] truncate">
                          {u.business_name || 'Unnamed business'}
                        </span>
                        {u.username && <span className="block text-[12px] text-[#6B7280] truncate">{displaySlugUrl(u.username)}</span>}
                      </span>
                      {recipient === u.user_id && <Badge tone="green">Selected</Badge>}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          <label htmlFor="notif-title" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">
            Title
          </label>
          <input
            id="notif-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scheduled maintenance tonight"
            className="w-full h-10 px-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
          />
          <label htmlFor="notif-body" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5 mt-3.5">
            Message
          </label>
          <textarea
            id="notif-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Write the notification message…"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors resize-none"
          />
          <label htmlFor="notif-link" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5 mt-3.5">
            Link (optional)
          </label>
          <input
            id="notif-link"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="e.g. /dashboard/websites"
            className="w-full h-10 px-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
          />
          <button
            type="submit"
            disabled={sending}
            className="mt-3.5 inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-60 text-[15px] font-semibold text-white transition-colors"
          >
            <Send className="w-4 h-4 text-white" aria-hidden="true" />
            {sending ? 'Sending…' : mode === 'all' ? 'Notify All Users' : 'Send Personal Notification'}
          </button>
          {sent && (
            <p className="mt-2 text-[13px] font-medium text-[#15803D] text-center" role="status">
              {mode === 'all' ? 'Notification sent to all users.' : 'Notification sent to the user.'}
            </p>
          )}
          {error && (
            <p className="mt-2 text-[13px] font-medium text-[#FF3B30] text-center" role="alert">
              {error}
            </p>
          )}
          </form>
        </ScrollReveal>

        <ScrollReveal direction="right" distance={32} delay={0.06} amount={0.08} margin="0px 0px 0px 0px" className="lg:col-span-3">
          <div className={`${PANEL} p-5 h-fit`}>
          <div className="flex items-center gap-2.5 mb-3">
            <IosIcon icon={Bell} color="orange" size="compact" />
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">How it works</p>
          </div>
          <ul className="space-y-3 text-[14px] text-[#3C3C43] leading-[1.45]">
            <li className="flex items-start gap-3">
              <IosIcon icon={Users} color="blue" size="compact" />
              <span>
                <strong className="text-[#1C1C1E]">All Users</strong> — every registered user sees the notification in
                their dashboard bell within a minute.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <IosIcon icon={UserIcon} color="teal" size="compact" />
              <span>
                <strong className="text-[#1C1C1E]">Personal</strong> — only the selected user receives it; useful for
                account-specific messages.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <IosIcon icon={Megaphone} color="orange" size="compact" />
              <span>
                Publishing an <strong className="text-[#1C1C1E]">Announcement</strong> also automatically notifies all
                users — no need to send a separate notification.
              </span>
            </li>
          </ul>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
};
