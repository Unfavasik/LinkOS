import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { Switch } from '@astryxdesign/core/Switch';
import { iosToast } from '../../lib/iosToastStore';
import {
  DEFAULT_FOUNDER_QUOTE,
  getTeamMemberInitials,
  type AboutTeamDraft,
  type AboutTeamMember,
} from '../../lib/aboutTeam';
import {
  createTeamMember,
  deleteTeamMember,
  fetchAdminTeamMembers,
  reorderTeamMembers,
  toggleTeamMemberVisibility,
  updateTeamMember,
  uploadTeamMemberPhotoWebp,
} from '../../lib/aboutTeamService';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { Badge, EmptyState, ErrorState, LoadingRows, PANEL, PageHeader } from './AdminShared';

type FilterTab = 'all' | 'public' | 'hidden';

interface EditorState {
  editingId: string | null;
  previousImageUrl: string | null;
  name: string;
  role: string;
  focus: string;
  bio: string;
  image_url: string | null;
  is_public: boolean;
  is_founder: boolean;
  founder_quote: string;
  sort_order: number;
}

function emptyEditor(nextOrder: number): EditorState {
  return {
    editingId: null,
    previousImageUrl: null,
    name: '',
    role: '',
    focus: '',
    bio: '',
    image_url: null,
    is_public: true,
    is_founder: false,
    founder_quote: '',
    sort_order: nextOrder,
  };
}

function editorFromMember(m: AboutTeamMember): EditorState {
  return {
    editingId: m.id,
    previousImageUrl: m.image_url,
    name: m.name,
    role: m.role,
    focus: m.focus || '',
    bio: m.bio || '',
    image_url: m.image_url,
    is_public: m.is_public,
    is_founder: m.is_founder,
    founder_quote: m.founder_quote || (m.is_founder ? DEFAULT_FOUNDER_QUOTE : ''),
    sort_order: m.sort_order,
  };
}

