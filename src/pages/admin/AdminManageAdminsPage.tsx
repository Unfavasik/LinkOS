import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Trash2, Mail, Loader2, Ban, Crown, Lock } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { type AdminRecord } from '../../lib/adminAuth';
import { StorageService } from '../../lib/storage';
import { IosIcon } from '../../components/common/IosIcon';
import { PageHeader, PANEL } from './AdminShared';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';

// Only these roles pass the admin_invites_role_check constraint.
const ROLE_OPTIONS = ['admin', 'support'] as const;

interface InviteRecord {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

const roleBadge = (role: string) => {
  switch (role) {
    case 'owner':
      return 'bg-[#FF9500]/12 text-[#B86800] ring-[#FF9500]/25';
    case 'admin':
      return 'bg-[#007AFF]/12 text-[#007AFF] ring-[#007AFF]/25';
    case 'moderator':
      return 'bg-[#34C759]/12 text-[#1D7F38] ring-[#34C759]/25';
    default:
      return 'bg-[#8E8E93]/12 text-[#6B7280] ring-[#8E8E93]/25';
  }
};

export const AdminManageAdminsPage: React.FC = () => {
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Invite form
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<string>('admin');
  const [inviting, setInviting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Admin service is temporarily unavailable.');
      setLoading(false);
      return;
    }
    const db = supabase;
    setLoading(true);
    const [a, i] = await Promise.all([
      db.from('admins').select('*').order('created_at', { ascending: true }),
      db.from('admin_invites').select('*').order('created_at', { ascending: false }),
    ]);
    if (a.error) setError(a.error.message);
    setAdmins((a.data as AdminRecord[]) ?? []);
    setInvites((i.data as InviteRecord[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setNotice('');
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (admins.some((a) => a.email.toLowerCase() === normalized)) {
      setFormError('This email is already an admin.');
      return;
    }
    if (invites.some((i) => i.email.toLowerCase() === normalized && i.status === 'pending')) {
      setFormError('An invite for this email is already pending.');
      return;
    }

    setInviting(true);
    const inviterId = StorageService.getActiveUser()?.id || 'root_admin';

    // Insert directly into admins table so they have instant access
    const { error: upsertErr } = await supabase!
      .from('admins')
      .upsert(
        {
          email: normalized,
          role,
          is_active: true,
          display_name: normalized.split('@')[0],
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      );

    if (upsertErr) {
      setInviting(false);
      setFormError(upsertErr.message || 'Could not add this admin. Please try again.');
      return;
    }

    // Also record invite for audit (non-blocking on failure)
    try {
      await supabase!
        .from('admin_invites')
        .insert({ email: normalized, role, status: 'accepted', invited_by: inviterId });
    } catch {
      // Audit log failure should not block admin creation
    }

    setInviting(false);
    setNotice(
      `${normalized} added with "${role}" role. They can log in with this Gmail and their password to open the Admin Panel directly. (First time? They can use the Sign Up page with the same Gmail.)`
    );
    setEmail('');
    setRole('admin');
    load();
  };

  const toggleActive = async (admin: AdminRecord) => {
    // The owner account must always stay active — deactivation is blocked.
    if (admin.role === 'owner') {
      setError('The owner account is always active and cannot be deactivated.');
      return;
    }
    setError('');
    const { error: upErr } = await supabase!
      .from('admins')
      .update({ is_active: !admin.is_active, updated_at: new Date().toISOString() })
      .eq('id', admin.id);
    if (upErr) setError(upErr.message);
    load();
  };

  const removeAdmin = async (admin: AdminRecord) => {
    if (admin.role === 'owner') {
      setError('The owner account cannot be removed.');
      return;
    }
    setError('');
    const { error: delErr } = await supabase!.from('admins').delete().eq('id', admin.id);
    if (delErr) setError(delErr.message);
    setConfirmRemoveId(null);
    load();
  };

  const revokeInvite = async (invite: InviteRecord) => {
    setError('');
    const { error: delErr } = await supabase!.from('admin_invites').delete().eq('id', invite.id);
    if (delErr) setError(delErr.message);
    load();
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Manage Admins"
        subtitle="Invite admins by email and control who has access to this panel."
      />

      {/* Invite form */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <form
          onSubmit={handleInvite}
          className={`${PANEL} p-5 mb-6`}
          aria-label="Invite admin"
        >
        <div className="flex items-center gap-2.5 mb-3.5">
          <IosIcon icon={UserPlus} color="blue" size="compact" />
          <h2 className="text-[16px] font-semibold text-[#1C1C1E] tracking-[-0.01em]">
            Invite Admin
          </h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Mail
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com"
              aria-label="Admin email"
              className="w-full h-11 pl-10 pr-3.5 rounded-[12px] bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition-colors"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Admin role"
            className="h-11 px-3.5 rounded-[12px] bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition-colors"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r} className="capitalize">
                {r}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={inviting || loading}
            className="h-11 px-5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-60 text-[14px] font-semibold text-white transition-colors flex items-center justify-center gap-2"
          >
            {inviting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="w-4 h-4" aria-hidden="true" />
            )}
            {inviting ? 'Inviting...' : 'Create Invite'}
          </button>
        </div>
        {formError && <p className="mt-2.5 text-[13px] text-[#FF3B30] font-medium">{formError}</p>}
        {notice && (
          <p className="mt-2.5 px-3.5 py-2.5 rounded-xl bg-[#34C759]/12 border border-[#34C759]/25 text-[13px] text-[#1D7F38] font-medium">
            {notice}
          </p>
        )}
        <p className="mt-3 text-[12px] leading-[1.45] text-[#6B7280]">
          The invited Gmail gets its role instantly. They log in with this Gmail + their own
          password and go straight to the Admin Panel, same as the owner. If they have never made
          an account, they sign up once with the same Gmail.
        </p>
        </form>
      </ScrollReveal>

      {error && (
        <p className="mb-4 px-4 py-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-[13px] text-[#D70015] font-medium">
          {error}
        </p>
      )}

      {loading ? (
        <div className={`${PANEL} overflow-hidden`}>
          <SkeletonListRows rows={4} withAvatar />
        </div>
      ) : (
        <>
          {/* Pending invites */}
          {invites.filter((i) => i.status === 'pending').length > 0 && (
            <ScrollReveal direction="left" distance={28} amount={0.08} margin="0px 0px 0px 0px">
              <section className="mb-6" aria-label="Pending invites">
              <h2 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-2.5 px-1">
                Pending Invites
              </h2>
              <div className={`${PANEL} overflow-hidden`}>
                <ul className="divide-y divide-[#E5E5EA]">
                  {invites
                    .filter((i) => i.status === 'pending')
                    .map((invite) => (
                      <li key={invite.id} className="flex items-center gap-3 px-4 py-3.5">
                        <span className="w-9 h-9 rounded-full bg-[#F2F2F7] border border-[#E5E5EA] flex items-center justify-center text-[14px] font-semibold text-[#6B7280] shrink-0">
                          {invite.email.charAt(0).toUpperCase()}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[15px] font-semibold text-[#1C1C1E] truncate">{invite.email}</p>
                          <p className="text-[13px] text-[#6B7280]">
                            Invited as <span className="capitalize">{invite.role}</span> — waiting for first login
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => revokeInvite(invite)}
                          aria-label={`Revoke invite for ${invite.email}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors"
                        >
                          <Ban className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
              </section>
            </ScrollReveal>
          )}

          {/* Admins list */}
          <ScrollReveal direction="down" distance={30} delay={0.05} amount={0.05} margin="0px 0px 0px 0px">
            <section aria-label="Current admins">
            <h2 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-2.5 px-1">
              Current Admins ({admins.length})
            </h2>
            <div className={`${PANEL} overflow-hidden`}>
              <ul className="divide-y divide-[#E5E5EA]">
                {admins.map((admin) => (
                  <li key={admin.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-3.5">
                    {admin.avatar_url?.trim() ? (
                      <img
                        src={admin.avatar_url.trim()}
                        alt=""
                        aria-hidden="true"
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-[#007AFF]/20 shrink-0"
                      />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[#007AFF]/12 flex items-center justify-center text-[14px] font-semibold text-[#007AFF] shrink-0">
                        {(admin.display_name || admin.email).charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-[#1C1C1E] tracking-[-0.01em] truncate">
                        {admin.display_name || admin.email.split('@')[0]}
                      </p>
                      <p className="text-[13px] text-[#6B7280] truncate">{admin.email}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[12px] font-semibold capitalize ring-1 ${roleBadge(admin.role)}`}
                    >
                      {admin.role === 'owner' && <Crown className="inline w-3 h-3 mr-1 -mt-0.5" aria-hidden="true" />}
                      {admin.role}
                    </span>
                    {admin.role === 'owner' ? (
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-semibold bg-[#34C759]/12 text-[#1D7F38]"
                        title="The owner account is always active"
                      >
                        <Lock className="w-3 h-3" aria-hidden="true" /> Always Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleActive(admin)}
                        aria-label={admin.is_active ? `Deactivate ${admin.email}` : `Reactivate ${admin.email}`}
                        className={`px-2.5 py-1 rounded-lg text-[12px] font-semibold transition-colors ${
                          admin.is_active
                            ? 'bg-[#34C759]/12 text-[#1D7F38] hover:bg-[#34C759]/20'
                            : 'bg-[#F2F2F7] text-[#6B7280] hover:bg-[#E5E5EA]'
                        }`}
                      >
                        {admin.is_active ? 'Active' : 'Inactive'}
                      </button>
                    )}
                    {admin.role !== 'owner' &&
                      (confirmRemoveId === admin.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="h-8 px-2.5 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] text-[12px] font-semibold text-[#1C1C1E] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => removeAdmin(admin)}
                            className="h-8 px-2.5 rounded-lg bg-[#FF3B30] hover:bg-[#e0332a] text-[12px] font-semibold text-white cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(admin.id)}
                          aria-label={`Remove admin ${admin.email}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      ))}
                  </li>
                ))}
              </ul>
            </div>
            </section>
          </ScrollReveal>
        </>
      )}
    </div>
  );
};
