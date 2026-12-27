import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Flame,
  Headset,
  Inbox,
  LifeBuoy,
  Megaphone,
  PenSquare,
  Star,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
import { resolveNavRole } from '../../lib/navigationFlow';

type FeedbackSidebarItem = {
  label: string;
  to: string;
  icon: React.ElementType;
  color: IosIconColor;
  active?: boolean;
  memberOnly?: boolean;
};

const FORM_ITEMS: FeedbackSidebarItem[] = [
  { label: 'Give Feedback', to: '/help/feedback', icon: PenSquare, color: 'blue', active: true },
  { label: 'Recent Feedback', to: '/help/feedback/recent', icon: Flame, color: 'orange' },
  { label: 'My Feedback', to: '/help/my-feedback', icon: Inbox, color: 'teal', memberOnly: true },
  { label: 'My Tickets', to: '/help/tickets', icon: LifeBuoy, color: 'indigo', memberOnly: true },
  { label: "What's New", to: '/announcements', icon: Megaphone, color: 'purple' },
  { label: 'Help & Docs', to: '/help', icon: BookOpen, color: 'green' },
];

const SUCCESS_ITEMS: FeedbackSidebarItem[] = [
  { label: 'Give Feedback', to: '/help/feedback', icon: PenSquare, color: 'blue', active: true },
  { label: 'Recent Feedback', to: '/help/feedback/recent', icon: Flame, color: 'orange' },
  { label: 'My Feedback', to: '/help/my-feedback', icon: Inbox, color: 'teal', memberOnly: true },
  { label: 'My Tickets', to: '/help/tickets', icon: LifeBuoy, color: 'indigo', memberOnly: true },
  { label: "What's New", to: '/announcements', icon: Megaphone, color: 'purple' },
  { label: 'Help & Docs', to: '/help', icon: BookOpen, color: 'green' },
  { label: 'Contact Support', to: '/help/contact', icon: Headset, color: 'blue' },
];

const HISTORY_ITEMS: FeedbackSidebarItem[] = [
  { label: 'My Feedback', to: '/help/my-feedback', icon: Inbox, color: 'blue', active: true, memberOnly: true },
  { label: 'Recent Feedback', to: '/help/feedback/recent', icon: Flame, color: 'orange' },
  { label: 'Give Feedback', to: '/help/feedback', icon: PenSquare, color: 'teal' },
  { label: 'My Tickets', to: '/help/tickets', icon: LifeBuoy, color: 'indigo', memberOnly: true },
  { label: 'Help Center', to: '/help', icon: BookOpen, color: 'green' },
  { label: 'Announcements', to: '/announcements', icon: Megaphone, color: 'purple' },
];

const RECENT_ITEMS: FeedbackSidebarItem[] = [
  { label: 'Recent Feedback', to: '/help/feedback/recent', icon: Flame, color: 'orange', active: true },
  { label: 'Give Feedback', to: '/help/feedback', icon: PenSquare, color: 'blue' },
  { label: 'My Feedback', to: '/help/my-feedback', icon: Inbox, color: 'teal', memberOnly: true },
  { label: 'My Tickets', to: '/help/tickets', icon: LifeBuoy, color: 'indigo', memberOnly: true },
  { label: 'Help Center', to: '/help', icon: BookOpen, color: 'green' },
  { label: 'Announcements', to: '/announcements', icon: Megaphone, color: 'purple' },
];

/**
 * Support-center sidebar shown next to the feedback form, thank-you view,
 * My Feedback history page, and Recent Feedback community board.
 */
export const FeedbackSidebar: React.FC<{ variant: 'form' | 'success' | 'history' | 'recent' }> = ({ variant }) => {
  const activeUser = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(activeUser), isAdmin);

  const rawItems =
    variant === 'recent'
      ? RECENT_ITEMS
      : variant === 'history'
        ? HISTORY_ITEMS
        : variant === 'success'
          ? SUCCESS_ITEMS
          : FORM_ITEMS;

  const items = rawItems.filter((item) => !item.memberOnly || role === 'member');

  return (
    <aside className="hidden md:block">
      <p className="px-1 mb-2.5 text-[12px] font-medium text-[#6B7280]">Support Center</p>
      <nav aria-label="Support center" className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
        {items.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            aria-current={item.active ? 'page' : undefined}
            className={`flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
              item.active
                ? 'bg-[#007AFF]/[0.08] text-[#007AFF] font-semibold'
                : 'bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]/70'
            }`}
          >
            <IosIcon icon={item.icon} color={item.color} size="row" />
            <span className="flex-1 truncate">{item.label}</span>
            <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
          </Link>
        ))}
      </nav>

      {variant === 'form' ? (
        <div className="mt-5 rounded-2xl bg-[#007AFF] p-5 text-white">
          <IosIcon icon={Star} color="orange" size="feature" />
          <p className="mt-3 text-[15px] font-semibold tracking-[-0.01em] leading-snug">
            Help us improve Linkos
          </p>
          <p className="mt-1.5 text-[14px] leading-[1.45] text-white/85">
            Even a small suggestion can make a big difference.
          </p>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5">
          <IosIcon icon={Headset} color="blue" size="feature" />
          <p className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Need urgent help?</p>
          <p className="mt-1.5 text-[14px] leading-[1.45] text-[#6B7280]">
            Our support team is here to help you.
          </p>
          <Link
            to="/help/contact"
            className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5EA] px-3.5 py-2 text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
          >
            Contact Support
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </aside>
  );
};
