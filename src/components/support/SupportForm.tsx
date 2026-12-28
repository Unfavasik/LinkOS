import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, FileText, Mail, MessageCircle, Paperclip, Send, Tag, User } from 'lucide-react';
import { submitSupportTicket, type SupportTicket } from '../../lib/supportTickets';
import { isValidEmailAddress } from '../../lib/emailValidation';
import { StorageService } from '../../lib/storage';
import { isSupportedImageFile, getMaxRawImageBytes } from '../../lib/imageConvert';
import { supabase } from '../../lib/supabase';
import {
  mergeActiveUserIdentity,
  shouldClearActiveUserOnAuthEvent,
} from '../../lib/authSession';
import { IosIcon } from '../common/IosIcon';
import { useUploadProgress, UploadProgressBar } from '../UploadProgressBar';
import UploadThumb from '../UploadThumb';

// Values must match the support_tickets.category check constraint in the DB.
const SUBJECTS = [
  { value: 'general', label: 'General Question' },
  { value: 'account', label: 'Account & Settings' },
  { value: 'billing', label: 'Billing & Payments' },
  { value: 'technical', label: 'Technical Issue' },
  { value: 'bug', label: 'Bug Report' },
  { value: 'feature_request', label: 'Feature Request' },
];

const inputCls =
  'mt-1.5 w-full h-11 px-3.5 rounded-xl border border-[#E5E5EA] bg-white text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 focus:border-[#007AFF]';

/**
 * "Send Us a Message" form — persists to the support_tickets table via
 * submitSupportTicket and hands the created ticket to the page so the
 * success / track views can use it.
 */
