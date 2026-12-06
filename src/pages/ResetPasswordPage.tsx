import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthAlert, AuthShell, PrimaryButton, SecurityNote, TextField } from '../components/auth/AuthShell';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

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
      setInfo('Your password was updated successfully. You can now log in with the new password.');
      window.setTimeout(() => navigate('/login'), 1200);
    } catch (err: any) {
      setError(err?.message || 'Could not update your password. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  const brandPanel = (
    <div className="flex w-full flex-col justify-between p-10 xl:p-14">
      <div>
        <h1 className="max-w-md text-4xl font-extrabold leading-[1.08] tracking-tight xl:text-[44px]">
          Secure Your <span className="text-[#3B82F6]">Account</span>
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-zinc-400">
          Choose a new password to keep your LinkOS account protected.
        </p>
        <div className="mt-10 flex items-center gap-3 text-sm text-zinc-300">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          Use at least 8 characters
        </div>
      </div>
      <p className="mt-12 text-[12px] text-zinc-500">Build a better online presence with LinkOS.</p>
    </div>
  );

  return (
    <AuthShell variant="login" left={brandPanel}>
      <h1 className="text-center text-[26px] font-extrabold tracking-tight text-white md:text-zinc-900">Reset Password</h1>
      <p className="mt-1.5 text-center text-[13px] leading-relaxed text-zinc-400 md:text-zinc-500">
        Enter a new password for your LinkOS account.
      </p>
      <div className="mt-6 md:rounded-3xl md:border md:border-zinc-100 md:bg-white md:p-8 md:shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        {error && <AuthAlert tone="error">{error}</AuthAlert>}
        {info && <AuthAlert tone="info">{info}</AuthAlert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField
            id="reset-password"
            label="New Password"
            type={showPassword ? 'text' : 'password'}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            icon={<Lock className="h-4 w-4" />}
            trailing={<button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>}
          />
          <TextField
            id="reset-password-confirm"
            label="Confirm New Password"
            type={showConfirm ? 'text' : 'password'}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            icon={<Lock className="h-4 w-4" />}
            trailing={<button type="button" onClick={() => setShowConfirm((value) => !value)} aria-label={showConfirm ? 'Hide password' : 'Show password'}>{showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>}
          />
          <PrimaryButton type="submit" disabled={loading}>
            <span>{loading ? 'Updating password...' : 'Update Password'}</span>
            <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        </form>
        <p className="mt-5 text-center text-[13px] text-zinc-400 md:text-zinc-600">
          <Link to="/login" className="font-semibold text-[#1D7AFC]">Back to Login</Link>
        </p>
        <SecurityNote />
      </div>
    </AuthShell>
  );
};
