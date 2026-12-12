import React, { useState } from 'react';
import { CheckCircle2, Loader2, MessageCircle, Send } from 'lucide-react';
import type { Profile } from '../../types';
import { buildWebsiteInquiryOrder } from '../../lib/orderScope';
import { StorageService } from '../../lib/storage';

interface WebsiteInquiryFormProps {
  profile: Profile;
}

export const WebsiteInquiryForm: React.FC<WebsiteInquiryFormProps> = ({ profile }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!profile.id || profile.id.startsWith('preview_')) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitted(false);

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please add a short message so the business knows how to help.');
      return;
    }

    const order = buildWebsiteInquiryOrder(profile, {
      id: `inq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      phone,
      message,
      createdAt: new Date().toISOString(),
    });
    if (!order) {
      setError('This contact form is not available right now.');
      return;
    }

    setSubmitting(true);
    try {
      await StorageService.createOrder(order);
      setName('');
      setPhone('');
      setMessage('');
      setSubmitted(true);
    } catch {
      setError('Your message could not be sent. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact-inquiry"
      aria-labelledby="contact-inquiry-heading"
      className="border-t border-[var(--lk-border,#E5E5EA)] bg-[var(--lk-bg,#F7F7FA)] px-4 py-12 sm:px-6"
    >
      <div className="mx-auto max-w-3xl rounded-3xl border border-[var(--lk-border,#E5E5EA)] bg-[var(--lk-surface,#FFFFFF)] p-5 shadow-sm sm:p-8">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--lk-accent,#007AFF)] text-[var(--lk-accent-text,#FFFFFF)]">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="contact-inquiry-heading" className="text-xl font-bold tracking-tight text-[var(--lk-heading,#111827)] sm:text-2xl">
                Contact {profile.business_name || 'us'}
              </h2>
              <p className="mt-1 text-sm text-[var(--lk-sub,#6B7280)]">
                Send a message directly to the business.
              </p>
            </div>
          </div>

          {submitted ? (
            <div role="status" aria-live="polite" className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Your inquiry has been sent.</p>
                <p className="mt-1 text-sm">The business owner will see it in their LinkOS dashboard.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[var(--lk-text,#27272A)]">
                  Your name
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[var(--lk-border,#D1D5DB)] bg-[var(--lk-bg,#FFFFFF)] px-3 text-sm text-[var(--lk-text,#111827)] outline-none focus:border-[var(--lk-accent,#007AFF)] focus:ring-2 focus:ring-[var(--lk-accent,#007AFF)]/20"
                  />
                </label>
                <label className="block text-sm font-medium text-[var(--lk-text,#27272A)]">
                  Phone number
                  <input
                    required
                    type="tel"
                    minLength={7}
                    maxLength={24}
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[var(--lk-border,#D1D5DB)] bg-[var(--lk-bg,#FFFFFF)] px-3 text-sm text-[var(--lk-text,#111827)] outline-none focus:border-[var(--lk-accent,#007AFF)] focus:ring-2 focus:ring-[var(--lk-accent,#007AFF)]/20"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium text-[var(--lk-text,#27272A)]">
                How can we help?
                <textarea
                  required
                  minLength={5}
                  maxLength={2000}
                  rows={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="mt-1.5 w-full resize-y rounded-xl border border-[var(--lk-border,#D1D5DB)] bg-[var(--lk-bg,#FFFFFF)] px-3 py-2.5 text-sm text-[var(--lk-text,#111827)] outline-none focus:border-[var(--lk-accent,#007AFF)] focus:ring-2 focus:ring-[var(--lk-accent,#007AFF)]/20"
                />
              </label>
              {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--lk-accent,#007AFF)] px-5 py-2.5 text-sm font-semibold text-[var(--lk-accent-text,#FFFFFF)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
                {submitting ? 'Sending…' : 'Send inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
