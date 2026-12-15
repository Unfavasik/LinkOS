import React, { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { StorageService } from '../../lib/storage';
import { verifyAdmin } from '../../lib/adminAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import { LinkOsLogo } from '../../components/common/LinkOsLogo';

/** Guards the admin panel using a fresh active-admin lookup for the Supabase session. */
export const AdminRoute: React.FC = () => {
  const [status, setStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [deniedPath, setDeniedPath] = useState<'/dashboard' | '/login'>('/dashboard');
  const statusRef = useRef<'checking' | 'allowed' | 'denied'>('checking');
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

    // Safety timeout: never stay stuck on loading for more than 5 seconds
    const timeout = setTimeout(() => {
      if (alive) {
        setDeniedPath(StorageService.getActiveUser() ? '/dashboard' : '/login');
        setStatus('denied');
      }
    }, 5000);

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
          } catch (e) {
            console.log('[v0] AdminRoute session check error:', e);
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

        const admin = await verifyAdmin(user.email, user.id);
        if (alive) {
          verifiedUserIdRef.current = admin ? user.id : null;
          setDeniedPath('/dashboard');
          setStatus(admin ? 'allowed' : 'denied');
        }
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

  if (status === 'denied') return <Navigate to={deniedPath} replace />;

  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
};
