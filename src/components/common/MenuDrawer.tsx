import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  LayoutDashboard,
  Info,
  HelpCircle,
  LogIn,
  ShieldCheck,
  Crown,
  ArrowRight,
  Headset,
  MessageSquareHeart,
  LifeBuoy,
  Scale,
  LogOut,
  Settings,
  Users,
  CreditCard,
} from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { IosIcon, type IosIconColor } from './IosIcon';
import { StorageService, useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
import {
  PUBLIC_PRIMARY_LINKS,
  buildNavPlanBadge,
  getPublicResourceLinks,
  isNavPathActive,
  resolveNavRole,
  resolveNavSurface,
} from '../../lib/navigationFlow';
import { planDrawer } from '../../lib/planDrawerStore';
import { planDisplayName } from '../../lib/planLimits';
import type { Profile } from '../../types';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  icon: React.ElementType;
  color: IosIconColor;
  to: string;
  exact?: boolean;
}

const PRIMARY_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  home: { icon: Home, color: 'blue' },
  templates: { icon: LayoutGrid, color: 'purple' },
  features: { icon: Sparkles, color: 'indigo' },
  pricing: { icon: Tag, color: 'green' },
};

const RESOURCE_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  resources: { icon: BookOpen, color: 'teal' },
  studio: { icon: Layers, color: 'purple' },
  help: { icon: HelpCircle, color: 'teal' },
  about: { icon: Info, color: 'gray' },
  contact: { icon: Headset, color: 'green' },
  tickets: { icon: LifeBuoy, color: 'indigo' },
  feedback: { icon: MessageSquareHeart, color: 'orange' },
};

const MEMBER_WORKSPACE_ITEMS: MenuItem[] = [
  { label: 'My Websites', icon: Globe, color: 'teal', to: '/dashboard/websites' },
  { label: 'Create New Website', icon: PlusCircle, color: 'green', to: '/dashboard/websites/new' },
  { label: 'Products & Catalog', icon: Package, color: 'orange', to: '/dashboard/products' },
  { label: 'Account Settings', icon: Settings, color: 'gray', to: '/dashboard/settings' },
];

const ADMIN_WORKSPACE_ITEMS: MenuItem[] = [
  { label: 'Admin Control Center', icon: ShieldCheck, color: 'orange', to: '/admin', exact: true },
  { label: 'Users & Accounts', icon: Users, color: 'blue', to: '/admin/users' },
  { label: 'Plans & Subscriptions', icon: CreditCard, color: 'green', to: '/admin/plans' },
];

