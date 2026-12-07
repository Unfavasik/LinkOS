import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  X,
  Home,
  LayoutGrid,
  Tag,
  Sparkles,
  BookOpen,
  ChevronRight,
  PlusCircle,
  Search,
  BarChart3,
  Link2,
  Info,
  HelpCircle,
  LogIn,
  UserPlus,
  ShieldCheck,
  Crown,
  ArrowRight,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  Linkedin,
  Heart,
  Headset,
  MessageSquareHeart,
  LifeBuoy,
  Scale,
} from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { IosIcon, type IosIconColor } from './IosIcon';
import { StorageService } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  icon: React.ElementType;
  color: IosIconColor;
  to?: string;
  active?: boolean;
  chevron?: boolean;
}

const MAIN_ITEMS: MenuItem[] = [
  { label: 'Home', icon: Home, color: 'blue', to: '/', active: true },
  { label: 'Templates', icon: LayoutGrid, color: 'purple', to: '/templates' },
  { label: 'Pricing', icon: Tag, color: 'green', to: '/pricing' },
  { label: 'Features', icon: Sparkles, color: 'indigo', to: '/features' },
  { label: 'Resources', icon: BookOpen, color: 'teal', to: '/resources' },
];

const BUSINESS_ITEMS: MenuItem[] = [
  { label: 'Create Your Page', icon: PlusCircle, color: 'blue', to: '/signup' },
  { label: 'Explore Businesses', icon: Search, color: 'teal', to: '/templates' },
  { label: 'Business Dashboard', icon: BarChart3, color: 'orange', to: '/dashboard' },
  { label: 'My LinkOS Page', icon: Link2, color: 'blue', to: '/dashboard' },
];

const COMPANY_ITEMS: MenuItem[] = [
  { label: 'About LinkOS', icon: Info, color: 'gray', to: '/about' },
  { label: 'Help Center', icon: HelpCircle, color: 'teal', to: '/help' },
  { label: 'Contact Support', icon: Headset, color: 'green', to: '/help/contact' },
  { label: 'My Support Tickets', icon: LifeBuoy, color: 'indigo', to: '/help/tickets' },
  { label: 'Feedback', icon: MessageSquareHeart, color: 'orange', to: '/help/feedback' },
  { label: 'Terms & Policies', icon: Scale, color: 'gray', to: '/legal' },
];

const ACCOUNT_ITEMS_LOGGED_OUT: MenuItem[] = [
  { label: 'Log In', icon: LogIn, color: 'blue', to: '/login' },
  { label: 'Sign Up', icon: UserPlus, color: 'green', to: '/signup' },
];

const ACCOUNT_ITEMS_ADMIN: MenuItem[] = [
  { label: 'Admin Panel', icon: ShieldCheck, color: 'orange', to: '/admin', chevron: true },
];

const SOCIALS = [
  { label: 'Facebook', icon: Facebook, color: 'text-[#1877F2]' },
  { label: 'X', icon: Twitter, color: 'text-[#1C1C1E]' },
  { label: 'Instagram', icon: Instagram, color: 'text-[#E1306C]' },
  { label: 'YouTube', icon: Youtube, color: 'text-[#FF0000]' },
  { label: 'LinkedIn', icon: Linkedin, color: 'text-[#0A66C2]' },
];

const ItemRow: React.FC<{ item: MenuItem; onClose: () => void }> = ({ item, onClose }) => {
  const location = useLocation();
  const active = item.to
    ? item.to === '/'
      ? location.pathname === '/'
      : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
    : Boolean(item.active);
  const content = (
    <>
      <IosIcon icon={item.icon} color={item.color} size="row" />
      <span className={`text-[15px] tracking-normal flex-1 truncate ${active ? 'text-[#007AFF] font-semibold' : 'text-[#1C1C1E] font-medium'}`}>
        {item.label}
      </span>
      <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
    </>
  );
  const cls = `flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors ${
    active ? 'bg-[#007AFF]/8' : 'hover:bg-[#F2F2F7]/80'
  }`;
  return item.to ? (
    <Link to={item.to} onClick={onClose} className={cls} aria-label={item.label}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClose} className={`${cls} text-left`} aria-label={item.label}>
      {content}
    </button>
  );
};

