import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Home,
  LayoutGrid,
  Tag,
  Sparkles,
  BookOpen,
  ChevronRight,
  PlusCircle,
  Globe,
  Package,
  Layers,
  BarChart3,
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
import { normalizePlanTier, type PlanTier } from '../../lib/planLimits';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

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

const WORKSPACE_ITEMS_LOGGED_IN: MenuItem[] = [
  { label: 'Dashboard Overview', icon: BarChart3, color: 'blue', to: '/dashboard' },
  { label: 'My Websites', icon: Globe, color: 'teal', to: '/dashboard/websites' },
  { label: 'Create New Website', icon: PlusCircle, color: 'green', to: '/dashboard/websites/new' },
  { label: 'Products & Catalog', icon: Package, color: 'orange', to: '/dashboard/products' },
];

const GET_STARTED_ITEMS_LOGGED_OUT: MenuItem[] = [
  { label: 'Create Free Page', icon: PlusCircle, color: 'blue', to: '/signup' },
  { label: 'Interactive Studio', icon: Layers, color: 'purple', to: '/studio' },
];

const COMPANY_ITEMS: MenuItem[] = [
  { label: 'About Linkos', icon: Info, color: 'gray', to: '/about' },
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
  { label: 'Facebook', href: 'https://facebook.com', icon: Facebook, color: 'text-[#1877F2]' },
  { label: 'X', href: 'https://x.com', icon: Twitter, color: 'text-[#1C1C1E]' },
  { label: 'Instagram', href: 'https://instagram.com', icon: Instagram, color: 'text-[#E1306C]' },
  { label: 'YouTube', href: 'https://youtube.com', icon: Youtube, color: 'text-[#FF0000]' },
  { label: 'LinkedIn', href: 'https://linkedin.com', icon: Linkedin, color: 'text-[#0A66C2]' },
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
      <span
        className={`text-[15px] tracking-normal flex-1 truncate ${
          active ? 'text-[#007AFF] font-semibold' : 'text-[#1C1C1E] font-medium'
        }`}
      >
        {item.label}
      </span>
      <ChevronRight
        className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all shrink-0"
        aria-hidden="true"
      />
    </>
  );

  const cls = `group flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors active:scale-[0.99] ${
    active ? 'bg-[#007AFF]/10' : 'hover:bg-white/75'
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

const SectionGroup: React.FC<{
  label: string;
  items: MenuItem[];
  onClose: () => void;
  delay: number;
}> = ({ label, items, onClose, delay }) => (
  <motion.div
    initial={{ opacity: 0, x: 18 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.28, delay, ease: SMOOTH_EASE }}
  >
    <p className="px-2 mb-1.5 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
      {label}
    </p>
    <div className="rounded-2xl bg-white/72 border border-white/88 overflow-hidden divide-y divide-black/[0.06]">
      {items.map((item) => (
        <ItemRow key={item.label} item={item} onClose={onClose} />
      ))}
    </div>
  </motion.div>
);

export const MenuDrawer: React.FC<MenuDrawerProps> = ({ open, onClose }) => {
  const admin = useIsAdmin();
  const activeUser = StorageService.getActiveUser();
  const loggedIn = Boolean(activeUser);
  const [activePlan, setActivePlan] = useState<PlanTier>(() =>
    normalizePlanTier(activeUser?.plan),
  );

  useEffect(() => {
    if (!open || !loggedIn) return;
    let alive = true;
    setActivePlan(normalizePlanTier(StorageService.getActiveUser()?.plan));
    StorageService.getCurrentUserProfile()
      .then((profile) => {
        if (alive && profile?.plan) {
          setActivePlan(normalizePlanTier(profile.plan));
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, loggedIn]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Animated Frosted Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1B36]/32 backdrop-blur-sm"
          />

          {/* Spring Slide-In Frosted Glass Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8 }}
            className="ios-glass-panel absolute right-0 top-0 h-full w-full max-w-sm border-l overflow-y-auto"
          >
            <div className="flex flex-col min-h-full px-4 pt-5 pb-6">
              {/* Header */}
              <div className="flex items-center justify-between px-1 mb-5">
                <Link to="/" onClick={onClose} aria-label="Linkos home">
                  <LinkOsLogo size="md" tone="dark" />
                </Link>
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  onClick={onClose}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-white/78 border border-white/90 hover:bg-white flex items-center justify-center text-[#1C1C1E] transition-colors"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>

              {/* Workspace Context Switcher (Unified across Public Site & Dashboard) */}
              {loggedIn && (
                <div className="mb-4 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/[0.05] border border-white/80">
                  <Link
                    to="/"
                    onClick={onClose}
                    className="flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white text-[13px] font-semibold text-[#007AFF] shadow-xs transition-colors"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>Public Site</span>
                  </Link>
                  <Link
                    to={admin ? '/admin' : '/dashboard'}
                    onClick={onClose}
                    className="flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60 transition-colors"
                  >
                    {admin ? <ShieldCheck className="w-3.5 h-3.5" /> : <BarChart3 className="w-3.5 h-3.5" />}
                    <span>{admin ? 'Admin Panel' : 'Dashboard'}</span>
                  </Link>
                </div>
              )}

              <div className="space-y-5">
                <nav aria-label="Main">
                  <SectionGroup label="Explore Linkos" items={MAIN_ITEMS} onClose={onClose} delay={0.05} />
                </nav>

                <nav aria-label={loggedIn ? 'Your Workspace' : 'Get Started'}>
                  <SectionGroup
                    label={loggedIn ? 'Your Workspace' : 'Get Started'}
                    items={loggedIn ? WORKSPACE_ITEMS_LOGGED_IN : GET_STARTED_ITEMS_LOGGED_OUT}
                    onClose={onClose}
                    delay={0.1}
                  />
                </nav>

                <nav aria-label="Company">
                  <SectionGroup label="Company" items={COMPANY_ITEMS} onClose={onClose} delay={0.15} />
                </nav>

                {(admin || !loggedIn) && (
                  <nav aria-label="Account">
                    <SectionGroup
                      label="Account"
                      items={admin ? ACCOUNT_ITEMS_ADMIN : ACCOUNT_ITEMS_LOGGED_OUT}
                      onClose={onClose}
                      delay={0.2}
                    />
                  </nav>
                )}

                {/* Plan status / upgrade card — hides "Go Pro" pitch when user already has Pro */}
                <motion.div
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, delay: 0.24, ease: SMOOTH_EASE }}
                >
                  <Link
                    to="/pricing"
                    onClick={onClose}
                    className="group flex items-center gap-3.5 w-full rounded-2xl bg-white/74 border border-white/88 px-4 py-3.5 text-left hover:bg-white/90 transition-colors"
                  >
                    <IosIcon
                      icon={Crown}
                      color={loggedIn && activePlan === 'pro' ? 'green' : 'orange'}
                      size="feature"
                    />
                    <span className="flex-1 min-w-0">
                      {loggedIn && activePlan === 'pro' ? (
                        <>
                          <span className="flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            <span>Pro Plan</span>
                            <span className="text-[12px] font-semibold text-[#15803D]">· Active</span>
                          </span>
                          <span className="block text-[13px] leading-snug text-[#6B7280]">
                            All Pro features are unlocked. Tap to manage plan.
                          </span>
                        </>
                      ) : loggedIn && activePlan === 'starter' ? (
                        <>
                          <span className="flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            <span>Starter Plan</span>
                            <span className="text-[12px] font-semibold text-[#007AFF]">· Active</span>
                          </span>
                          <span className="block text-[13px] leading-snug text-[#6B7280]">
                            Manage plan or upgrade to Pro anytime.
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                            Go Pro
                          </span>
                          <span className="block text-[13px] leading-snug text-[#6B7280]">
                            Unlock custom domains and unlimited catalogs.
                          </span>
                        </>
                      )}
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>

                {/* Primary Shimmer CTA */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: 0.28, ease: SMOOTH_EASE }}
                >
                  <Link
                    to={loggedIn ? '/dashboard' : '/signup'}
                    onClick={onClose}
                    className="inspira-shimmer-btn flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold tracking-normal transition-colors"
                  >
                    {loggedIn ? 'Go to Dashboard' : 'Create Your Free Page'}
                    <ArrowRight className="w-4 h-4 text-white" />
                  </Link>
                </motion.div>
              </div>

              {/* Socials */}
              <div className="mt-6 flex items-center justify-center gap-6">
                {SOCIALS.map(({ label, href, icon: Icon, color }) => (
                  <motion.a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                    className={`transition-opacity hover:opacity-80 ${color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </motion.a>
                ))}
              </div>

              {/* Footer */}
              <p className="mt-auto pt-6 text-center text-[13px] text-[#6B7280] flex items-center justify-center gap-1.5">
                Local Businesses. Stronger Together.
                <Heart className="w-3.5 h-3.5 text-[#FF3B30]" />
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
