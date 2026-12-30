import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bug,
  Check,
  Heart,
  ImagePlus,
  Lightbulb,
  MessageSquare,
  Send,
} from 'lucide-react';
import { submitFeedback, type FeedbackType } from '../../lib/feedback';
import { isValidEmailAddress } from '../../lib/emailValidation';
import { StorageService, useActiveUser } from '../../lib/storage';
import { useAppTheme } from '../../lib/appTheme';
import { isSupportedImageFile, getMaxRawImageBytes } from '../../lib/imageConvert';
import { useUploadProgress, UploadProgressBar } from '../UploadProgressBar';
import UploadThumb from '../UploadThumb';

const TYPES: { value: FeedbackType; label: string; icon: React.ElementType }[] = [
  { value: 'feature_request', label: 'Feature Request', icon: Lightbulb },
  { value: 'general', label: 'General', icon: MessageSquare },
  { value: 'bug', label: 'Bug Report', icon: Bug },
  { value: 'testimonial', label: 'Testimonial', icon: Heart },
  { value: 'complaint', label: 'Issue', icon: AlertCircle },
];

function resolveInitialType(param: string | null): FeedbackType {
  if (param === 'bug') return 'bug';
  if (param === 'feature' || param === 'feature_request') return 'feature_request';
  if (param === 'general') return 'general';
  if (param === 'testimonial') return 'testimonial';
  if (param === 'complaint') return 'complaint';
  return 'feature_request';
}

/**
 * "Share Your Feedback" form card — type pills, subject, message with character
 * counter, optional screenshot, email, and required user consent checkbox.
 * Persists via submitFeedback().
 */
