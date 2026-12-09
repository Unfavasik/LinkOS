import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Home, LayoutGrid, PlusCircle, BookOpen, UserRound, ShieldCheck } from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';

const SPRING_TAB = { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.6 };

const TABS = [
  { label: 'Home', icon: Home, to: '/' },
  { label: 'Templates', icon: LayoutGrid, to: '/templates' },
  { label: 'Create', icon: PlusCircle, to: '/dashboard/websites/new' },
  { label: 'Resources', icon: BookOpen, to: '/resources' },
];

export const MobileTabBar: React.FC<{ active: string }> = ({ active }) => {
  // Logged-in users get a My Account tab; verified admins get Admin Panel
  const loggedIn = !!StorageService.getActiveUser();
  const admin = useIsAdmin();
  const lastTab = admin
    ? { label: 'Admin Panel', icon: ShieldCheck, to: '/admin' }
    : loggedIn
      ? { label: 'My Account', icon: UserRound, to: '/dashboard' }
      : { label: 'Log In', icon: UserRound, to: '/login' };
  const tabs = [...TABS, lastTab];

  return (
    <nav
      aria-label="Primary"
      className="ios-glass-tabbar fixed bottom-0 inset-x-0 z-50 md:hidden"
    >
      <div className="max-w-2xl mx-auto grid grid-cols-5">
        {tabs.map(({ label, icon: Icon, to }) => {
          const isActive = label === active;
          return (
            <Link
              key={label}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium tracking-normal transition-colors ${
                isActive ? 'text-[#007AFF]' : 'text-[#8E8E93] hover:text-[#1C1C1E]'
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
                    isActive ? 'bg-[#007AFF]/12' : 'bg-transparent'
                  }`}
                >
                  <Icon
                    className="w-[20px] h-[20px]"
                    strokeWidth={isActive ? 2.25 : 1.85}
                    fill={isActive ? 'currentColor' : 'none'}
                    fillOpacity={isActive ? 0.18 : 0}
                  />
                </span>
                <span className={isActive ? 'font-semibold' : ''}>{label}</span>
              </motion.span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
