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

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 inset-x-0 z-50 md:hidden pointer-events-none px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="ios-glass-dock pointer-events-auto mx-auto max-w-[420px] rounded-[24px] p-1.5">
        <div className="grid grid-cols-5 items-center gap-1">
          {tabs.map((tab) => {
            const Icon = TAB_ICONS[tab.id] || Home;
            const isActive =
              isRouteInPublicDockTab(location.pathname, location.search, tab) ||
              (active !== '' && (tab.label === active || tab.matchKeys.includes(active)));
            const to = tab.to || '/';

            if (tab.isPrimaryAction) {
              return (
                <Link
                  key={tab.id}
                  to={to}
                  onClick={() => triggerHaptic('medium')}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={tab.label}
                  className="relative flex flex-col items-center justify-center min-h-[48px] rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                >
                  <motion.span
                    whileTap={{ scale: 0.9 }}
                    whileHover={{ scale: 1.04 }}
                    transition={SPRING_DOCK}
                    className={`inline-flex items-center justify-center w-11 h-10 rounded-[14px] bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-[0_6px_16px_-4px_rgba(0,122,255,0.48),inset_0_1px_0_rgba(255,255,255,0.28)] ${
                      isActive ? 'ring-2 ring-[#007AFF]/45 ring-offset-2 ring-offset-white dark:ring-offset-[#141416]' : ''
                    }`}
                  >
                    <Icon className="w-[20px] h-[20px] text-white" strokeWidth={2.5} />
                  </motion.span>
                </Link>
              );
            }

            return (
              <Link
                key={tab.id}
                to={to}
                onClick={() => triggerHaptic('selection')}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-[18px] px-1 py-1 text-[10.5px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                  isActive
                    ? 'text-[#007AFF] dark:text-[#0A84FF]'
                    : 'text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-active-pill"
                    transition={SPRING_DOCK}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[18px] bg-[#007AFF]/[0.09] dark:bg-[#0A84FF]/[0.18]"
                  />
                )}
                <motion.span
                  animate={{ y: isActive ? -0.5 : 0, scale: isActive ? 1.03 : 1 }}
                  whileTap={{ scale: 0.9 }}
                  transition={SPRING_DOCK}
                  className="relative z-10 inline-flex flex-col items-center gap-0.5"
                >
                  <Icon
                    className="w-[20px] h-[20px]"
                    strokeWidth={isActive ? 2.2 : 1.8}
                    fill={isActive ? 'currentColor' : 'none'}
                    fillOpacity={isActive ? 0.14 : 0}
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
  );
};
