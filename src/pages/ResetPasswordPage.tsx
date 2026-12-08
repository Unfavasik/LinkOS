import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, ChevronLeft, Eye, EyeOff, Lock, MailCheck, ShieldCheck } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ScrollReveal } from '../components/landing/ScrollMotion';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured. Please open the reset link again from the deployed app.');
      return;
    }

    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        throw new Error('This reset link is expired or invalid. Please request a new one.');
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut();
      setInfo('Your password was updated. You can now sign in with your new password.');
      window.setTimeout(() => navigate('/login'), 1200);
    } catch (err: any) {
      setError(err?.message || 'Could not update your password. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-[#E5E5EA] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/login"
            className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-medium text-[#007AFF] transition-opacity hover:opacity-80 whitespace-nowrap"
          >
            <ChevronLeft className="h-5 w-5 -ml-1.5" strokeWidth={2.2} aria-hidden="true" />
            Login
          </Link>
          <Link to="/" aria-label="Linkos home" className="shrink-0">
            <LinkOsLogo size="md" tone="dark" />
          </Link>
          <span className="w-14" aria-hidden="true" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-10">
        <ScrollReveal direction="down" distance={30} amount={0.1} margin="0px 0px 0px 0px" once>
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#007AFF] shadow-sm">
              <Lock className="h-6 w-6 text-white" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-[#111827]">
              Reset password
            </h1>
            <p className="mt-1.5 text-[14px] leading-[1.45] text-[#6B7280]">
              Choose a new password for your Linkos account.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="down" distance={34} delay={0.07} amount={0.1} margin="0px 0px 0px 0px" once>
          <div className="mt-6 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/10 px-3.5 py-3 text-[13px] leading-[1.45] text-[#D70015]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B30]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#34C759]/25 bg-[#34C759]/10 px-3.5 py-3 text-[13px] leading-[1.45] text-[#248A3D]"
            >
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#34C759]" aria-hidden="true" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-password" className="mb-1.5 block text-[13px] font-medium text-[#1C1C1E]">
                New password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" aria-hidden="true" />
                <input
                  id="reset-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  className="h-12 w-full rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] pl-10 pr-12 text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none transition-colors focus:border-[#007AFF] focus:bg-white focus:ring-2 focus:ring-[#007AFF]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-password-confirm" className="mb-1.5 block text-[13px] font-medium text-[#1C1C1E]">
                Confirm new password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" aria-hidden="true" />
                <input
                  id="reset-password-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  className="h-12 w-full rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] pl-10 pr-12 text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none transition-colors focus:border-[#007AFF] focus:bg-white focus:ring-2 focus:ring-[#007AFF]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
                >
                  {showConfirm ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <p className="flex items-center gap-1.5 text-[12px] text-[#6B7280]">
              <CheckCircle2 className={`h-3.5 w-3.5 ${password.length >= 8 ? 'text-[#34C759]' : 'text-[#C7C7CC]'}`} aria-hidden="true" />
              Use at least 8 characters
            </p>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] text-[15px] font-semibold text-white transition-colors hover:bg-[#0066D6] active:scale-[0.99] disabled:opacity-50"
            >
              <span>{loading ? 'Updating password...' : 'Update Password'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-5 text-center text-[14px] text-[#6B7280]">
            <Link to="/login" className="font-semibold text-[#007AFF] hover:text-[#0066D6]">
              Back to Login
            </Link>
          </p>
        </div>
        </ScrollReveal>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[12px] text-[#8E8E93]">
          <ShieldCheck className="h-4 w-4 text-[#34C759]" aria-hidden="true" />
          Your data is secure with industry-standard encryption.
        </p>
      </main>
    </div>
  );
};
