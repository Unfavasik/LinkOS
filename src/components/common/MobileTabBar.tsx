import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Home, LayoutGrid, PlusCircle, Tag, LayoutDashboard, UserRound, ShieldCheck } from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';

const SPRING_TAB = { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.6 };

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
      className="ios-glass-tabbar fixed bottom-0 inset-x-0 z-50 md:hidden"
    >
      <div className="max-w-2xl mx-auto grid grid-cols-5">
        {tabs.map(({ label, match, icon: Icon, to, isPrimaryAction }) => {
          const isActive = label === active || match === active;
          return (
            <Link
              key={label}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[56px] gap-1 py-2 text-[11px] font-medium tracking-normal transition-colors ${
                isActive
                  ? 'text-[#007AFF]'
                  : isPrimaryAction
                    ? 'text-[#007AFF]'
                    : 'text-[#8E8E93] hover:text-[#1C1C1E]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-tab-active-bar"
                  transition={SPRING_TAB}
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2px] rounded-full bg-[#007AFF]"
                />
              )}
              <motion.span
                whileTap={{ scale: 0.88 }}
                transition={SPRING_TAB}
                className="inline-flex flex-col items-center gap-0.5"
              >
                <span
                  className={`inline-flex items-center justify-center w-9 h-7 rounded-full transition-colors ${
                    isPrimaryAction
                      ? 'bg-[#007AFF] text-white'
                      : isActive
                        ? 'bg-[#007AFF]/12'
                        : 'bg-transparent'
                  }`}
                >
                  <Icon
                    className={`w-[20px] h-[20px] ${isPrimaryAction ? 'text-white' : ''}`}
                    strokeWidth={isActive || isPrimaryAction ? 2.25 : 1.85}
                    fill={isActive && !isPrimaryAction ? 'currentColor' : 'none'}
                    fillOpacity={isActive && !isPrimaryAction ? 0.16 : 0}
                  />
                </span>
                <span className={`whitespace-nowrap ${isActive || isPrimaryAction ? 'font-semibold' : ''}`}>
                  {label}
                </span>
              </motion.span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
