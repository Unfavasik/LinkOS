import React, { useRef, useState } from 'react';
import useSWR from 'swr';
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  X,
  ArrowUp,
  ArrowDown,
  Save,
  ImagePlus,
  PlayCircle,
} from 'lucide-react';
import {
  loadAllGuides,
  saveGuide,
  deleteGuide,
  slugifyGuide,
  GUIDE_TAG_OPTIONS,
  type Guide,
  type GuideStep,
} from '../../lib/guides';
import { StorageService } from '../../lib/storage';
import { useUploadProgress, UploadProgressBar } from '../../components/UploadProgressBar';
import { IosIcon } from '../../components/common/IosIcon';
import { PageHeader, Badge, EmptyState, LoadingRows, ErrorState, PANEL, TH, TD } from './AdminShared';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { iosToast } from '../../lib/iosToastStore';

async function fetchGuides(): Promise<Guide[]> {
  return loadAllGuides();
}

const emptyGuide = (): Guide => ({
  slug: '',
  title: '',
  intro: '',
  tag: 'Guide',
  read_time: '',
  hero_url: '',
  hero_alt: '',
  learn: [],
  video: '',
  video_url: '',
  tags: [],
  steps: [],
  show_step_numbers: true,
  is_published: true,
});

const INPUT_CLS =
  'w-full h-10 px-3.5 rounded-[10px] bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition-colors';

