import React, { useEffect, useState } from 'react';
import { Fingerprint, KeyRound, ShieldCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { iosToast } from '../../lib/iosToastStore';

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials)
  );
}

export const PasskeySettingsCard: React.FC = () => {
  const [supported] = useState(() => isWebAuthnSupported());
  const [hasPlatformAuthenticator, setHasPlatformAuthenticator] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supported || !window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
      setHasPlatformAuthenticator(false);
      return;
    }
    let alive = true;
    void window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      .then((ok) => {
        if (alive) setHasPlatformAuthenticator(ok);
      })
      .catch(() => {
        if (alive) setHasPlatformAuthenticator(false);
      });
    return () => {
      alive = false;
    };
  }, [supported]);

  const handleRegisterPasskey = async () => {
    if (!supported) {
      iosToast.error('Passkeys unsupported', 'Your browser does not support WebAuthn passkeys.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      iosToast.error('Unavailable', 'Passkey setup requires an active connection.');
      return;
    }

    setBusy(true);
    try {
      const mfaAny = supabase.auth.mfa as unknown as {
        enroll?: (params: { factorType: string; friendlyName?: string }) => Promise<{ error?: { message?: string } | null }>;
      };
      if (typeof mfaAny.enroll !== 'function') {
        iosToast.info('Passkeys', 'WebAuthn passkey enrollment is not enabled on this project yet.');
        return;
      }
      const { error } = await mfaAny.enroll({
        factorType: 'webauthn',
        friendlyName: 'Device Passkey',
      });
      if (error) {
        iosToast.info(
          'Passkeys',
          /webauthn|disabled|not enabled|unsupported/i.test(error.message || '')
            ? 'Enable WebAuthn MFA in Supabase Auth settings to activate passkeys.'
            : error.message || 'Could not enroll passkey.',
        );
        return;
      }
      iosToast.saved('Passkey added', 'You can now verify with your device passkey.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E5EA] dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#007AFF]/10 text-[#007AFF]">
            <Fingerprint className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#111113] dark:text-white">
              Passkeys (WebAuthn)
            </h3>
            <p className="mt-0.5 text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
              {!supported
                ? 'This browser does not support hardware or biometric passkeys.'
                : hasPlatformAuthenticator
                  ? 'Face ID, Touch ID, or device passkey is supported on this device.'
                  : 'Use a hardware security key or synced passkey for phishing-resistant login.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!supported || busy}
          onClick={() => void handleRegisterPasskey()}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#007AFF] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? 'Checking...' : 'Add Passkey'}</span>
        </button>
      </div>

      {supported && (
        <div className="mt-3 flex items-center gap-2 text-[12px] text-[#34C759]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>WebAuthn API active in this browser</span>
        </div>
      )}
    </div>
  );
};
