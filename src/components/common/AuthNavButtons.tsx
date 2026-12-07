import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, UserRound } from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';

/**
 * Header auth buttons. Logged-out visitors see Log In / Sign Up; a logged-in
 * user sees "My Account"; a verified admin sees "Admin Panel" instead.
 */
export const AuthNavButtons: React.FC = () => {
  const user = StorageService.getActiveUser();
  const isAdmin = useIsAdmin();

  if (user && isAdmin) {
    return (
      <Link
        to="/admin"
        className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#FF9500] hover:bg-[#e68600] px-4 py-2 text-[14px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0"
        aria-label="Admin Panel"
      >
        <ShieldCheck className="w-4 h-4 text-white" aria-hidden="true" />
        Admin Panel
      </Link>
    );
  }

  if (user) {
    return (
      <Link
        to="/dashboard"
        className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0"
        aria-label="My Account"
      >
        <UserRound className="w-4 h-4 text-white" aria-hidden="true" />
        My Account
      </Link>
    );
  }

  return (
    <>
      <Link
        to="/login"
        className="hidden sm:inline-flex items-center rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] px-4 py-2 text-[14px] font-medium tracking-normal text-[#1C1C1E] transition-colors whitespace-nowrap shrink-0"
      >
        Log In
      </Link>
      <Link
        to="/signup"
        className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0"
      >
        Create Free Page <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
      </Link>
    </>
  );
};