/* One editable step row: title, body, image (upload → WebP) or URL */
const StepEditor: React.FC<{
  step: GuideStep;
  index: number;
  total: number;
  showNumbers: boolean;
  onChange: (next: GuideStep) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}> = ({ step, index, total, showNumbers, onChange, onRemove, onMove }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const up = useUploadProgress();
  const [uploadError, setUploadError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    try {
      // Uploads are converted to WebP inside StorageService.uploadImage.
      const url = await up.run('Processing image…', (report) => StorageService.uploadImage(file, 'products', report));
      onChange({ ...step, image_url: url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="rounded-[12px] border border-[#E5E5EA] bg-[#F9F9FB] p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">
          {showNumbers ? `Step ${index + 1}` : 'Step'}
        </span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move step ${index + 1} up`}
            className="p-1.5 rounded-lg hover:bg-black/[0.05] text-[#6B7280] hover:text-[#1C1C1E] disabled:opacity-30 transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`Move step ${index + 1} down`}
            className="p-1.5 rounded-lg hover:bg-black/[0.05] text-[#6B7280] hover:text-[#1C1C1E] disabled:opacity-30 transition-colors"
          >
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove step ${index + 1}`}
            className="p-1.5 rounded-lg hover:bg-[#FF3B30]/10 text-[#FF3B30] transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </span>
      </div>

      <input
        value={step.title}
        onChange={(e) => onChange({ ...step, title: e.target.value })}
        placeholder="Step title (e.g. Step 1: Create an Account)"
        aria-label={`Step ${index + 1} title`}
        className={INPUT_CLS}
      />
      <textarea
        value={step.body}
        onChange={(e) => onChange({ ...step, body: e.target.value })}
        placeholder="What should the reader do in this step?"
        aria-label={`Step ${index + 1} body`}
        rows={3}
        className={`${INPUT_CLS} h-auto py-2.5 leading-[1.45]`}
      />

      {/* Step image: upload (auto WebP) or paste a URL */}
      <div className="flex items-start gap-3">
        {step.image_url ? (
          <img
            src={step.image_url}
            alt=""
            aria-hidden="true"
            className="w-16 h-16 rounded-[10px] object-cover border border-[#E5E5EA] shrink-0"
          />
        ) : (
          <span className="w-16 h-16 rounded-[10px] bg-white border border-dashed border-[#D1D1D6] flex items-center justify-center shrink-0">
            <ImagePlus className="w-5 h-5 text-[#8E8E93]" aria-hidden="true" />
          </span>
        )}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={up.active}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-[#007AFF]/10 text-[13px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/15 disabled:opacity-50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {up.active ? 'Processing…' : 'Upload image'}
            </button>
            {step.image_url && (
              <button
                type="button"
                onClick={() => onChange({ ...step, image_url: '', image_alt: '' })}
                className="text-[12px] text-[#FF3B30] hover:underline font-medium"
              >
                Remove
              </button>
            )}
          </div>
          <UploadProgressBar {...up} tone="light" className="w-full" />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="sr-only"
            aria-label={`Upload image for step ${index + 1}`}
          />
          <input
            value={step.image_url || ''}
            onChange={(e) => onChange({ ...step, image_url: e.target.value })}
            placeholder="…or paste an image URL"
            aria-label={`Image URL for step ${index + 1}`}
            className={`${INPUT_CLS} h-9 text-[13px]`}
          />
          <input
            value={step.image_alt || ''}
            onChange={(e) => onChange({ ...step, image_alt: e.target.value })}
            placeholder="Image description (alt text)"
            aria-label={`Image description for step ${index + 1}`}
            className={`${INPUT_CLS} h-9 text-[13px]`}
          />
          {uploadError && <p className="text-[12px] text-[#FF3B30]">{uploadError}</p>}
        </div>
      </div>
    </div>
  );
};

export const AdminGuidesPage: React.FC = () => {
  const { data: guides, error, mutate } = useSWR('admin-guides', fetchGuides);
  const [editing, setEditing] = useState<Guide | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const heroFileRef = useRef<HTMLInputElement>(null);
  const heroUp = useUploadProgress();
  const videoFileRef = useRef<HTMLInputElement>(null);
  const videoUp = useUploadProgress();

  const openEditor = (guide: Guide) => {
    setEditing(structuredClone(guide));
    setTagsText(guide.tags.join(', '));
    setFormError('');
    setNotice('');
  };

  const patch = (updates: Partial<Guide>) => {
    if (!editing) return;
    const next = { ...editing, ...updates };
    // Keep the slug in sync with the title unless it was customised.
    if (updates.title !== undefined && !editing.id) next.slug = slugifyGuide(updates.title);
    setEditing(next);
  };

  const handleHeroFile = async (file: File | undefined) => {
    if (!file || !editing) return;
    setFormError('');
    try {
      const url = await heroUp.run('Processing image…', (report) => StorageService.uploadImage(file, 'products', report));
      patch({ hero_url: url });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      if (heroFileRef.current) heroFileRef.current.value = '';
    }
  };

  const handleVideoFile = async (file: File | undefined) => {
    if (!file || !editing) return;
    setFormError('');
    try {
      // Uploads are converted to WebM inside StorageService.uploadVideo.
      const url = await videoUp.run('Processing video…', (report) => StorageService.uploadVideo(file, 'products', report));
      patch({ video_url: url });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      if (videoFileRef.current) videoFileRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.title.trim()) {
      setFormError('Title is required.');
      return;
    }
    setSaving(true);
    setFormError('');
    const toSave: Guide = {
      ...editing,
      slug: slugifyGuide(editing.slug || editing.title),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      learn: editing.learn.filter((l) => l.trim()),
      steps: editing.steps.filter((s) => s.title.trim() || s.body.trim()),
    };
    const res = await saveGuide(toSave);
    setSaving(false);
    if (!res.ok) {
      const msg = res.error || 'Could not save the guide.';
      setFormError(msg);
      iosToast.error('Save Failed', msg);
      return;
    }
    setNotice(`Guide "${toSave.title}" saved successfully.`);
    iosToast.saved('Guide Saved', `"${toSave.title}" saved successfully.`);
    setEditing(null);
    mutate();
  };

  const handleDelete = async (guide: Guide) => {
    const res = await deleteGuide(guide.id!);
    if (!res.ok) {
      const msg = res.error || 'Could not delete the guide.';
      setFormError(msg);
      iosToast.error('Delete Failed', msg);
      return;
    }
    setConfirmDeleteId(null);
    setFormError('');
    setNotice(`Guide "${guide.title}" deleted.`);
    iosToast.deleted('Guide Deleted', `"${guide.title}" has been removed.`);
    mutate();
  };

  const togglePublish = async (guide: Guide) => {
    const nextPublished = !guide.is_published;
    const res = await saveGuide({ ...guide, is_published: nextPublished });
    if (!res.ok) {
      const msg = res.error || 'Could not update publish status.';
      setFormError(msg);
      iosToast.error('Update Failed', msg);
      return;
    }
    setFormError('');
    if (nextPublished) {
      iosToast.published('Guide Published', `"${guide.title}" is now public.`);
    } else {
      iosToast.unpublished('Guide Unpublished', `"${guide.title}" moved to draft.`);
    }
    mutate();
  };

  /* ---------- Editor view ---------- */
  if (editing) {
    return (
      <div>
        <PageHeader
          title={editing.id ? 'Edit Guide' : 'New Guide'}
          subtitle="Steps render in order."
          actions={
            <span className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 px-4 rounded-xl bg-white border border-[#E5E5EA] text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] disabled:opacity-50 transition-colors"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                {saving ? 'Saving…' : 'Save Guide'}
              </button>
            </span>
          }
        />

        {formError && (
          <p role="alert" className="mb-4 px-4 py-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-[14px] text-[#D70015]">
            {formError}
          </p>
        )}

        <div className="space-y-5">
          {/* Basics */}
          <ScrollReveal direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
            <div className={`${PANEL} p-5 space-y-3`}>
            <h2 className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">Basics</h2>
            <input
              value={editing.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="Guide title"
              aria-label="Guide title"
              className={`${INPUT_CLS} h-11 font-semibold`}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={editing.slug}
                onChange={(e) =>
                  patch({
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]+/g, '-')
                      .replace(/--+/g, '-')
                      .slice(0, 60),
                  })
                }
                onBlur={() => patch({ slug: slugifyGuide(editing.slug) })}
                placeholder="url-slug"
                aria-label="URL slug"
                className={INPUT_CLS}
              />
              <select
                value={editing.tag}
                onChange={(e) => patch({ tag: e.target.value })}
                aria-label="Article tag"
                className={INPUT_CLS}
              >
                {GUIDE_TAG_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <textarea
              value={editing.intro}
              onChange={(e) => patch({ intro: e.target.value })}
              placeholder="Short intro shown under the title"
              aria-label="Guide intro"
              rows={2}
              className={`${INPUT_CLS} h-auto py-2.5 leading-[1.45]`}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={editing.read_time}
                onChange={(e) => patch({ read_time: e.target.value })}
                placeholder="Read time (e.g. 5 min read)"
                aria-label="Read time"
                className={INPUT_CLS}
              />
              <input
                value={editing.video}
                onChange={(e) => patch({ video: e.target.value })}
                placeholder="Video button label (optional)"
                aria-label="Video button label"
                className={INPUT_CLS}
              />
            </div>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Topic tags, comma separated (e.g. Getting Started, Templates)"
              aria-label="Topic tags"
              className={INPUT_CLS}
            />
            <label className="flex items-center gap-2.5 cursor-pointer select-none w-fit pt-1">
              <input
                type="checkbox"
                checked={editing.is_published}
                onChange={(e) => patch({ is_published: e.target.checked })}
                className="w-4 h-4 accent-[#007AFF]"
              />
              <span className="text-[14px] text-[#1C1C1E] font-medium">Published (visible to everyone)</span>
            </label>
            </div>
          </ScrollReveal>

          {/* Hero image */}
          <ScrollReveal direction="left" distance={28} amount={0.08} margin="0px 0px 0px 0px">
            <div className={`${PANEL} p-5 space-y-3`}>
            <h2 className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">Hero image</h2>
            <div className="flex items-start gap-3.5">
              {editing.hero_url ? (
                <img
                  src={editing.hero_url}
                  alt=""
                  aria-hidden="true"
                  className="w-28 h-20 rounded-[10px] object-cover border border-[#E5E5EA] shrink-0"
                />
              ) : (
                <span className="w-28 h-20 rounded-[10px] bg-[#F2F2F7] border border-dashed border-[#D1D1D6] flex items-center justify-center shrink-0">
                  <ImagePlus className="w-6 h-6 text-[#8E8E93]" aria-hidden="true" />
                </span>
              )}
              <div className="flex-1 min-w-0 space-y-2">
                <button
                  type="button"
                  onClick={() => heroFileRef.current?.click()}
                  disabled={heroUp.active}
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#007AFF]/10 text-[13px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/15 disabled:opacity-50 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {heroUp.active ? 'Processing…' : 'Upload image'}
                </button>
                <UploadProgressBar {...heroUp} tone="light" className="w-full" />
                <input
                  ref={heroFileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleHeroFile(e.target.files?.[0])}
                  className="sr-only"
                  aria-label="Upload hero image"
                />
                <input
                  value={editing.hero_url}
                  onChange={(e) => patch({ hero_url: e.target.value })}
                  placeholder="…or paste an image URL"
                  aria-label="Hero image URL"
                  className={`${INPUT_CLS} h-9 text-[13px]`}
                />
                <input
                  value={editing.hero_alt}
                  onChange={(e) => patch({ hero_alt: e.target.value })}
                  placeholder="Hero image description (alt text)"
                  aria-label="Hero image description"
                  className={`${INPUT_CLS} h-9 text-[13px]`}
                />
              </div>
            </div>
            </div>
          </ScrollReveal>

          {/* Video: upload (auto WebM) or paste a URL */}
          <ScrollReveal direction="right" distance={28} amount={0.08} margin="0px 0px 0px 0px">
            <div className={`${PANEL} p-5 space-y-3`}>
            <h2 className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">Video tutorial</h2>
            <div className="space-y-2.5">
              {editing.video_url ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={editing.video_url}
                  className="w-full max-w-sm aspect-video rounded-xl border border-[#E5E5EA] bg-black"
                />
              ) : (
                <span className="flex w-full max-w-sm aspect-video rounded-xl bg-[#F2F2F7] border border-dashed border-[#D1D1D6] items-center justify-center">
                  <PlayCircle className="w-8 h-8 text-[#8E8E93]" aria-hidden="true" />
                </span>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => videoFileRef.current?.click()}
                  disabled={videoUp.active}
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#007AFF]/10 text-[13px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/15 disabled:opacity-50 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {videoUp.active ? 'Processing…' : 'Upload video'}
                </button>
                {editing.video_url && (
                  <button
                    type="button"
                    onClick={() => patch({ video_url: '' })}
                    className="text-[12px] text-[#FF3B30] hover:underline font-medium"
                  >
                    Remove
                  </button>
                )}
              </div>
              <UploadProgressBar {...videoUp} tone="light" className="w-full max-w-sm" />
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/ogg"
                onChange={(e) => handleVideoFile(e.target.files?.[0])}
                className="sr-only"
                aria-label="Upload video tutorial"
              />
              <input
                value={editing.video_url}
                onChange={(e) => patch({ video_url: e.target.value })}
                placeholder="…or paste a video URL"
                aria-label="Video URL"
                className={`${INPUT_CLS} h-9 text-[13px]`}
              />
              <p className="text-[12px] text-[#6B7280]">
                The label above becomes the player heading.
              </p>
            </div>
            </div>
          </ScrollReveal>

          {/* What you'll learn */}
          <ScrollReveal direction="left" distance={28} amount={0.08} margin="0px 0px 0px 0px">
            <div className={`${PANEL} p-5 space-y-3`}>
            <h2 className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">What you&apos;ll learn</h2>
            {editing.learn.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={item}
                  onChange={(e) => {
                    const learn = [...editing.learn];
                    learn[i] = e.target.value;
                    patch({ learn });
                  }}
                  placeholder={`Point ${i + 1}`}
                  aria-label={`Learning point ${i + 1}`}
                  className={INPUT_CLS}
                />
                <button
                  type="button"
                  onClick={() => patch({ learn: editing.learn.filter((_, j) => j !== i) })}
                  aria-label={`Remove learning point ${i + 1}`}
                  className="p-2 rounded-lg hover:bg-[#FF3B30]/10 text-[#FF3B30] shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => patch({ learn: [...editing.learn, ''] })}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] hover:underline"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add point
            </button>
            </div>
          </ScrollReveal>

          {/* Steps */}
          <ScrollReveal direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
            <div className={`${PANEL} p-5 space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">
                Steps ({editing.steps.length})
              </h2>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3C3C43] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editing.show_step_numbers}
                    onChange={(e) => patch({ show_step_numbers: e.target.checked })}
                    className="w-4 h-4 accent-[#007AFF]"
                  />
                  Step numbers
                </label>
                <button
                  type="button"
                  onClick={() =>
                    patch({ steps: [...editing.steps, { title: '', body: '', image_url: '', image_alt: '' }] })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#007AFF] text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add step
                </button>
              </div>
            </div>
            {editing.steps.length === 0 && (
              <p className="text-[14px] text-[#6B7280] py-2">No steps yet — add the first one.</p>
            )}
            <div className="space-y-3">
              {editing.steps.map((step, i) => (
                <StepEditor
                  key={i}
                  step={step}
                  index={i}
                  total={editing.steps.length}
                  showNumbers={editing.show_step_numbers}
                  onChange={(next) => {
                    const steps = [...editing.steps];
                    steps[i] = next;
                    patch({ steps });
                  }}
                  onRemove={() => patch({ steps: editing.steps.filter((_, j) => j !== i) })}
                  onMove={(dir) => {
                    const steps = [...editing.steps];
                    const j = i + dir;
                    [steps[i], steps[j]] = [steps[j], steps[i]];
                    patch({ steps });
                  }}
                />
              ))}
            </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    );
  }

  /* ---------- List view ---------- */
  return (
    <div>
      <PageHeader
        title="Guides & Tutorials"
        subtitle="Articles shown on the Resources page."
        actions={
          <button
            type="button"
            onClick={() => openEditor(emptyGuide())}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Guide
          </button>
        }
      />

      {notice && (
        <p className="mb-4 px-4 py-3 rounded-xl bg-[#34C759]/12 border border-[#34C759]/25 text-[14px] text-[#1D7F38] font-medium">
          {notice}
        </p>
      )}
      {formError && (
        <p role="alert" className="mb-4 px-4 py-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-[14px] text-[#D70015] font-medium">
          {formError}
        </p>
      )}

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState />
        ) : !guides ? (
          <LoadingRows rows={5} />
        ) : guides.length === 0 ? (
          <EmptyState title="No guides yet" sub="Create the first guide — it will appear on the Resources page instantly." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-[#F9F9FB] border-b border-[#E5E5EA]">
                <tr>
                  <th className={TH}>Guide</th>
                  <th className={TH}>Tag</th>
                  <th className={TH}>Topics</th>
                  <th className={TH}>Steps</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {guides.map((g) => (
                  <tr key={g.id} className="hover:bg-[#F9F9FB] transition-colors">
                    <td className={TD}>
                      <div className="flex items-center gap-3">
                        {g.hero_url ? (
                          <img
                            src={g.hero_url}
                            alt=""
                            aria-hidden="true"
                            className="w-10 h-10 rounded-[10px] object-cover border border-[#E5E5EA] shrink-0"
                          />
                        ) : (
                          <IosIcon icon={BookOpen} color="blue" size="row" />
                        )}
                        <span className="min-w-0">
                          <span className="block text-[15px] font-semibold text-[#1C1C1E] tracking-[-0.01em] truncate max-w-[260px]">
                            {g.title}
                          </span>
                          <span className="block text-[12px] text-[#6B7280]">/resources/guides/{g.slug}</span>
                        </span>
                      </div>
                    </td>
                    <td className={TD}><Badge tone="blue">{g.tag}</Badge></td>
                    <td className={TD}>
                      <span className="flex flex-wrap gap-1 max-w-[200px]">
                        {g.tags.length === 0 ? (
                          <span className="text-[#8E8E93]">—</span>
                        ) : (
                          g.tags.map((t, tagIdx) => (
                            <span
                              key={`${t}-${tagIdx}`}
                              className="px-2 py-0.5 rounded-full bg-[#F2F2F7] text-[12px] font-medium text-[#3C3C43]"
                            >
                              #{t}
                            </span>
                          ))
                        )}
                      </span>
                    </td>
                    <td className={TD}>{g.steps.length}</td>
                    <td className={TD}>
                      <Badge tone={g.is_published ? 'green' : 'slate'}>{g.is_published ? 'Published' : 'Draft'}</Badge>
                    </td>
                    <td className={TD}>
                      <span className="flex items-center gap-1">
                        <a
                          href={`/resources/guides/${g.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Preview ${g.title}`}
                          className="p-2 rounded-lg hover:bg-[#F2F2F7] text-[#6B7280] hover:text-[#1C1C1E] transition-colors"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => togglePublish(g)}
                          aria-label={g.is_published ? `Unpublish ${g.title}` : `Publish ${g.title}`}
                          className="p-2 rounded-lg hover:bg-[#F2F2F7] text-[#6B7280] hover:text-[#1C1C1E] transition-colors"
                        >
                          {g.is_published ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(g)}
                          aria-label={`Edit ${g.title}`}
                          className="p-2 rounded-lg hover:bg-[#F2F2F7] text-[#6B7280] hover:text-[#007AFF] transition-colors"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        {confirmDeleteId === g.id ? (
                          <span className="inline-flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-7 px-2 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] text-[11.5px] font-semibold text-[#1C1C1E] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(g)}
                              className="h-7 px-2 rounded-lg bg-[#FF3B30] hover:bg-[#e0332a] text-[11.5px] font-semibold text-white cursor-pointer"
                            >
                              Delete
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(g.id ?? null)}
                            aria-label={`Delete ${g.title}`}
                            className="p-2 rounded-lg hover:bg-[#FF3B30]/10 text-[#FF3B30] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </span>
                    </td>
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
