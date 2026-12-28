import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, ImagePlus, Send } from 'lucide-react';
import { submitFeedback, type FeedbackType } from '../../lib/feedback';
import { isValidEmailAddress } from '../../lib/emailValidation';
import { StorageService } from '../../lib/storage';
import { isSupportedImageFile, getMaxRawImageBytes } from '../../lib/imageConvert';
import { useUploadProgress, UploadProgressBar } from '../UploadProgressBar';
import UploadThumb from '../UploadThumb';

const TYPES: { value: FeedbackType; label: string }[] = [
  { value: 'feature_request', label: 'Feature Request' },
  { value: 'general', label: 'General Feedback' },
  { value: 'bug', label: 'Bug Report' },
  { value: 'testimonial', label: 'Testimonial' },
  { value: 'complaint', label: 'Complaint' },
];

/**
 * "Share Your Feedback" form card — type, subject, message with character
 * counter, optional screenshot, email, and required user consent checkbox.
 * Persists via submitFeedback().
 */
export const FeedbackForm: React.FC<{ onSuccess: (ticketId: string) => void }> = ({ onSuccess }) => {
  const [type, setType] = useState<FeedbackType>('feature_request');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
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
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-[13.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition';

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm" aria-labelledby="fb-form-title">
      <h2 id="fb-form-title" className="text-[19px] font-bold text-slate-900">Share Your Feedback</h2>
      <p className="mt-1 text-[12.5px] text-slate-500">Let us know your thoughts, suggestions, or issues.</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4.5" noValidate>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="fb-type" className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
              Feedback Type
            </label>
            <div className="relative">
              <select
                id="fb-type"
                value={type}
                onChange={(e) => setType(e.target.value as FeedbackType)}
                className={`${inputCls} appearance-none pr-9`}
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="fb-subject" className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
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
        </div>

        <div>
          <label htmlFor="fb-message" className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
            Your Message
          </label>
          <textarea
            id="fb-message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value.slice(0, 1000));
              if (error) setError('');
            }}
            maxLength={1000}
            rows={6}
            placeholder="Tell us more about your feedback..."
            className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-[13.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition resize-none"
          />
          <p className="mt-1 text-right text-[11px] text-slate-400">{message.length}/1000</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-[12.5px] font-semibold text-slate-700 mb-1.5">Add Screenshot (Optional)</p>
            <label
              htmlFor="fb-screenshot"
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-colors"
            >
              <ImagePlus className="w-6 h-6 text-blue-500" aria-hidden="true" />
              <span className="text-[12px] font-semibold text-slate-700">Click to upload or drag and drop</span>
              <input
                id="fb-screenshot"
                type="file"
                accept="image/*"
                disabled={screenshotUp.active}
                className="sr-only"
                onChange={handleScreenshotChange}
              />
            </label>
            <UploadProgressBar {...screenshotUp} tone="light" className="mt-2" />
            {screenshotError && (
              <p role="alert" className="mt-1.5 text-[11.5px] font-medium text-red-500">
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
                <span className="min-w-0 flex-1 text-[11.5px] text-slate-500">
                  <span className="block font-semibold text-slate-700 truncate">{screenshot || screenshotFile.name}</span>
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
            <label htmlFor="fb-email" className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
              Your Email (Optional)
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
            <p className="mt-1.5 text-[11px] text-slate-400">We&apos;ll only use this to follow up if needed.</p>
          </div>
        </div>

        {/* User Consent Checkbox */}
        <label
          htmlFor="fb-consent"
          className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 cursor-pointer select-none transition-colors ${
            consent
              ? 'border-[#007AFF]/40 bg-[#007AFF]/[0.04]'
              : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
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
                  : 'border-slate-300 bg-white text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            </span>
          </span>
          <span className="text-[12.5px] leading-snug text-slate-600">
            I consent to Linkos collecting and reviewing my feedback to improve the platform, in accordance with the{' '}
            <Link
              to="/legal?policy=privacy"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-[#007AFF] hover:underline"
            >
              Privacy Policy
            </Link>
            . <span className="text-red-500 font-semibold" aria-hidden="true">*</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="text-[12.5px] font-medium text-red-500">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !consent || isUploadingScreenshot}
          aria-disabled={submitting || !consent || isUploadingScreenshot}
          className="w-full h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.99] transition flex items-center justify-center gap-2 text-[14px] font-bold text-white cursor-pointer disabled:opacity-45 disabled:hover:bg-[#007AFF] disabled:active:scale-100 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {submitting ? 'Submitting...' : 'Submit Feedback'}
        </button>
      </form>
    </section>
  );
};