const SectionGroup: React.FC<{ label: string; items: MenuItem[]; onClose: () => void }> = ({
  label,
  items,
  onClose,
}) => (
  <div>
    <p className="px-2 mb-1.5 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{label}</p>
    <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden divide-y divide-[#E5E5EA]">
      {items.map((item) => (
        <ItemRow key={item.label} item={item} onClose={onClose} />
      ))}
    </div>
  </div>
);

export const MenuDrawer: React.FC<MenuDrawerProps> = ({ open, onClose }) => {
  const admin = useIsAdmin();
  const loggedIn = Boolean(StorageService.getActiveUser());

  return (
    <div
      className={`fixed inset-0 z-[100] ${open ? 'pointer-events-auto visible' : 'pointer-events-none invisible'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/35 backdrop-blur-xs transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Panel */}
      <div
        className={`absolute right-0 top-0 h-full w-full max-w-sm bg-[#F2F2F7] border-l border-[#E5E5EA] transition-transform duration-300 ease-out overflow-y-auto ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-full px-4 pt-5 pb-6">
          {/* Header */}
          <div className="flex items-center justify-between px-1 mb-5">
            <Link to="/" onClick={onClose} aria-label="LinkOS home">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="w-9 h-9 rounded-full bg-white border border-[#E5E5EA] hover:bg-[#E5E5EA]/50 flex items-center justify-center text-[#1C1C1E] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5">
            <nav aria-label="Main">
              <SectionGroup label="Main" items={MAIN_ITEMS} onClose={onClose} />
            </nav>

            <nav aria-label="For Business">
              <SectionGroup label="For Business" items={BUSINESS_ITEMS} onClose={onClose} />
            </nav>

            <nav aria-label="Company">
              <SectionGroup label="Company" items={COMPANY_ITEMS} onClose={onClose} />
            </nav>

            {(admin || !loggedIn) && (
              <nav aria-label="Account">
                <SectionGroup
                  label="Account"
                  items={admin ? ACCOUNT_ITEMS_ADMIN : ACCOUNT_ITEMS_LOGGED_OUT}
                  onClose={onClose}
                />
              </nav>
            )}

            {/* Go Pro card */}
            <Link
              to="/pricing"
              onClick={onClose}
              className="flex items-center gap-3.5 w-full rounded-2xl bg-white border border-[#E5E5EA] px-4 py-3.5 text-left hover:bg-[#F9F9FB] transition-colors"
            >
              <IosIcon icon={Crown} color="orange" size="feature" />
              <span className="flex-1 min-w-0">
                <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Go Pro</span>
                <span className="block text-[13px] leading-snug text-[#6B7280]">
                  Unlock advanced features and grow faster.
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
            </Link>

            {/* CTA */}
            <Link
              to={loggedIn ? '/dashboard' : '/signup'}
              onClick={onClose}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold tracking-normal transition-colors"
            >
              {loggedIn ? 'Go to Dashboard' : 'Create Your Free Page'}
              <ArrowRight className="w-4 h-4 text-white" />
            </Link>
          </div>

          {/* Socials */}
          <div className="mt-6 flex items-center justify-center gap-6">
            {SOCIALS.map(({ label, icon: Icon, color }) => (
              <a
                key={label}
                href="#"
                aria-label={label}
                onClick={(e) => e.preventDefault()}
                className={`transition-opacity hover:opacity-75 ${color}`}
              >
                <Icon className="w-5 h-5" />
              </a>
            ))}
          </div>

          {/* Footer */}
          <p className="mt-auto pt-6 text-center text-[13px] text-[#6B7280] flex items-center justify-center gap-1.5">
            Local Businesses. Stronger Together.
            <Heart className="w-3.5 h-3.5 text-[#FF3B30]" />
          </p>
        </div>
      </div>
    </div>
  );
};
