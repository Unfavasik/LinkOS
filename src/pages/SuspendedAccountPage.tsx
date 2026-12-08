import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LogOut,
  User,
  FileText,
  Calendar,
  Info,
  Mail,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { IosIcon } from '../components/common/IosIcon';
import { StorageService } from '../lib/storage';
import type { Profile } from '../types';
import { ScrollReveal } from '../components/landing/ScrollMotion';

const formatDate = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    + ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

export const SuspendedAccountPage: React.FC<{ profile?: Profile | null }> = ({ profile }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    StorageService.logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] overflow-x-clip">
      <div className="mx-auto w-full max-w-md px-5 pb-12">
        {/* Top bar */}
        <header className="flex items-center justify-between py-5">
          <LinkOsLogo tone="dark" />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E5EA] bg-white px-4 py-2 text-[13px] font-semibold text-[#1C1C1E] hover:bg-[#F9F9FB] transition-colors"
          >
            <LogOut className="w-4 h-4 text-[#FF3B30]" />
            Log out
          </button>
        </header>

        {/* Illustration & Heading */}
        <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
          <img
            src="/images/suspended-account.png"
            alt="Illustration of a locked account"
            className="mx-auto mt-2 w-full max-w-sm rounded-3xl border border-[#E5E5EA]"
          />

          <h1 className="mt-5 text-center text-[28px] font-bold tracking-[-0.02em] text-[#111827] text-balance">
            Your Account is <span className="text-[#FF3B30]">Suspended</span>
          </h1>
          <p className="mt-2.5 text-center text-[14px] leading-[1.45] text-[#3C3C43] text-pretty">
            Your Linkos account has been suspended by the admin for a violation of our terms or community guidelines.
          </p>
        </ScrollReveal>

        {/* Status card */}
        <ScrollReveal direction="left" distance={28} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
          <div className="mt-6 rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
            <div className="flex items-center gap-3 p-4">
              <IosIcon icon={User} color="red" size="row" />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-[#1C1C1E]">Account Status</p>
                <p className="text-[13px] text-[#FF3B30]">Suspended</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF3B30]/12 px-3 py-1 text-[12px] font-semibold text-[#FF3B30]">
                Suspended
              </span>
            </div>
            <div className="flex items-center gap-3 p-4">
              <IosIcon icon={FileText} color="gray" size="row" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#1C1C1E]">Reason</p>
                <p className="text-[13px] text-[#6B7280]">Violation of terms or policy</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4">
              <IosIcon icon={Calendar} color="orange" size="row" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#1C1C1E]">Suspended On</p>
                <p className="text-[13px] text-[#6B7280] tabular-nums">{formatDate(profile?.updated_at)}</p>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* What happens now */}
        <ScrollReveal direction="right" distance={28} delay={0.08} amount={0.1} margin="0px 0px 0px 0px">
          <div className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-4">
            <div className="flex items-center gap-3">
              <IosIcon icon={Info} color="blue" size="compact" />
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">What happens now?</h2>
            </div>
            <ul className="mt-3 space-y-2 pl-1 text-[14px] leading-[1.45] text-[#3C3C43]">
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8E8E93]" />
                You won&apos;t be able to access your websites, templates or data.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8E8E93]" />
                Your websites are currently unpublished.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8E8E93]" />
                If you think this is a mistake, you can appeal for a review.
              </li>
            </ul>
          </div>
        </ScrollReveal>

        {/* Actions */}
        <ScrollReveal direction="down" distance={26} delay={0.1} amount={0.05} margin="0px 0px 0px 0px">
          <Link
            to="/help/contact"
            className="mt-6 flex items-center justify-between rounded-xl bg-[#007AFF] px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
          >
            <span className="inline-flex items-center gap-3">
              <Mail className="h-5 w-5 text-white" />
              Appeal This Decision
            </span>
            <ArrowRight className="h-5 w-5 text-white" />
          </Link>
          <Link
            to="/legal"
            className="mt-3 flex items-center justify-between rounded-xl border border-[#E5E5EA] bg-white px-5 py-3.5 text-[15px] font-medium text-[#1C1C1E] hover:bg-[#F9F9FB] transition-colors"
          >
            <span className="inline-flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-[#007AFF]" />
              Read Our Terms of Service
            </span>
            <ArrowRight className="h-5 w-5 text-[#C7C7CC]" />
          </Link>

          {/* Help footer */}
          <div className="mt-8 text-center">
            <p className="text-[15px] font-semibold text-[#1C1C1E]">Need Help?</p>
            <p className="mt-1 text-[13px] text-[#6B7280]">If you have any questions, contact our support team.</p>
            <Link to="/help/contact" className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors">
              Contact Support
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
};
