import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bug,
  ChevronRight,
  Clock,
  Headset,
  LifeBuoy,
  Lightbulb,
  Mail,
  Megaphone,
  MessageCircle,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
import { resolveNavRole } from '../../lib/navigationFlow';
import { buildLoginRedirectUrl } from '../../lib/authSession';

const FORM_ITEMS: { label: string; desc: string; icon: React.ElementType; color: IosIconColor; to: string; active?: boolean; online?: boolean; memberOnly?: boolean }[] = [
  { label: 'Contact Form', desc: 'Send us a message', icon: Mail, color: 'blue', to: '/help/contact', active: true },
  { label: 'My Tickets', desc: 'Track your tickets', icon: LifeBuoy, color: 'indigo', to: '/help/tickets', memberOnly: true },
  { label: 'Live Chat', desc: 'Chat with our team', icon: MessageCircle, color: 'green', to: '/help/contact', online: true },
  { label: 'Email Us', desc: 'support@linkos.app', icon: Mail, color: 'teal', to: '/help/contact' },
  { label: 'Help Center', desc: 'Browse articles', icon: BookOpen, color: 'purple', to: '/help' },
  { label: 'Report a Bug', desc: 'Found an issue?', icon: Bug, color: 'red', to: '/help/feedback' },
  { label: 'Feature Request', desc: 'Share your idea', icon: Lightbulb, color: 'orange', to: '/help/feedback' },
];

const TRACK_ITEMS: { label: string; icon: React.ElementType; color: IosIconColor; to: string; active?: boolean; online?: boolean; memberOnly?: boolean }[] = [
  { label: 'Contact Support', icon: Headset, color: 'blue', to: '/help/contact' },
  { label: 'My Tickets', icon: LifeBuoy, color: 'indigo', to: '/help/tickets', active: true, memberOnly: true },
  { label: 'Knowledge Base', icon: BookOpen, color: 'teal', to: '/resources' },
  { label: 'Live Chat', icon: MessageCircle, color: 'green', to: '/help/contact', online: true },
  { label: 'Announcements', icon: Megaphone, color: 'orange', to: '/announcements' },
];

/**
 * Support-center sidebar for the contact page. "form" shows the Get Support
 * channel list with support hours; "track" shows the ticket-center nav used
 * on the Track My Ticket view. Hidden on mobile.
 */
export const SupportSidebar: React.FC<{ variant: 'form' | 'track' }> = ({ variant }) => {
  const activeUser = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(activeUser), isAdmin);

  const visibleTrackItems = TRACK_ITEMS.filter((item) => !item.memberOnly || role === 'member');
  const visibleFormItems = FORM_ITEMS.flatMap((item) => {
    if (!item.memberOnly) return [item];
    if (role === 'member') return [item];
    if (role === 'guest') {
      return [
        {
          ...item,
          label: 'Sign In for Tickets',
          desc: 'Sign in to view your tickets',
          to: buildLoginRedirectUrl('/help/tickets'),
        },
      ];
    }
    return [];
  });

  if (variant === 'track') {
    return (
      <aside className="hidden md:block">
        <p className="px-1 mb-2.5 text-[12px] font-medium text-[#6B7280]">Support Center</p>
        <nav aria-label="Support center" className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
          {visibleTrackItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              aria-current={item.active ? 'page' : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
                item.active
                  ? 'bg-[#007AFF]/[0.08] text-[#007AFF] font-semibold'
                  : 'bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]/70'
              }`}
            >
              <IosIcon icon={item.icon} color={item.color} size="row" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.online && (
                <span className="text-[11px] font-medium text-[#34C759]">Online</span>
              )}
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-4">
          <img
            src="/images/support-helper.png"
            alt="Linkos support agent giving a thumbs up"
            className="w-full h-36 object-cover object-top rounded-xl"
            draggable={false}
          />
          <p className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Need more help?</p>
          <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280]">Send a message to our support team.</p>
          <Link
            to="/help/contact"
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] px-3 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
          >
            Contact Support
            <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <aside className="hidden md:block">
      <p className="px-1 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Get Support</p>
      <p className="px-1 mt-0.5 mb-3 text-[13px] text-[#6B7280]">Choose the best way to reach us.</p>
      <nav aria-label="Get support" className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
        {visibleFormItems.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            aria-current={item.active ? 'page' : undefined}
            className={`flex items-center gap-3 px-3.5 py-3 transition-colors ${
              item.active
                ? 'bg-[#007AFF]/[0.07]'
                : 'bg-white hover:bg-[#F2F2F7]/70'
            }`}
          >
            <IosIcon icon={item.icon} color={item.color} size="row" />
            <span className="min-w-0 flex-1">
              <span className={`block text-[14px] font-semibold tracking-[-0.01em] ${item.active ? 'text-[#007AFF]' : 'text-[#1C1C1E]'}`}>
                {item.label}
              </span>
              <span className="block truncate text-[12px] text-[#6B7280]">{item.desc}</span>
            </span>
            {item.online ? (
              <span className="text-[11px] font-semibold text-[#34C759] shrink-0">Online</span>
            ) : (
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
            )}
          </Link>
        ))}
      </nav>

      <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-4">
        <div className="flex items-center gap-3">
          <IosIcon icon={Clock} color="blue" size="row" />
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Support Hours</p>
        </div>
        <p className="mt-2.5 text-[13px] leading-[1.45] text-[#3C3C43]">
          Mon – Sat: 9:00 AM – 10:00 PM (IST)
          <br />
          Sunday: 10:00 AM – 6:00 PM (IST)
        </p>
      </div>
    </aside>
  );
};