export const SupportForm: React.FC<{ onSuccess: (ticket: SupportTicket) => void }> = ({ onSuccess }) => {
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject')?.trim() || '';
  const [account, setAccount] = useState(() => StorageService.getActiveUser());
  const [name, setName] = useState(() => account?.business_name || '');
  const [email, setEmail] = useState(() => account?.email || '');
  const [username, setUsername] = useState(() => account?.username || '');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [category, setCategory] = useState(() => (initialSubject ? 'account' : ''));
  const [relatedTemplate, setRelatedTemplate] = useState('');
  const [message, setMessage] = useState(() =>
    initialSubject ? `Requesting review for ${initialSubject}.\n\nPlease help check why this website was suspended.` : '',
  );
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const attachUp = useUploadProgress();

  const isSignedIn = Boolean(account?.id && account?.email);

  useEffect(() => {
    let alive = true;
    const restoreAccount = async () => {
      let next = StorageService.getActiveUser();
      if (!next && supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user) {
            next = mergeActiveUserIdentity(StorageService.getActiveUser(), {
              id: data.session.user.id,
              email: data.session.user.email || '',
            });
            StorageService.setActiveUser(next);
          }
        } catch {
          // Keep current state if offline
        }
      }
      if (alive) setAccount(next);
    };
    void restoreAccount();

    const subscription = supabase?.auth.onAuthStateChange((event, session) => {
      if (shouldClearActiveUserOnAuthEvent(event, session)) {
        StorageService.setActiveUser(null);
        setAccount(null);
        return;
      }
      if (!session?.user) return;
      const next = mergeActiveUserIdentity(StorageService.getActiveUser(), {
        id: session.user.id,
        email: session.user.email || '',
      });
      StorageService.setActiveUser(next);
      setAccount(next);
    }).data.subscription;

    return () => {
      alive = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!account) return;
    let alive = true;
    void StorageService.getCurrentUserProfile().then((profile) => {
      if (!alive || !profile) return;
      setName(profile.business_name || account.business_name || '');
      setEmail(profile.email || account.email || '');
      setUsername(profile.username || account.username || '');
      setAvatarUrl(profile.avatar_url || '');
    });
    return () => {
      alive = false;
    };
  }, [account]);

  const canSubmit = name.trim() !== '' && email.trim() !== '' && category !== '' && message.trim() !== '';

  const [fileUrl, setFileUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(false);

  const uploadAttachmentFile = async (f: File) => {
    setFile(f);
    setFileUrl('');
    setFileError('');
    setUploadError(false);
    setUploadProgress(0.05);
    try {
      const uploadedUrl = await attachUp.runFile(f, 'Uploading image…', (report) =>
        StorageService.uploadImage(f, 'products', (pct) => {
          setUploadProgress((prev) => Math.max(prev, Math.min(0.99, pct / 100)));
          report(pct);
        }),
      );
      setUploadProgress(1);
      setFileUrl(uploadedUrl);
    } catch (err: any) {
      setUploadError(true);
      setFileError(err?.message || 'Could not upload this image. Please try again.');
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    if (!f) return;
    if (!isSupportedImageFile(f)) {
      setFileError('Please upload a supported image file (JPEG, PNG, WebP, GIF, BMP, or AVIF).');
      e.target.value = '';
      return;
    }
    const maxBytes = getMaxRawImageBytes();
    if (f.size > maxBytes) {
      setFileError('Image is too large. Maximum size is 20MB.');
      e.target.value = '';
      return;
    }
    e.target.value = '';
    await uploadAttachmentFile(f);
  };

  const isUploadingFile = Boolean(file) && !uploadError && uploadProgress < 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      setError('Please fill in all the required fields marked with *');
      return;
    }
    if (!isValidEmailAddress(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const fullMessage = [
        message.trim(),
        relatedTemplate.trim() ? `Related template: ${relatedTemplate.trim()}` : '',
        fileUrl && /^https?:\/\//i.test(fileUrl)
          ? `Attachment: ${fileUrl}`
          : file
          ? `Attachment: ${file.name}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');
      const ticket = await submitSupportTicket({
        category,
        subject: SUBJECTS.find((s) => s.value === category)?.label || category,
        message: fullMessage,
        email: email.trim(),
        name: name.trim(),
        username: username.trim() || null,
        avatar_url: avatarUrl.trim() || null,
      });
      onSuccess(ticket);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch {
      setError('Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-7" aria-label="Send us a message">
      <div className="flex items-start gap-3">
        <IosIcon icon={Mail} color="blue" size="feature" />
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Send Us a Message</h2>
          <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280]">
            Fill out the form below and we&apos;ll get back to you as soon as possible.
          </p>
        </div>
      </div>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
        {isSignedIn ? (
          <div className="flex items-center gap-3 rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.05] px-3.5 py-3">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-[#007AFF]/15 text-[#007AFF] flex items-center justify-center shrink-0">
              {avatarUrl.trim() ? <img src={avatarUrl.trim()} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{name || email}</p>
              <p className="text-[12px] text-[#6B7280] truncate">{username ? `@${username} · ` : ''}{email}</p>
              <p className="text-[11px] text-[#007AFF] mt-0.5">Using your LinkOS account</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label htmlFor="sup-name" className="text-[13px] font-medium text-[#1C1C1E]">
                Your Name <span className="text-[#FF3B30]">*</span>
              </label>
              <div className="relative">
                <User className="md:hidden w-4 h-4 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input id="sup-name" type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} placeholder="Enter your name" className={`${inputCls} pl-9 md:pl-3.5`} />
              </div>
            </div>
            <div>
              <label htmlFor="sup-email" className="text-[13px] font-medium text-[#1C1C1E]">
                Your Email <span className="text-[#FF3B30]">*</span>
              </label>
              <div className="relative">
                <Mail className="md:hidden w-4 h-4 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input id="sup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} placeholder="Enter your email" className={`${inputCls} pl-9 md:pl-3.5`} />
              </div>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sup-subject" className="text-[13px] font-medium text-[#1C1C1E]">
              Subject <span className="text-[#FF3B30]">*</span>
            </label>
            <div className="relative">
              <Tag className="md:hidden w-4 h-4 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <select
                id="sup-subject"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${inputCls} pl-9 md:pl-3.5 appearance-none pr-9 ${category ? 'text-[#1C1C1E]' : 'text-[#8E8E93]'}`}
              >
                <option value="" disabled>
                  Select a subject
                </option>
                {SUBJECTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#8E8E93] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            </div>
          </div>
          <div>
            <label htmlFor="sup-template" className="text-[13px] font-medium text-[#1C1C1E]">
              Related Template <span className="text-[#8E8E93] font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <FileText className="md:hidden w-4 h-4 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="sup-template"
                type="text"
                value={relatedTemplate}
                onChange={(e) => setRelatedTemplate(e.target.value)}
                placeholder="e.g. Gym Pro, Cafe Modern"
                className={`${inputCls} pl-9 md:pl-3.5`}
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="sup-message" className="text-[13px] font-medium text-[#1C1C1E]">
            Message <span className="text-[#FF3B30]">*</span>
          </label>
          <div className="relative">
            <MessageCircle className="md:hidden w-4 h-4 text-[#8E8E93] absolute left-3 top-3.5 pointer-events-none" aria-hidden="true" />
            <textarea
              id="sup-message"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
              placeholder="Tell us how we can help..."
              rows={6}
              className="mt-1.5 w-full pl-9 md:pl-3.5 pr-3.5 py-3 rounded-xl border border-[#E5E5EA] bg-white text-[14px] leading-[1.45] text-[#1C1C1E] placeholder:text-[#8E8E93] resize-none focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 focus:border-[#007AFF]"
            />
          </div>
          <p className="mt-1 text-right text-[12px] text-[#8E8E93] tabular-nums">{message.length}/1000</p>
        </div>

        {/* Attachment uploader */}
        <div>
          <input id="sup-attachment" type="file" accept="image/*" disabled={attachUp.active} className="sr-only" onChange={handleFile} />
          <UploadProgressBar {...attachUp} tone="light" className="mb-2.5" />
          {file ? (
            <div className="flex items-center gap-3.5 rounded-xl border border-[#007AFF]/25 bg-[#007AFF]/5 p-3">
              <UploadThumb
                file={file}
                progress={uploadProgress}
                error={uploadError}
                onRetry={() => void uploadAttachmentFile(file)}
                onRemove={() => {
                  setFile(null);
                  setFileUrl('');
                  setUploadProgress(0);
                  setUploadError(false);
                  setFileError('');
                }}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-[#1C1C1E] truncate">{file.name}</span>
                <span className="block text-[12px] text-[#6B7280]">
                  {uploadError
                    ? 'Upload failed — tap Retry'
                    : isUploadingFile
                    ? `Uploading ${Math.round(uploadProgress * 100)}%…`
                    : `${(file.size / 1024 / 1024).toFixed(1)} MB`}
                </span>
              </span>
            </div>
          ) : (
            <label
              htmlFor="sup-attachment"
              className="flex items-center gap-3 rounded-xl border border-dashed border-[#007AFF]/35 bg-[#007AFF]/[0.04] px-4 py-3.5 cursor-pointer active:bg-[#007AFF]/10 transition-colors"
            >
              <IosIcon icon={Paperclip} color="blue" size="row" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold text-[#007AFF]">Add Screenshot (Optional)</span>
                <span className="block text-[12px] text-[#6B7280]">Upload images or screenshots (Max 20MB)</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
            </label>
          )}
          {fileError && (
            <p role="alert" className="mt-1.5 text-[12px] font-medium text-[#FF3B30]">
              {fileError}
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-[13px] font-medium text-[#FF3B30]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || isUploadingFile}
          className="w-full h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.99] transition flex items-center justify-center gap-2 text-[15px] font-semibold text-white disabled:opacity-60"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {submitting ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </section>
  );
};
