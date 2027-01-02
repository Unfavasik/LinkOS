import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { Home, LayoutGrid, Plus, Tag, LayoutDashboard, UserRound, ShieldCheck } from 'lucide-react';
import { useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
import {
  getPublicMobileDockTabs,
  isRouteInPublicDockTab,
  resolveNavRole,
} from '../../lib/navigationFlow';
import { triggerHaptic } from '../../lib/haptics';
import { authDrawer } from '../../lib/authDrawerStore';
import { ProgressiveBlur } from './ProgressiveBlur';
import { useScrollDirectionHide } from '../../hooks/useScrollDirectionHide';

const SPRING_DOCK = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.7 };

const TAB_ICONS: Record<string, React.ElementType> = {
  home: Home,
  templates: LayoutGrid,
  create: Plus,
  pricing: Tag,
  dashboard: LayoutDashboard,
  admin: ShieldCheck,
  login: UserRound,
};

export type PublicMobileDockKey =
  | 'Home'
  | 'Templates'
  | 'Create'
  | 'Pricing'
  | 'Dashboard'
  | 'My Account'
  | 'Admin'
  | 'Admin Panel'
  | 'Log In';

export const MobileTabBar: React.FC<{ active?: PublicMobileDockKey | '' }> = ({ active = '' }) => {
  const location = useLocation();
  const loggedIn = Boolean(useActiveUser());
  const admin = useIsAdmin();
  const role = resolveNavRole(loggedIn, admin);
  const tabs = getPublicMobileDockTabs(role);
  const dockHidden = useScrollDirectionHide();

  return (
    <>
      <ProgressiveBlur edge="viewport-bottom" className="md:hidden z-40" />
      <nav
        aria-label="Primary"
        aria-hidden={dockHidden || undefined}
        className={`fixed bottom-0 inset-x-0 z-50 md:hidden pointer-events-none px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          dockHidden ? 'translate-y-[calc(100%+28px)] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          className={`ios-glass-dock mx-auto max-w-[396px] rounded-full p-1.5 ${
            dockHidden ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
        <div className="grid grid-cols-5 items-center gap-1">
          {tabs.map((tab) => {
            const Icon = TAB_ICONS[tab.id] || Home;
            const isActive =
              isRouteInPublicDockTab(location.pathname, location.search, tab) ||
              (active !== '' && (tab.label === active || tab.matchKeys.includes(active)));
            const to = tab.to || '/';

            if (tab.isPrimaryAction) {
              if (role === 'guest') {
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      authDrawer.open({ redirectTo: '/dashboard/websites/new' });
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={tab.label}
                    className="relative flex flex-col items-center justify-center min-h-[46px] rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                  >
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_DOCK}
                      className={`d21-btn-primary inline-flex items-center justify-center w-11 h-11 rounded-full text-white ${
                        isActive ? 'ring-2 ring-[#007AFF]/45 ring-offset-2 ring-offset-white dark:ring-offset-[#141416]' : ''
                      }`}
                    >
                      <Icon className="w-[20px] h-[20px] text-white" strokeWidth={2.25} />
                    </motion.span>
                  </button>
                );
              }
              return (
                <Link
                  key={tab.id}
                  to={to}
                  onClick={() => triggerHaptic('medium')}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={tab.label}
                  className="relative flex flex-col items-center justify-center min-h-[46px] rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                >
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_DOCK}
                    className={`d21-btn-primary inline-flex items-center justify-center w-11 h-11 rounded-full text-white ${
                      isActive ? 'ring-2 ring-[#007AFF]/45 ring-offset-2 ring-offset-white dark:ring-offset-[#141416]' : ''
                    }`}
                  >
                    <Icon className="w-[20px] h-[20px] text-white" strokeWidth={2.25} />
                  </motion.span>
                </Link>
              );
            }

            if (tab.id === 'login') {
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    authDrawer.open();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center min-h-[46px] rounded-full px-1 py-1 text-[10.5px] tracking-[-0.01em] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                    isActive
                      ? 'text-[#111113] dark:text-white'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111113] dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-dock-active-pill"
                      transition={SPRING_DOCK}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black/[0.06] dark:bg-white/[0.12]"
                    />
                  )}
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_DOCK}
                    className="relative z-10 inline-flex flex-col items-center gap-0.5"
                  >
                    <Icon
                      className="w-[19px] h-[19px]"
                      strokeWidth={isActive ? 2.1 : 1.7}
                    />
                    <span className={`whitespace-nowrap leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                      {tab.label}
                    </span>
                  </motion.span>
                </button>
              );
            }

            return (
              <Link
                key={tab.id}
                to={to}
                onClick={() => triggerHaptic('selection')}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[46px] rounded-full px-1 py-1 text-[10.5px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                  isActive
                    ? 'text-[#111113] dark:text-white'
                    : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111113] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-active-pill"
                    transition={SPRING_DOCK}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-black/[0.06] dark:bg-white/[0.12]"
                  />
                )}
                <motion.span
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_DOCK}
                  className="relative z-10 inline-flex flex-col items-center gap-0.5"
                >
                  <Icon
                    className="w-[19px] h-[19px]"
                    strokeWidth={isActive ? 2.1 : 1.7}
                  />
                  <span className={`whitespace-nowrap leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {tab.label}
                  </span>
                </motion.span>
              </Link>
            );
          })}
        </div>
      </div>
      </nav>
    </>
  );
};
