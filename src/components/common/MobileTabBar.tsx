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
      <div className="ios-glass-dock pointer-events-auto mx-auto max-w-[420px] rounded-[28px] p-1.5">
        <div className="grid grid-cols-5 items-center gap-0.5">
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
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={tab.label}
                  className="relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                >
                  <motion.span
                    whileTap={{ scale: 0.88 }}
                    whileHover={{ scale: 1.05 }}
                    transition={SPRING_DOCK}
                    className="ios-dock-create-btn inline-flex items-center justify-center w-12 h-11 rounded-[18px] text-white"
                  >
                    <Icon className="w-[22px] h-[22px] text-white" strokeWidth={2.6} />
                  </motion.span>
                </Link>
              );
            }

            return (
              <Link
                key={tab.id}
                to={to}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] px-1 py-1.5 text-[10px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                  isActive
                    ? 'text-[#007AFF] dark:text-[#5AC8FA]'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1C1C1E] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-active-pill"
                    transition={SPRING_DOCK}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[22px] bg-[#007AFF]/[0.12] dark:bg-[#0A84FF]/[0.24] border border-[#007AFF]/15 dark:border-[#5AC8FA]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-none"
                  />
                )}
                <motion.span
                  animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.04 : 1 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_DOCK}
                  className="relative z-10 inline-flex flex-col items-center gap-0.5"
                >
                  <Icon
                    className="w-[21px] h-[21px]"
                    strokeWidth={isActive ? 2.2 : 1.8}
                    fill={isActive ? 'currentColor' : 'none'}
                    fillOpacity={isActive ? 0.16 : 0}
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