export const FeedbackForm: React.FC<{ onSuccess: (ticketId: string) => void }> = ({ onSuccess }) => {
  const [searchParams] = useSearchParams();
  const activeUser = useActiveUser();
  const { isDark } = useAppTheme();

  const [type, setType] = useState<FeedbackType>(() => resolveInitialType(searchParams.get('type')));
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(() => activeUser?.email || '');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshot, setScreenshot] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [screenshotError, setScreenshotError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFailed, setUploadFailed] = useState(false);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const screenshotUp = useUploadProgress();

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (paramType) setType(resolveInitialType(paramType));
  }, [searchParams]);

  useEffect(() => {
    if (activeUser?.email && !email) {
      setEmail(activeUser.email);
    }
  }, [activeUser?.email, email]);

  const uploadScreenshotFile = async (file: File) => {
    setScreenshotFile(file);
    setScreenshotUrl('');
    setScreenshotError('');
    setUploadFailed(false);
    setUploadProgress(0.05);
    try {
      const uploadedUrl = await screenshotUp.runFile(file, 'Uploading screenshot…', (report) =>
        StorageService.uploadImage(file, 'products', (pct) => {
          setUploadProgress((prev) => Math.max(prev, Math.min(0.99, pct / 100)));
          report(pct);
        }),
      );
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'screenshot';
      setScreenshot(`${baseName}.webp`);
      setScreenshotUrl(uploadedUrl);
      setUploadProgress(1);
    } catch (err: any) {
      setUploadFailed(true);
      setScreenshotError(err?.message || 'Could not process this screenshot. Please try another image.');
    }
  };

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setScreenshotError('Please choose a valid image file.');
      e.target.value = '';
      return;
    }
    if (file.size > getMaxRawImageBytes()) {
      setScreenshotError('Screenshot must be under 20MB.');
      e.target.value = '';
      return;
    }
    e.target.value = '';
    await uploadScreenshotFile(file);
  };

  const isUploadingScreenshot = Boolean(screenshotFile) && !uploadFailed && uploadProgress < 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setError('Please write a short message (at least 5 characters).');
      return;
    }
    if (email.trim() && !isValidEmailAddress(email.trim())) {
      setError('Please enter a valid email address or leave the field empty.');
      return;
    }
    if (!consent) {
      setError('Please tick the consent box before submitting your feedback.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const attachmentNote = screenshotUrl && /^https?:\/\//i.test(screenshotUrl)
        ? `\n\nScreenshot: ${screenshotUrl}`
        : screenshot
        ? `\n\nScreenshot: ${screenshot}`
        : '';
      const submitted = await submitFeedback({
        feedback_type: type,
        message: `${message.trim()}${attachmentNote}`,
        rating: null,
        subject,
        email,
      });
      onSuccess(submitted.id);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch {
      setError('Could not send your feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full h-11 px-3.5 rounded-xl border border-black/[0.09] dark:border-white/[0.11] bg-[#F9F9FB] dark:bg-[#1C1C1F] text-[14px] text-[#111113] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#71717A] outline-none focus:bg-white dark:focus:bg-[#18181B] focus:ring-2 focus:ring-[#007AFF]/35 focus:border-[#007AFF] transition';

  return (
    <section
      className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-5 sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-16px_rgba(15,23,42,0.10)] dark:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.65)]"
      aria-labelledby="fb-form-title"
    >
      <div className="border-b border-black/[0.06] dark:border-white/[0.07] pb-4">
        <h2 id="fb-form-title" className="text-[20px] font-bold tracking-[-0.02em] text-[#111113] dark:text-white">
          Share Your Feedback
        </h2>
        <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
          Pick a category and tell us what&apos;s on your mind.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
        {/* Category Pill Selector */}
        <div>
          <span className="block text-[12.5px] font-semibold text-[#374151] dark:text-[#D4D4D8] mb-2">
            Feedback Type
          </span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Feedback Type">
            {TYPES.map((t) => {
              const Icon = t.icon;
              const selected = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setType(t.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'border-[#007AFF] bg-[#007AFF] text-white shadow-[0_4px_12px_-3px_rgba(0,122,255,0.45)]'
                      : 'border-black/[0.08] dark:border-white/[0.1] bg-[#F9F9FB] dark:bg-[#1C1C1F] text-[#374151] dark:text-[#D4D4D8] hover:border-black/[0.16] dark:hover:border-white/[0.2] hover:bg-white dark:hover:bg-[#222226]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${selected ? 'text-white' : 'text-[#6B7280] dark:text-[#9CA3AF]'}`} aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="fb-subject" className="block text-[12.5px] font-semibold text-[#374151] dark:text-[#D4D4D8] mb-1.5">
            Subject
          </label>
          <input
            id="fb-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={120}
            placeholder="e.g. Add more templates, improve editor, etc."
            className={inputCls}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="fb-message" className="block text-[12.5px] font-semibold text-[#374151] dark:text-[#D4D4D8]">
              Your Message <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <span className="text-[11.5px] text-[#9CA3AF] dark:text-[#71717A] tabular-nums">
              {message.length}/1000
            </span>
          </div>
          <textarea
            id="fb-message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value.slice(0, 1000));
              if (error) setError('');
            }}
            maxLength={1000}
            rows={5}
            placeholder="Tell us more about your feedback..."
            className="w-full px-3.5 py-3 rounded-xl border border-black/[0.09] dark:border-white/[0.11] bg-[#F9F9FB] dark:bg-[#1C1C1F] text-[14px] leading-relaxed text-[#111113] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#71717A] outline-none focus:bg-white dark:focus:bg-[#18181B] focus:ring-2 focus:ring-[#007AFF]/35 focus:border-[#007AFF] transition resize-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-[12.5px] font-semibold text-[#374151] dark:text-[#D4D4D8] mb-1.5">
              Screenshot <span className="font-normal text-[#9CA3AF]">(Optional)</span>
            </p>
            <label
              htmlFor="fb-screenshot"
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-black/[0.14] dark:border-white/[0.14] bg-[#F9F9FB] dark:bg-[#1C1C1F] px-4 py-5 text-center cursor-pointer hover:border-[#007AFF]/60 hover:bg-[#007AFF]/[0.04] dark:hover:bg-[#0A84FF]/[0.08] transition-colors"
            >
              <ImagePlus className="w-5 h-5 text-[#007AFF]" aria-hidden="true" />
              <span className="text-[12.5px] font-semibold text-[#374151] dark:text-[#E4E4E7]">
                Upload image
              </span>
              <span className="text-[11px] text-[#9CA3AF] dark:text-[#71717A]">
                PNG, JPG, WebP up to 20MB
              </span>
              <input
                id="fb-screenshot"
                type="file"
                accept="image/*"
                disabled={screenshotUp.active}
                className="sr-only"
                onChange={handleScreenshotChange}
              />
            </label>
            <UploadProgressBar {...screenshotUp} tone={isDark ? 'dark' : 'light'} className="mt-2" />
            {screenshotError && (
              <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-500">
                {screenshotError}
              </p>
            )}
            {screenshotFile && (
              <div className="mt-2.5 flex items-center gap-3">
                <UploadThumb
                  file={screenshotFile}
                  progress={uploadProgress}
                  error={uploadFailed}
                  onRetry={() => void uploadScreenshotFile(screenshotFile)}
                  onRemove={() => {
                    setScreenshotFile(null);
                    setScreenshot('');
                    setScreenshotUrl('');
                    setUploadProgress(0);
                    setUploadFailed(false);
                    setScreenshotError('');
                  }}
                />
                <span className="min-w-0 flex-1 text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="block font-semibold text-[#111113] dark:text-white truncate">
                    {screenshot || screenshotFile.name}
                  </span>
                  <span className="block">
                    {uploadFailed
                      ? 'Failed — tap Retry'
                      : isUploadingScreenshot
                      ? `Uploading ${Math.round(uploadProgress * 100)}%…`
                      : 'Ready to submit'}
                  </span>
                </span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="fb-email" className="block text-[12.5px] font-semibold text-[#374151] dark:text-[#D4D4D8] mb-1.5">
              Your Email <span className="font-normal text-[#9CA3AF]">(Optional)</span>
            </label>
            <input
              id="fb-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              placeholder="you@example.com"
              className={inputCls}
            />
            <p className="mt-1.5 text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
              We&apos;ll only use this to follow up if needed.
            </p>
          </div>
        </div>

        {/* User Consent Checkbox */}
        <label
          htmlFor="fb-consent"
          className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 cursor-pointer select-none transition-colors ${
            consent
              ? 'border-[#007AFF]/45 bg-[#007AFF]/[0.05] dark:bg-[#0A84FF]/[0.10]'
              : 'border-black/[0.08] dark:border-white/[0.1] bg-[#F9F9FB] dark:bg-[#1C1C1F] hover:border-black/[0.16] dark:hover:border-white/[0.18]'
          }`}
        >
          <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
            <input
              id="fb-consent"
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked && error) setError('');
              }}
              required
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#007AFF]/40 ${
                consent
                  ? 'border-[#007AFF] bg-[#007AFF] text-white shadow-xs'
                  : 'border-black/[0.2] dark:border-white/[0.25] bg-white dark:bg-[#141416] text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            </span>
          </span>
          <span className="text-[12.5px] leading-snug text-[#4B5563] dark:text-[#A1A1AA]">
            I consent to Linkos collecting and reviewing my feedback to improve the platform, in accordance with the{' '}
            <Link
              to="/legal?policy=privacy"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-[#007AFF] dark:text-[#60A5FA] hover:underline"
            >
              Privacy Policy
            </Link>
            . <span className="text-red-500 font-semibold" aria-hidden="true">*</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-[12.5px] font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !consent || isUploadingScreenshot}
          aria-disabled={submitting || !consent || isUploadingScreenshot}
          className="w-full h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.99] shadow-[0_6px_20px_-4px_rgba(0,122,255,0.45)] transition flex items-center justify-center gap-2 text-[14.5px] font-semibold text-white cursor-pointer disabled:opacity-45 disabled:shadow-none disabled:hover:bg-[#007AFF] disabled:active:scale-100 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {submitting ? 'Submitting...' : 'Submit Feedback'}
        </button>
      </form>
    </section>
  );
};
