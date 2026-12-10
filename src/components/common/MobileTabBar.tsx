import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Home, LayoutGrid, PlusCircle, Tag, LayoutDashboard, UserRound, ShieldCheck } from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';

const SPRING_DOCK = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.7 };

export const MobileTabBar: React.FC<{ active: string }> = ({ active }) => {
  const loggedIn = !!StorageService.getActiveUser();
  const admin = useIsAdmin();

  const tabs = [
    { label: 'Home', match: 'Home', icon: Home, to: '/', isPrimaryAction: false },
    { label: 'Templates', match: 'Templates', icon: LayoutGrid, to: '/templates', isPrimaryAction: false },
    {
      label: 'Create',
      match: 'Create',
      icon: PlusCircle,
      to: loggedIn ? '/dashboard/websites/new' : '/signup',
      isPrimaryAction: true,
    },
    { label: 'Pricing', match: 'Pricing', icon: Tag, to: '/pricing', isPrimaryAction: false },
    admin
      ? { label: 'Admin', match: 'Admin Panel', icon: ShieldCheck, to: '/admin', isPrimaryAction: false }
      : loggedIn
        ? { label: 'Dashboard', match: 'My Account', icon: LayoutDashboard, to: '/dashboard', isPrimaryAction: false }
        : { label: 'Log In', match: 'Log In', icon: UserRound, to: '/login', isPrimaryAction: false },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 inset-x-0 z-50 md:hidden pointer-events-none px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="ios-glass-dock pointer-events-auto mx-auto max-w-[420px] rounded-[28px] p-1.5">
        <div className="grid grid-cols-5 items-center gap-0.5">
          {tabs.map(({ label, match, icon: Icon, to, isPrimaryAction }) => {
            const isActive = label === active || match === active;

            if (isPrimaryAction) {
              return (
                <Link
                  key={label}
                  to={to}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={label}
                  className="relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                >
                  <motion.span
                    whileTap={{ scale: 0.88 }}
                    whileHover={{ scale: 1.04 }}
                    transition={SPRING_DOCK}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-[18px] bg-gradient-to-b from-[#1A8CFF] to-[#007AFF] text-white shadow-[0_8px_18px_-5px_rgba(0,122,255,0.58),inset_0_1px_0_rgba(255,255,255,0.35)]"
                  >
                    <Icon className="w-[22px] h-[22px] text-white" strokeWidth={2.2} />
                  </motion.span>
                </Link>
              );
            }

            return (
              <Link
                key={label}
                to={to}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] px-1 py-1.5 text-[10px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                  isActive ? 'text-[#007AFF]' : 'text-[#6E6E73] hover:text-[#1C1C1E]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-active-pill"
                    transition={SPRING_DOCK}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[22px] bg-[#007AFF]/[0.12] border border-[#007AFF]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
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
                    {label}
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
