import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { StorageService } from '../../lib/storage';
import { verifyAdminDetailed } from '../../lib/adminAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import { LinkOsLogo } from '../../components/common/LinkOsLogo';

/** Guards the admin panel using a fresh active-admin lookup for the Supabase session. */
export const AdminRoute: React.FC = () => {
  const [status, setStatus] = useState<'checking' | 'allowed' | 'denied' | 'error'>('checking');
  const [deniedPath, setDeniedPath] = useState<'/dashboard' | '/login'>('/dashboard');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const statusRef = useRef<'checking' | 'allowed' | 'denied' | 'error'>('checking');
  const verifiedUserIdRef = useRef<string | null>(null);
  statusRef.current = status;

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        verifiedUserIdRef.current = null;
        setDeniedPath('/login');
        setStatus('denied');
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        const nextUid = session?.user?.id ?? null;
        // Supabase re-emits SIGNED_IN on tab focus/token refresh. Keep the admin
        // workspace mounted without flashing a full-screen loading state when the
        // same verified admin user stays signed in.
        if (statusRef.current === 'allowed' && nextUid && nextUid === verifiedUserIdRef.current) {
          return;
        }
        setStatus('checking');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (status !== 'checking') return;
    let alive = true;

    // Safety timeout: never stay stuck on loading, and show retry UI instead of
    // bouncing an admin to /dashboard on slow connections.
    const timeout = setTimeout(() => {
      if (alive) {
        setErrorMessage('Verification timed out. Please check your connection and try again.');
        setStatus('error');
      }
    }, 5500);

    const checkAccess = async () => {
      try {
        // Restore the local user shape from the Supabase session when needed.
        let user = StorageService.getActiveUser();

        // A browser-local user alone is not authentication; verification below
        // always derives identity from the Supabase session.
        if (!user && isSupabaseConfigured && supabase) {
          try {
            const { data } = await supabase.auth.getSession();
            if (data?.session?.user) {
              user = {
                id: data.session.user.id,
                email: data.session.user.email || 'admin@linkos.dev',
              };
              StorageService.setActiveUser(user);
            }
          } catch {
            if (alive) {
              setErrorMessage('Could not verify your session due to a network error.');
              setStatus('error');
            }
            return;
          }
        }

        if (!user) {
          if (alive) {
            verifiedUserIdRef.current = null;
            setDeniedPath('/login');
            setStatus('denied');
          }
          return;
        }

        if (isSupabaseConfigured && supabase) {
          const { data: aal } = await supabase.auth.mfa
            .getAuthenticatorAssuranceLevel()
            .catch(() => ({ data: null }));
          if (aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2') {
            if (alive) {
              verifiedUserIdRef.current = null;
              setDeniedPath('/login');
              setStatus('denied');
            }
            return;
          }
        }

        const result = await verifyAdminDetailed(user.email, user.id);
        if (!alive) return;
        if (result.status === 'error') {
          setErrorMessage(
            result.reason === 'timeout'
              ? 'Admin verification timed out. Please try again.'
              : 'Unable to reach verification server. Please check your connection and retry.',
          );
          setStatus('error');
          return;
        }
        verifiedUserIdRef.current = result.status === 'admin' ? user.id : null;
        setDeniedPath('/dashboard');
        setStatus(result.status === 'admin' ? 'allowed' : 'denied');
      } finally {
        clearTimeout(timeout);
      }
    };

    void checkAccess();

    return () => {
      alive = false;
      clearTimeout(timeout);
    };
  }, [status]);

  if (status === 'checking') {
    return (
      <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#F4F8FF] via-[#F2F2F7] to-[#EAF3FF] flex items-center justify-center px-6" role="status" aria-live="polite">
        <div className="relative z-10 flex flex-col items-center gap-3.5">
          <LinkOsLogo className="h-9 w-auto" />
          <div className="inline-flex items-center gap-2 text-[13.5px] text-[#3C3C43] font-medium">
            <Loader2 className="h-4 w-4 animate-spin text-[#007AFF]" aria-hidden="true" />
            <span>Opening Admin Panel...</span>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-[#F2F2F7] flex items-center justify-center px-5">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl bg-white border border-[#E5E5EA] p-7 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF9500]/12">
            <AlertCircle className="h-6 w-6 text-[#FF9500]" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            Unable to verify admin access
          </h1>
          <p className="mt-1.5 text-[14px] text-[#6B7280] leading-[1.45]">
            {errorMessage || 'A temporary connection problem interrupted verification.'}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                setStatus('checking');
              }}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
            <Link
              to="/"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-4 text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'denied') return <Navigate to={deniedPath} replace />;

  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
};
