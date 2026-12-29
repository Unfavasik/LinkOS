import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ShieldCheck, ShieldAlert, KeyRound, Loader2, Check, Copy } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { IosIcon } from '../common/IosIcon';
import { FormFieldError } from '../common/FormFieldError';
import { iosToast } from '../../lib/iosToastStore';

interface EnrolledTotpFactor {
  id: string;
  friendly_name?: string;
  status: string;
}

interface TwoFactorSettingsCardProps {
  onStatusChange?: (enabled: boolean) => void;
}

export const TwoFactorSettingsCard: React.FC<TwoFactorSettingsCardProps> = ({ onStatusChange }) => {
  const [loading, setLoading] = useState(true);
  const [factors, setFactors] = useState<EnrolledTotpFactor[]>([]);
  const [enrolling, setEnrolling] = useState(false);
  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null);
  const [disablingFactorId, setDisablingFactorId] = useState<string | null>(null);
  const [disableCode, setDisableCode] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [manualSecret, setManualSecret] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  const loadFactors = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) throw listErr;
      const totp = (data?.totp ?? []).filter((f) => f.status === 'verified');
      setFactors(totp);
      onStatusChangeRef.current?.(totp.length > 0);
    } catch {
      // Ignore if user has no active Supabase session
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFactors();
  }, [loadFactors]);

  const startEnrollment = async () => {
    if (!supabase) return;
    setError(null);
    setEnrolling(true);
    try {
      // Clean up any stale unverified TOTP factors so re-enrollment never conflicts
      const { data: existing } = await supabase.auth.mfa.listFactors();
      const unverified = (existing?.all ?? []).filter(
        (f) => f.factor_type === 'totp' && f.status !== 'verified',
      );
      for (const stale of unverified) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id });
      }

      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'LinkOS Authenticator',
      });
      if (enrollErr) throw enrollErr;

      let renderedQr = data.totp.qr_code || '';
      if (data.totp.uri) {
        try {
          renderedQr = await QRCode.toDataURL(data.totp.uri, {
            width: 176,
            margin: 1,
            color: { dark: '#000000', light: '#ffffff' },
          });
        } catch {
          // Fallback to Supabase's qr_code data URI
        }
      }

      setPendingFactorId(data.id);
      setQrCodeUrl(renderedQr);
      setManualSecret((data.totp.secret || '').replace(/\s+/g, '').toUpperCase());
      setVerifyCode('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to start 2FA setup.';
      setError(msg);
      iosToast.error('2FA Setup Failed', msg);
    } finally {
      setEnrolling(false);
    }
  };

  const confirmEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !pendingFactorId) return;
    const code = verifyCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: pendingFactorId,
        code,
      });
      if (verifyErr) throw verifyErr;
      setPendingFactorId(null);
      setQrCodeUrl(null);
      setManualSecret(null);
      setVerifyCode('');
      iosToast.success('2FA Enabled', 'Two-factor authentication is now active on your account.');
      await loadFactors();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid verification code.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const disableFactor = async (factorId: string) => {
    if (!supabase) return;
    setSubmitting(true);
    setError(null);
    try {
      // Supabase requires AAL2 to unenroll a verified TOTP factor
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel !== 'aal2') {
        setDisablingFactorId(factorId);
        setDisableCode('');
        setSubmitting(false);
        return;
      }
      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({ factorId });
      if (unenrollErr) throw unenrollErr;
      setDisablingFactorId(null);
      iosToast.info('2FA Disabled', 'Two-factor authentication was removed.');
      await loadFactors();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not disable 2FA.';
      setError(msg);
      iosToast.error('2FA Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDisableFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !disablingFactorId) return;
    const code = disableCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your authenticator app to disable 2FA.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: disablingFactorId,
        code,
      });
      if (verifyErr) throw verifyErr;
      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({
        factorId: disablingFactorId,
      });
      if (unenrollErr) throw unenrollErr;
      setDisablingFactorId(null);
      setDisableCode('');
      iosToast.info('2FA Disabled', 'Two-factor authentication was removed.');
      await loadFactors();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid verification code.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isSupabaseConfigured) return null;

  const activeFactor = factors[0];

  return (
    <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <IosIcon icon={activeFactor ? ShieldCheck : ShieldAlert} color={activeFactor ? 'green' : 'blue'} size="row" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[15px] font-semibold tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
                Authenticator App (2FA)
              </h3>
              <span
                className={`text-[11.5px] font-semibold px-2 py-0.5 rounded-full ${
                  activeFactor
                    ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                    : 'bg-[#e5e8ed]/70 dark:bg-white/[0.08] text-[#646b78] dark:text-[#8e8e93]'
                }`}
              >
                {activeFactor ? 'Active' : 'Off'}
              </span>
            </div>
            <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
              {activeFactor
                ? 'A 6-digit verification code is required when signing in.'
                : 'Protect your account with Google Authenticator, 1Password, or Apple Passwords.'}
            </p>
          </div>
        </div>

        {!loading && !activeFactor && !pendingFactorId && (
          <div className="shrink-0">
            <Button
              variant="primary"
              size="md"
              label={enrolling ? 'Preparing...' : 'Enable 2FA'}
              icon={enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              isDisabled={enrolling}
              onClick={startEnrollment}
            />
          </div>
        )}

        {!loading && activeFactor && !disablingFactorId && (
          <div className="shrink-0">
            <Button
              variant="destructive"
              size="md"
              label={submitting ? 'Removing...' : 'Disable 2FA'}
              isDisabled={submitting}
              onClick={() => disableFactor(activeFactor.id)}
            />
          </div>
        )}
      </div>

      {disablingFactorId && (
        <form onSubmit={confirmDisableFactor} className="pt-3 border-t border-[#e5e8ed] dark:border-white/[0.07] space-y-3">
          <p className="text-[13px] text-[#3C3C43] dark:text-[#E5E5EA]">
            Enter the 6-digit code from your authenticator app to confirm disabling 2FA.
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="123456"
              aria-invalid={Boolean(error)}
              className="w-36 h-10 px-3 rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[15px] font-mono tracking-widest text-[#1C1C1E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007AFF]"
            />
            <Button
              type="submit"
              variant="destructive"
              size="md"
              label={submitting ? 'Disabling...' : 'Confirm Disable'}
              isDisabled={submitting}
            />
            <Button
              type="button"
              variant="secondary"
              size="md"
              label="Cancel"
              onClick={() => {
                setDisablingFactorId(null);
                setDisableCode('');
                setError(null);
              }}
            />
          </div>
          <FormFieldError message={error} />
        </form>
      )}

      {pendingFactorId && qrCodeUrl && (
        <form onSubmit={confirmEnrollment} className="pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="qr-light-surface p-2.5 bg-white rounded-xl border border-[#E5E5EA] shrink-0">
              <img
                src={qrCodeUrl}
                alt="Scan this QR code in Google Authenticator"
                className="w-40 h-40 block"
              />
            </div>
            <div className="space-y-2.5 flex-1 min-w-0">
              <p className="text-[13px] text-[#3C3C43] dark:text-[#E5E5EA]">
                1. Scan this QR code in Google Authenticator, or copy the full setup key below.
              </p>
              {manualSecret && (
                <div className="flex items-center gap-2 flex-wrap">
                  <code className="px-2.5 py-1.5 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[12px] font-mono text-[#1C1C1E] dark:text-white select-all break-all">
                    {manualSecret}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(manualSecret);
                      setCopiedSecret(true);
                      iosToast.copied('Setup Key Copied', 'Paste it into Google Authenticator.');
                      setTimeout(() => setCopiedSecret(false), 1800);
                    }}
                    className="p-1.5 rounded-lg border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6B7280] hover:text-[#1C1C1E] dark:hover:text-white cursor-pointer"
                    aria-label="Copy setup secret"
                  >
                    {copiedSecret ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
              <div className="pt-1">
                <label className="block text-[12px] font-medium text-[#6B7280] dark:text-[#98989D] mb-1">
                  2. Enter 6-digit verification code
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="123456"
                    aria-invalid={Boolean(error)}
                    className="w-36 h-10 px-3 rounded-xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[15px] font-mono tracking-widest text-[#1C1C1E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007AFF]"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    label={submitting ? 'Verifying...' : 'Verify & Enable'}
                    isDisabled={submitting}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    label="Cancel"
                    onClick={() => {
                      setPendingFactorId(null);
                      setQrCodeUrl(null);
                      setManualSecret(null);
                      setError(null);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
          <FormFieldError message={error} />
        </form>
      )}

      {!pendingFactorId && !disablingFactorId && <FormFieldError message={error} />}
    </div>
  );
};