const ItemRow: React.FC<{ item: MenuItem; onClose: () => void }> = ({ item, onClose }) => {
  const location = useLocation();
  const active = isNavPathActive(location.pathname, location.search, item);

  return (
    <Link
      to={item.to}
      onClick={onClose}
      aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors active:scale-[0.99] ${
        active ? 'bg-[#007AFF]/10' : 'hover:bg-white/75'
      }`}
    >
      <IosIcon icon={item.icon} color={item.color} size="row" />
      <span
        className={`text-[15px] tracking-normal flex-1 truncate ${
          active ? 'text-[#007AFF] font-semibold' : 'text-[#1C1C1E] font-medium'
        }`}
      >
        {item.label}
      </span>
      <ChevronRight
        className={`w-4 h-4 transition-all shrink-0 ${
          active
            ? 'text-[#007AFF]'
            : 'text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5'
        }`}
        aria-hidden="true"
      />
    </Link>
  );
};

const SectionGroup: React.FC<{
  label: string;
  items: MenuItem[];
  onClose: () => void;
  delay: number;
}> = ({ label, items, onClose, delay }) => (
  <motion.div
    initial={{ opacity: 0, x: 16 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.24, delay, ease: SMOOTH_EASE }}
  >
    <p className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
      {label}
    </p>
    <div className="rounded-2xl bg-white/80 border border-white/90 overflow-hidden divide-y divide-black/[0.06]">
      {items.map((item) => (
        <ItemRow key={item.to + item.label} item={item} onClose={onClose} />
      ))}
    </div>
  </motion.div>
);

export const MenuDrawer: React.FC<MenuDrawerProps> = ({ open, onClose }) => {
  const location = useLocation();
  const admin = useIsAdmin();
  const activeUser = useActiveUser();
  const navigate = useNavigate();
  const role = resolveNavRole(Boolean(activeUser), admin);
  const surface = resolveNavSurface(location.pathname);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const [profile, setProfile] = useState<Profile | null>(() =>
    activeUser ? StorageService.findLocalProfile(activeUser) : null,
  );

  useEffect(() => {
    if (!open) {
      setConfirmLogout(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !activeUser) return;
    let alive = true;
    const cached = StorageService.findLocalProfile(activeUser);
    if (cached) setProfile(cached);
    StorageService.getCurrentUserProfile()
      .then((p) => {
        if (alive && p) setProfile(p);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, activeUser?.id]);

  const { lifecycle, badge } = buildNavPlanBadge(profile);
  const resourceGroups = getPublicResourceLinks(role);

  const exploreItems: MenuItem[] = [
    ...PUBLIC_PRIMARY_LINKS.filter((l) => role === 'guest' || l.id !== 'home').map((l) => ({
      label: l.label,
      icon: PRIMARY_META[l.id]?.icon || Home,
      color: PRIMARY_META[l.id]?.color || 'blue',
      to: l.to,
      exact: l.exact,
    })),
    ...resourceGroups.learn.map((r) => ({
      label: r.label,
      icon: RESOURCE_META[r.id]?.icon || BookOpen,
      color: RESOURCE_META[r.id]?.color || 'teal',
      to: r.to,
      exact: r.exact,
    })),
  ];

  const supportItems: MenuItem[] = [
    ...resourceGroups.support.map((r) => ({
      label: r.label,
      icon: RESOURCE_META[r.id]?.icon || HelpCircle,
      color: RESOURCE_META[r.id]?.color || 'teal',
      to: r.to,
      exact: r.exact,
    })),
    { label: 'Terms & Policies', icon: Scale, color: 'gray', to: '/legal' },
  ];

  const handlePlanCardClick = () => {
    onClose();
    if (role === 'member') {
      if (badge.recommendedTier) {
        planDrawer.open({
          title:
            lifecycle.status === 'expired'
              ? `Renew ${planDisplayName(badge.recommendedTier)} & Restore Sites`
              : `Upgrade to ${planDisplayName(badge.recommendedTier)}`,
          description:
            lifecycle.status === 'expired'
              ? 'Renew your plan to restore all paused websites and Pro features immediately.'
              : 'Unlock more websites, unlimited products, premium templates, and priority support.',
          currentPlan: lifecycle.effectivePlan,
          requiredPlan: badge.recommendedTier,
          source: 'public-menu-drawer',
        });
        return;
      }
      navigate('/dashboard/settings');
      return;
    }
    navigate('/pricing');
  };

  const handleSignOut = () => {
    setConfirmLogout(false);
    onClose();
    StorageService.logout();
    navigate('/');
  };

  const isPublicSurface = surface === 'public';
  const isWorkspaceSurface = surface === 'dashboard' || surface === 'admin';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1B36]/32 backdrop-blur-sm"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8 }}
            className="ios-glass-panel absolute right-0 top-0 h-full w-full max-w-sm border-l overflow-y-auto"
          >
            <div className="flex flex-col min-h-full px-4 pt-5 pb-8">
              {/* Header */}
              <div className="flex items-center justify-between px-1 mb-4">
                <Link to="/" onClick={onClose} aria-label="Linkos home">
                  <LinkOsLogo size="md" tone="dark" />
                </Link>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={onClose}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-white/80 border border-white/90 hover:bg-white flex items-center justify-center text-[#1C1C1E] transition-colors"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>

              {/* Signed-In User Identity Card + Surface Switcher */}
              {role !== 'guest' && (
                <div className="mb-4 space-y-2.5">
                  <div className="flex items-center gap-3 rounded-2xl bg-white/85 border border-white/95 px-3.5 py-3">
                    <img
                      src={profile?.avatar_url?.trim() || '/images/default-avatar.png'}
                      alt={profile?.business_name || 'Account avatar'}
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-black/[0.08] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-semibold text-[#1C1C1E] truncate leading-tight">
                        {profile?.business_name?.trim() ||
                          profile?.username ||
                          activeUser?.username ||
                          (role === 'admin' ? 'Administrator' : 'My Account')}
                      </p>
                      <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                        {role === 'admin' ? 'Admin Control Access' : badge.label}
                      </p>
                    </div>
                  </div>

                  {/* Surface Switcher reflects actual route surface */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/[0.05] border border-white/80">
                    <Link
                      to="/"
                      onClick={onClose}
                      aria-current={isPublicSurface ? 'true' : undefined}
                      className={`flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] transition-colors ${
                        isPublicSurface
                          ? 'bg-white font-semibold text-[#007AFF] shadow-2xs'
                          : 'font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60'
                      }`}
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Public Site</span>
                    </Link>
                    <Link
                      to={role === 'admin' ? '/admin' : '/dashboard'}
                      onClick={onClose}
                      aria-current={isWorkspaceSurface ? 'true' : undefined}
                      className={`flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] transition-colors ${
                        isWorkspaceSurface
                          ? 'bg-white font-semibold text-[#007AFF] shadow-2xs'
                          : 'font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60'
                      }`}
                    >
                      {role === 'admin' ? (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      ) : (
                        <LayoutDashboard className="w-3.5 h-3.5" />
                      )}
                      <span>{role === 'admin' ? 'Admin Panel' : 'Dashboard'}</span>
                    </Link>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <nav aria-label="Explore and Learn">
                  <SectionGroup label="Explore & Learn" items={exploreItems} onClose={onClose} delay={0.04} />
                </nav>

                {role === 'member' && (
                  <nav aria-label="Your Workspace">
                    <SectionGroup
                      label="Your Workspace"
                      items={MEMBER_WORKSPACE_ITEMS}
                      onClose={onClose}
                      delay={0.08}
                    />
                  </nav>
                )}

                {role === 'admin' && (
                  <nav aria-label="Admin">
                    <SectionGroup
                      label="Admin"
                      items={ADMIN_WORKSPACE_ITEMS}
                      onClose={onClose}
                      delay={0.08}
                    />
                  </nav>
                )}

                <nav aria-label="Support and Policies">
                  <SectionGroup
                    label="Support"
                    items={supportItems}
                    onClose={onClose}
                    delay={0.12}
                  />
                </nav>

                {/* Lifecycle-Aware Plan Card (Hidden for Admin) */}
                {role !== 'admin' && (
                  <button
                    type="button"
                    onClick={handlePlanCardClick}
                    className={`group flex items-center gap-3.5 w-full rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      badge.needsAttention
                        ? 'bg-[#FFF7ED] border-[#FDBA74]/70 hover:bg-[#FFEDD5]'
                        : 'bg-white/80 border-white/90 hover:bg-white'
                    }`}
                  >
                    <IosIcon
                      icon={Crown}
                      color={
                        badge.needsAttention
                          ? 'orange'
                          : lifecycle.effectivePlan === 'pro'
                            ? 'green'
                            : 'blue'
                      }
                      size="feature"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14.5px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">
                        {role === 'member' ? badge.label : 'Go Pro'}
                      </span>
                      <span className="block text-[12.5px] leading-snug text-[#6B7280] mt-0.5">
                        {role === 'member'
                          ? badge.needsAttention
                            ? 'Tap to renew and restore full benefits.'
                            : lifecycle.effectivePlan === 'pro'
                              ? 'All Pro features unlocked. Manage anytime.'
                              : 'Unlock more websites & unlimited products.'
                          : 'Unlock custom domains and unlimited catalogs.'}
                      </span>
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                )}

                {/* Guest Actions (no duplicate signup row) OR Inline Confirmed Sign Out */}
                {role === 'guest' ? (
                  <div className="space-y-2 pt-1">
                    <Link
                      to="/signup"
                      onClick={onClose}
                      className="inspira-shimmer-btn flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold tracking-normal transition-colors"
                    >
                      Create Your Free Page
                      <ArrowRight className="w-4 h-4 text-white" />
                    </Link>
                    <Link
                      to="/login"
                      onClick={onClose}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/85 border border-white/95 hover:bg-white text-[#1C1C1E] text-[14.5px] font-semibold transition-colors"
                    >
                      <LogIn className="w-4 h-4 text-[#007AFF]" />
                      Log In
                    </Link>
                  </div>
                ) : confirmLogout ? (
                  <div className="rounded-2xl bg-white/90 border border-[#FF3B30]/25 p-3 space-y-2.5">
                    <p className="text-[13.5px] font-semibold text-[#1C1C1E] px-1">
                      Sign out of Linkos?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmLogout(false)}
                        className="flex-1 h-9 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[13px] font-semibold text-[#1C1C1E] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex-1 h-9 rounded-xl bg-[#FF3B30] hover:bg-[#e0332a] text-[13px] font-semibold text-white cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white/80 border border-white/90 p-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(true)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors text-left cursor-pointer"
                    >
                      <IosIcon icon={LogOut} color="red" size="row" />
                      <span className="flex-1">Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