export const AdminAboutTeamPage: React.FC = () => {
  const {
    data: members,
    error,
    mutate,
  } = useSWR<AboutTeamMember[]>('admin-about-team', fetchAdminTeamMembers);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const list = members ?? [];
    const pub = list.filter((m) => m.is_public).length;
    const hid = list.length - pub;
    const withPhoto = list.filter((m) => Boolean(m.image_url)).length;
    return { total: list.length, pub, hid, withPhoto };
  }, [members]);

  const filtered = useMemo(() => {
    const list = members ?? [];
    if (filter === 'public') return list.filter((m) => m.is_public);
    if (filter === 'hidden') return list.filter((m) => !m.is_public);
    return list;
  }, [members, filter]);

  const showBanner = (tone: 'ok' | 'err', text: string) => {
    setBanner({ tone, text });
    window.setTimeout(() => {
      setBanner((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const openCreateModal = () => {
    const maxOrder = (members ?? []).reduce((acc, m) => Math.max(acc, m.sort_order), 0);
    setEditor(emptyEditor(maxOrder + 1));
    setFormError(null);
    setUploadMeta(null);
  };

  const openEditModal = (m: AboutTeamMember) => {
    setEditor(editorFromMember(m));
    setFormError(null);
    setUploadMeta(null);
  };

  const closeModal = () => {
    if (saving || uploading) return;
    setEditor(null);
    setFormError(null);
    setUploadMeta(null);
  };

  useEffect(() => {
    if (!editor) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !saving && !uploading) {
        setEditor(null);
        setFormError(null);
        setUploadMeta(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [editor, saving, uploading]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;

    setUploading(true);
    setFormError(null);
    setUploadMeta(null);
    try {
      const { publicUrl, webpFile } = await uploadTeamMemberPhotoWebp(
        file,
        editor.name || editor.role || 'team-member',
      );
      setEditor((curr) => (curr ? { ...curr, image_url: publicUrl } : curr));
      const kb = Math.max(1, Math.round(webpFile.size / 1024));
      setUploadMeta(`Photo uploaded (${kb} KB)`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not convert and upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor || saving || uploading) return;

    setSaving(true);
    setFormError(null);
    try {
      const payload: AboutTeamDraft = {
        name: editor.name,
        role: editor.role,
        focus: editor.focus,
        bio: editor.bio,
        image_url: editor.image_url,
        is_public: editor.is_public,
        is_founder: editor.is_founder,
        founder_quote: editor.is_founder ? editor.founder_quote || DEFAULT_FOUNDER_QUOTE : null,
        sort_order: editor.sort_order,
      };

      if (editor.editingId) {
        await updateTeamMember(editor.editingId, payload, editor.previousImageUrl);
        showBanner('ok', `${editor.name.trim()} updated.`);
        iosToast.saved('Member Saved', `${editor.name.trim()} has been updated.`);
      } else {
        await createTeamMember(payload);
        showBanner('ok', `${editor.name.trim()} added to About Team.`);
        iosToast.saved('Member Added', `${editor.name.trim()} added to About Team.`);
      }

      await mutate();
      setEditor(null);
      setUploadMeta(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save member.';
      setFormError(msg);
      iosToast.error('Save Failed', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (member: AboutTeamMember) => {
    setActionBusyId(member.id);
    try {
      const next = !member.is_public;
      await toggleTeamMemberVisibility(member.id, next);
      await mutate();
      showBanner(
        'ok',
        next
          ? `${member.name} is now visible on the About page.`
          : `${member.name} and all their details are now hidden from the About page.`,
      );
      if (next) {
        iosToast.madePublic('Made Public', `${member.name} is now visible on About.`);
      } else {
        iosToast.hidden('Hidden', `${member.name} is now hidden from About.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update visibility.';
      showBanner('err', msg);
      iosToast.error('Update Failed', msg);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!members) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= members.length) return;
    const reordered = members.slice();
    const [item] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, item);

    setActionBusyId(item.id);
    try {
      await reorderTeamMembers(reordered.map((m) => m.id));
      await mutate();
    } catch (err) {
      showBanner('err', err instanceof Error ? err.message : 'Could not reorder members.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (member: AboutTeamMember) => {
    setActionBusyId(member.id);
    try {
      await deleteTeamMember(member);
      setConfirmDeleteId(null);
      await mutate();
      showBanner('ok', `${member.name} was removed.`);
      iosToast.deleted('Member Removed', `${member.name} deleted from About Team.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not delete member.';
      showBanner('err', msg);
      iosToast.error('Delete Failed', msg);
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="About Team"
        subtitle="Manage founder and team photos, names, roles, and public visibility on the About page."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/about"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-white border border-[#E5E5EA] text-[13px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <span>View About</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Member</span>
            </button>
          </div>
        }
      />

      {banner && (
        <div
          role="status"
          className={`mb-4 rounded-2xl border px-4 py-3 text-[13px] font-medium flex items-center justify-between gap-3 ${
            banner.tone === 'ok'
              ? 'border-[#34C759]/30 bg-[#34C759]/10 text-[#15803D]'
              : 'border-[#FF3B30]/30 bg-[#FF3B30]/10 text-[#D70015]'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {([
          { label: 'Total Members', value: String(stats.total), icon: Users, color: 'blue' as IosIconColor },
          { label: 'Public on About', value: String(stats.pub), icon: Eye, color: 'green' as IosIconColor },
          { label: 'Hidden', value: String(stats.hid), icon: EyeOff, color: 'orange' as IosIconColor },
          { label: 'Photos', value: String(stats.withPhoto), icon: ImageIcon, color: 'purple' as IosIconColor },
        ] as const).map(({ label, value, icon, color }, idx) => (
          <ScrollReveal
            key={label}
            direction={idx % 2 === 0 ? 'left' : 'right'}
            distance={24}
            delay={idx * 0.04}
            amount={0.1}
            margin="0px 0px 0px 0px"
          >
            <div className={`${PANEL} p-4 flex items-center gap-3 h-full`}>
              <IosIcon icon={icon} color={color} size="feature" />
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#6B7280]">{label}</p>
                <p className="text-[20px] font-bold tracking-[-0.02em] text-[#1C1C1E] tabular-nums">{value}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center rounded-xl bg-[#E5E5EA]/70 p-1" role="tablist" aria-label="Filter team members">
          {(
            [
              { id: 'all', label: `All (${stats.total})` },
              { id: 'public', label: `Public (${stats.pub})` },
              { id: 'hidden', label: `Hidden (${stats.hid})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                  active ? 'bg-white text-[#1C1C1E] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <p className="text-[12px] text-[#6B7280]">
          Hidden members and their photos are blocked from the public About page.
        </p>
      </div>

      {/* Team List */}
      <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState message="Could not load team members right now. Please try again." />
        ) : !members ? (
          <LoadingRows rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={filter === 'hidden' ? 'No hidden members' : 'No team members yet'}
            sub={
              filter === 'hidden'
                ? 'All team members are currently public on the About page.'
                : 'Add your founder or team members to showcase them on the About page.'
            }
          />
        ) : (
          <div className="divide-y divide-[#E5E5EA]">
            {filtered.map((member) => {
              const allIdx = members.findIndex((m) => m.id === member.id);
              const isBusy = actionBusyId === member.id;
              const confirmingDelete = confirmDeleteId === member.id;

              return (
                <div
                  key={member.id}
                  className={`p-4 sm:p-5 transition-colors ${
                    member.is_public ? 'bg-white' : 'bg-[#F9F9FB]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    {/* Photo or Initials */}
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-[#F2F2F7] border border-[#E5E5EA] shrink-0 flex items-center justify-center">
                        {member.image_url ? (
                          <img
                            src={member.image_url}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover object-top ${
                              member.is_public ? '' : 'opacity-50 grayscale'
                            }`}
                          />
                        ) : (
                          <span className="text-[16px] font-bold tracking-[-0.02em] text-[#526174]">
                            {getTeamMemberInitials(member.name)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[15px] font-bold text-[#1C1C1E] truncate">
                            {member.name}
                          </h3>
                          <Badge tone={member.is_public ? 'green' : 'slate'}>
                            {member.is_public ? 'Public' : 'Hidden'}
                          </Badge>
                          {member.is_founder && (
                            <Badge tone="amber">
                              <Crown className="w-3 h-3" aria-hidden="true" />
                              Founder Note
                            </Badge>
                          )}
                          {!member.image_url && <Badge tone="slate">No photo</Badge>}
                        </div>
                        <p className="mt-0.5 text-[13px] font-semibold text-[#007AFF]">{member.role}</p>
                        {member.bio && (
                          <p className="mt-1 text-[13px] text-[#3C3C43] line-clamp-2 leading-[1.45]">
                            {member.bio}
                          </p>
                        )}
                        {member.focus && (
                          <p className="mt-1 text-[12px] text-[#6B7280]">{member.focus}</p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-wrap sm:justify-end shrink-0">
                      {filter === 'all' && members.length > 1 && (
                        <div className="inline-flex items-center rounded-xl border border-[#E5E5EA] bg-white overflow-hidden">
                          <button
                            type="button"
                            disabled={isBusy || allIdx <= 0}
                            onClick={() => void handleMove(allIdx, -1)}
                            aria-label={`Move ${member.name} up`}
                            className="h-9 w-9 inline-flex items-center justify-center text-[#3C3C43] hover:bg-[#F2F2F7] disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || allIdx >= members.length - 1}
                            onClick={() => void handleMove(allIdx, 1)}
                            aria-label={`Move ${member.name} down`}
                            className="h-9 w-9 inline-flex items-center justify-center border-l border-[#E5E5EA] text-[#3C3C43] hover:bg-[#F2F2F7] disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleVisibility(member)}
                        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-[12.5px] font-semibold transition-colors disabled:opacity-50 ${
                          member.is_public
                            ? 'border-[#E5E5EA] bg-white text-[#3C3C43] hover:bg-[#F2F2F7]'
                            : 'border-[#34C759]/40 bg-[#34C759]/10 text-[#15803D] hover:bg-[#34C759]/20'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : member.is_public ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>{member.is_public ? 'Hide' : 'Make Public'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(member)}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] bg-white text-[12.5px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#007AFF]" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(confirmingDelete ? null : member.id)}
                        aria-label={`Delete ${member.name}`}
                        className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/8 text-[#FF3B30] hover:bg-[#FF3B30]/15 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {confirmingDelete && (
                    <div className="mt-3 pt-3 border-t border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[13px] font-medium text-[#D70015]">
                        Remove <strong>{member.name}</strong> permanently?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 px-3 rounded-lg border border-[#E5E5EA] bg-white text-[12px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(member)}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#FF3B30] hover:bg-[#D70015] text-white text-[12px] font-semibold disabled:opacity-50"
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Member Drawer (Mobile iOS Bottom Sheet / Desktop Right Drawer) */}
      {editor &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end sm:items-stretch sm:justify-end bg-black/45 backdrop-blur-[2px]"
            onClick={closeModal}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="team-editor-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-[460px] max-h-[92dvh] sm:max-h-none sm:h-full bg-[#F2F2F7] rounded-t-[28px] sm:rounded-t-none sm:rounded-l-3xl shadow-2xl border-t sm:border-t-0 sm:border-l border-[#E5E5EA] flex flex-col overflow-hidden"
            >
              {/* Mobile drag handle */}
              <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-white shrink-0">
                <span className="h-1 w-10 rounded-full bg-[#D1D1D6]" aria-hidden="true" />
              </div>

              {/* Pinned Drawer Header */}
              <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 sm:py-4 border-b border-[#E5E5EA] bg-white">
                <div className="min-w-0">
                  <h2
                    id="team-editor-title"
                    className="text-[17px] sm:text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1E] truncate"
                  >
                    {editor.editingId ? 'Edit Team Member' : 'Add Team Member'}
                  </h2>
                  <p className="text-[12px] text-[#6B7280] truncate">
                    Update profile photo, role, and visibility
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving || uploading}
                  aria-label="Close drawer"
                  className="w-9 h-9 rounded-full bg-[#F2F2F7] text-[#3C3C43] flex items-center justify-center hover:bg-[#E5E5EA] shrink-0 transition-colors disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form wrapping scrollable body + pinned footer */}
              <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
                  {formError && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-[#FF3B30]/30 bg-[#FFF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#D70015]"
                    >
                      {formError}
                    </div>
                  )}

                  {/* Photo Card — crisp horizontal layout on both mobile & desktop */}
                  <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-20 h-24 rounded-2xl overflow-hidden border border-[#E5E5EA] bg-[#F2F2F7] shrink-0 flex items-center justify-center">
                        {editor.image_url ? (
                          <img
                            src={editor.image_url}
                            alt={editor.name || 'Team preview'}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-[20px] font-bold tracking-[-0.02em] text-[#526174]">
                            {getTeamMemberInitials(editor.name)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <p className="text-[14px] font-semibold text-[#1C1C1E]">Member Photo</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoSelect}
                            className="hidden"
                          />
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[12.5px] font-semibold transition-colors disabled:opacity-50"
                          >
                            {uploading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {uploading ? 'Converting...' : editor.image_url ? 'Change Photo' : 'Upload Photo'}
                            </span>
                          </button>
                          {editor.image_url && (
                            <button
                              type="button"
                              disabled={uploading}
                              onClick={() => {
                                setEditor((curr) => (curr ? { ...curr, image_url: null } : curr));
                                setUploadMeta(null);
                              }}
                              className="inline-flex items-center h-9 px-3 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/8 text-[12.5px] font-semibold text-[#FF3B30] hover:bg-[#FF3B30]/15 transition-colors"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {uploadMeta && (
                      <p className="mt-3 pt-2.5 border-t border-[#E5E5EA] inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{uploadMeta}</span>
                      </p>
                    )}
                  </section>

                  {/* Profile Details Card */}
                  <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4 space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="team-name" className="block text-[12px] font-semibold text-[#3C3C43] mb-1.5">
                          Full Name *
                        </label>
                        <input
                          id="team-name"
                          type="text"
                          required
                          maxLength={80}
                          value={editor.name}
                          onChange={(e) => setEditor((c) => (c ? { ...c, name: e.target.value } : c))}
                          placeholder="e.g. Asik Ikbal"
                          className="w-full h-11 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] text-[15px] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="team-role" className="block text-[12px] font-semibold text-[#3C3C43] mb-1.5">
                          Role / Title *
                        </label>
                        <input
                          id="team-role"
                          type="text"
                          required
                          maxLength={80}
                          value={editor.role}
                          onChange={(e) => setEditor((c) => (c ? { ...c, role: e.target.value } : c))}
                          placeholder="e.g. Founder & CEO"
                          className="w-full h-11 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] text-[15px] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="team-focus" className="block text-[12px] font-semibold text-[#3C3C43] mb-1.5">
                        Focus Area
                      </label>
                      <input
                        id="team-focus"
                        type="text"
                        maxLength={120}
                        value={editor.focus}
                        onChange={(e) => setEditor((c) => (c ? { ...c, focus: e.target.value } : c))}
                        placeholder="e.g. Product vision & merchant partnerships"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] text-[15px] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
                      />
                    </div>

                    <div>
                      <label htmlFor="team-bio" className="block text-[12px] font-semibold text-[#3C3C43] mb-1.5">
                        Short Bio
                      </label>
                      <textarea
                        id="team-bio"
                        rows={3}
                        maxLength={400}
                        value={editor.bio}
                        onChange={(e) => setEditor((c) => (c ? { ...c, bio: e.target.value } : c))}
                        placeholder="Brief description shown under their name on the About page."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] text-[14px] leading-[1.45] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 resize-none transition-colors"
                      />
                    </div>
                  </section>

                  {/* Visibility & Founder Note Card */}
                  <section className="rounded-2xl border border-[#E5E5EA] bg-white divide-y divide-[#E5E5EA] overflow-hidden">
                    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#1C1C1E]">Show on About page</p>
                        <p className="text-[12px] text-[#6B7280] leading-[1.4]">
                          Turn off to hide photo and all details from visitors.
                        </p>
                      </div>
                      <Switch
                        label="Show member on public About page"
                        isLabelHidden
                        value={editor.is_public}
                        onChange={(next) => setEditor((c) => (c ? { ...c, is_public: next } : c))}
                      />
                    </div>

                    <div className="px-4 py-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#1C1C1E]">Feature in Founder Note</p>
                          <p className="text-[12px] text-[#6B7280] leading-[1.4]">
                            Shows their quote in the Founder Note banner (hides automatically if hidden).
                          </p>
                        </div>
                        <Switch
                          label="Feature member in Founder Note"
                          isLabelHidden
                          value={editor.is_founder}
                          onChange={(next) =>
                            setEditor((c) =>
                              c
                                ? {
                                    ...c,
                                    is_founder: next,
                                    founder_quote: next && !c.founder_quote ? DEFAULT_FOUNDER_QUOTE : c.founder_quote,
                                  }
                                : c,
                            )
                          }
                        />
                      </div>

                      {editor.is_founder && (
                        <div>
                          <label htmlFor="founder-quote" className="block text-[12px] font-semibold text-[#3C3C43] mb-1.5">
                            Founder Quote
                          </label>
                          <textarea
                            id="founder-quote"
                            rows={3}
                            maxLength={420}
                            value={editor.founder_quote}
                            onChange={(e) => setEditor((c) => (c ? { ...c, founder_quote: e.target.value } : c))}
                            placeholder="Write the founder message..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] text-[14px] leading-[1.45] text-[#1C1C1E] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 resize-none transition-colors"
                          />
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Pinned Footer Actions — always visible */}
                <div className="shrink-0 flex items-center gap-2.5 px-4 sm:px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E5E5EA] bg-white">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving || uploading}
                    className="flex-1 sm:flex-none h-11 px-4 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7] disabled:opacity-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold disabled:opacity-50 transition-colors"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{editor.editingId ? 'Save Changes' : 'Add Member'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
