import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { StorageService } from '../../lib/storage';
import { verifyAdmin } from '../../lib/adminAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { AdminLayout } from './AdminLayout';
import { LinkosAnimatedLogo, SPLASH_BG_POSTER, SPLASH_BG_VIDEO } from '../../components/common/SplashScreen';

/** Guards the admin panel using a fresh active-admin lookup for the Supabase session. */
export const AdminRoute: React.FC = () => {
  const [status, setStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [deniedPath, setDeniedPath] = useState<'/dashboard' | '/login'>('/dashboard');

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setDeniedPath('/login');
        setStatus('denied');
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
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
            setDeniedPath('/login');
            setStatus('denied');
          }
          return;
        }

        const admin = await verifyAdmin(user.email, user.id);
        if (alive) {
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
      <div className="relative min-h-screen overflow-hidden bg-[#0B1220] flex items-center justify-center" role="status" aria-live="polite">
        <video
          src={SPLASH_BG_VIDEO}
          poster={SPLASH_BG_POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover pointer-events-none"
        />
        <div className="absolute inset-0 bg-black/28 pointer-events-none" aria-hidden="true" />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <LinkosAnimatedLogo
            tone="light"
            className="w-[220px] h-auto"
          />
          <p className="text-[14px] text-white/90 font-medium">Opening Admin Panel...</p>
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
