import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronRight,
  BookOpen,
  Headset,
  LifeBuoy,
  MessageSquareHeart,
  Info,
  FileText,
  Layers,
  Megaphone,
  Menu,
  Scale,
} from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { AuthNavButtons } from './AuthNavButtons';
import { MenuDrawer } from './MenuDrawer';
import { AccountDrawer } from './AccountDrawer';
import { ProgressiveBlur } from './ProgressiveBlur';
import { IosIcon, type IosIconColor } from './IosIcon';
import { ShareModal } from '../profile/ShareModal';
import { ConfirmDialog } from '../ui/Modal';
import { StorageService, useActiveUser } from '../../lib/storage';
import { resolveAvatarUrl } from '../../lib/avatars';
import { useIsAdmin } from '../../lib/adminAuth';
import { useNavProfile, usePausedWebsiteCount } from '../../hooks/useNavProfile';
import { useScrollDirectionHide } from '../../hooks/useScrollDirectionHide';
import {
  PUBLIC_PRIMARY_LINKS,
  buildNavPlanBadge,
  getPublicResourceLinks,
  isNavPathActive,
  resolveNavRole,
} from '../../lib/navigationFlow';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SLIDE = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.6 };

const RESOURCE_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  studio: { icon: Layers, color: 'purple' },
  resources: { icon: FileText, color: 'blue' },
  help: { icon: BookOpen, color: 'teal' },
  announcements: { icon: Megaphone, color: 'orange' },
  contact: { icon: Headset, color: 'green' },
  tickets: { icon: LifeBuoy, color: 'indigo' },
  feedback: { icon: MessageSquareHeart, color: 'orange' },
  legal: { icon: Scale, color: 'gray' },
  about: { icon: Info, color: 'gray' },
};

/**
 * Shared public-site navbar with unified role-aware navigation logic,
 * grouped Resources spring popover, single Account menu trigger, and scroll-aware glass elevation.
 */
export const PublicNavbar: React.FC<{ mobileCentered?: boolean }> = ({ mobileCentered = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeUser = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(activeUser), isAdmin);
  const profile = useNavProfile(activeUser);
  const pausedWebsiteCount = usePausedWebsiteCount(role);
  const { badge: planBadge } = buildNavPlanBadge(profile, pausedWebsiteCount);
  const resourceGroups = getPublicResourceLinks(role);
  const allResources = [...resourceGroups.learn, ...resourceGroups.support];

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [resourcesPinned, setResourcesPinned] = useState(false);
  const [hoveredResource, setHoveredResource] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const resourcesRef = useRef<HTMLDivElement>(null);
  const scrollHidden = useScrollDirectionHide();
  const headerHidden =
    scrollHidden && !resourcesOpen && !menuOpen && !accountDrawerOpen && !isShareOpen && !confirmLogoutOpen;

  useEffect(() => {
    if (headerHidden) setHoveredNav(null);
  }, [headerHidden]);

  const handleShareRequest = role === 'member' && profile ? () => setIsShareOpen(true) : undefined;
  const handleLogoutRequest = role !== 'guest' ? () => setConfirmLogoutOpen(true) : undefined;
  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    StorageService.logout();
    navigate('/');
  };

  const closeResources = () => {
    setResourcesOpen(false);
    setResourcesPinned(false);
    setHoveredResource(null);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    closeResources();
    setMenuOpen(false);
    setAccountDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!resourcesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeResources();
    };
    const onPointerDown = (e: MouseEvent) => {
      if (resourcesRef.current && !resourcesRef.current.contains(e.target as Node)) {
        closeResources();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [resourcesOpen]);

  const isActive = (item: { to: string; exact?: boolean }) =>
    isNavPathActive(location.pathname, location.search, item);

  const isResourceActive = allResources.some((r) => isActive(r));
  const avatarSeed = profile?.user_id || profile?.email || profile?.username || activeUser?.id || activeUser?.email || activeUser?.username || '';
  const avatarSrc = resolveAvatarUrl(profile?.avatar_url, avatarSeed);
  const avatarAlt = profile?.business_name?.trim() || profile?.username || activeUser?.username || 'Account menu';

  const mobileMenuTrigger =
    role === 'guest' ? (
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        onClick={() => setMenuOpen(true)}
        aria-label="Open menu"
        aria-expanded={menuOpen}
        className="md:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-white/85 dark:border-white/15 bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-[#1C1C1E] dark:text-[#F5F5F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
      >
        <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
      </motion.button>
    ) : (
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        onClick={() => setAccountDrawerOpen(true)}
        aria-label="Open account menu"
        aria-expanded={accountDrawerOpen}
        data-testid="public-avatar-trigger-mobile"
        className="md:hidden relative w-9 h-9 rounded-full overflow-visible border border-white/95 dark:border-white/20 bg-white/85 dark:bg-white/10 p-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
      >
        <img
          src={avatarSrc}
          alt={avatarAlt}
          className="w-full h-full rounded-full object-cover ring-1 ring-black/[0.06] dark:ring-white/15"
        />
        {role === 'member' && planBadge.needsAttention && (
          <span
            aria-hidden="true"
            className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#1C1C1E] ${
              planBadge.tone === 'red' ? 'bg-[#FF3B30]' : 'bg-[#FF9500]'
            }`}
          />
        )}
      </motion.button>
    );

  return (
    <>
      <MenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        pausedWebsiteCount={pausedWebsiteCount}
        onShare={handleShareRequest}
        onRequestLogout={handleLogoutRequest}
      />
      {role !== 'guest' && (
        <AccountDrawer
          open={accountDrawerOpen}
          onClose={() => setAccountDrawerOpen(false)}
          role={role}
          profile={profile}
          fallbackEmail={activeUser?.email}
          fallbackUsername={activeUser?.username}
          pausedWebsiteCount={pausedWebsiteCount}
          onRequestLogout={handleLogoutRequest}
        />
      )}
      <ProgressiveBlur edge="viewport-top" className="z-40" />
      <header
        className={`ios-glass-nav sticky top-0 z-50 transition-[transform,opacity,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-within:translate-y-0 focus-within:opacity-100 focus-within:pointer-events-auto ${
          scrolled ? 'ios-glass-nav--scrolled' : ''
        } ${headerHidden ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}
      >
        {mobileCentered && (
          <div className="md:hidden relative flex items-center justify-between h-16 px-4">
            <Link to="/" onClick={() => setMenuOpen(false)} aria-label="Linkos home">
              <LinkOsLogo size="md" tone="dark" />
            </Link>

            <div className="flex items-center gap-2">
              <AuthNavButtons
                pausedWebsiteCount={pausedWebsiteCount}
                onShare={handleShareRequest}
                onRequestLogout={handleLogoutRequest}
                onOpenAccountDrawer={() => setAccountDrawerOpen(true)}
              />
              {mobileMenuTrigger}
            </div>
          </div>
        )}

        <div
          className={`${mobileCentered ? 'hidden md:flex' : 'flex'} max-w-6xl mx-auto px-4 sm:px-6 h-16 items-center justify-between gap-6`}
        >
          <motion.div whileHover={{ y: -0.5 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }} className="shrink-0">
            <Link to="/" aria-label="Linkos home" className="inline-flex items-center whitespace-nowrap">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
          </motion.div>

          {/* Desktop links with magnetic spring sliding hover pill + animated active underline */}
          <nav
            className="hidden md:flex items-center gap-1 text-[14px]"
            aria-label="Main"
            onMouseLeave={() => {
              if (!resourcesPinned) setHoveredNav(null);
            }}
          >
            {PUBLIC_PRIMARY_LINKS.map((l) => {
              const active = isActive(l);
              const isHovered = hoveredNav === l.to;
              return (
                <Link
                  key={l.id}
                  to={l.to}
                  onMouseEnter={() => {
                    setHoveredNav(l.to);
                    if (!resourcesPinned) closeResources();
                  }}
                  onFocus={() => setHoveredNav(l.to)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative isolate px-3.5 py-2 rounded-xl tracking-normal transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#007AFF] dark:text-[#5AC8FA] font-semibold'
                      : 'text-[#3C3C43] dark:text-[#E5E5EA] font-medium hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="public-nav-hover-pill"
                      transition={SPRING_SLIDE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-white/85 dark:bg-white/[0.1] border border-white/95 dark:border-white/[0.12] -z-10"
                    />
                  )}
                  <span className="relative z-10">{l.label}</span>
                  {active && (
                    <motion.span
                      layoutId="public-nav-active-underline"
                      transition={SPRING_SLIDE}
                      aria-hidden="true"
                      className="absolute left-3 right-3 -bottom-[14px] h-[2px] rounded-full bg-[#007AFF]"
                    />
                  )}
                </Link>
              );
            })}

            {/* Resources spring popover dropdown — hover previews, click pins cleanly */}
            <div
              ref={resourcesRef}
              className="relative"
              onMouseEnter={() => {
                setHoveredNav('resources');
                setResourcesOpen(true);
              }}
              onMouseLeave={() => {
                if (!resourcesPinned) {
                  setResourcesOpen(false);
                  setHoveredResource(null);
                }
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  closeResources();
                  setHoveredNav(null);
                }
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (resourcesOpen && resourcesPinned) {
                    closeResources();
                  } else {
                    setResourcesOpen(true);
                    setResourcesPinned(true);
                    setHoveredNav('resources');
                  }
                }}
                onFocus={() => setHoveredNav('resources')}
                aria-expanded={resourcesOpen}
                aria-haspopup="true"
                className={`relative isolate flex items-center gap-1 px-3.5 py-2 rounded-xl text-[14px] tracking-normal transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isResourceActive || resourcesOpen
                    ? 'text-[#007AFF] dark:text-[#5AC8FA] font-semibold'
                    : 'text-[#3C3C43] dark:text-[#E5E5EA] font-medium hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                {hoveredNav === 'resources' && (
                  <motion.span
                    layoutId="public-nav-hover-pill"
                    transition={SPRING_SLIDE}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-white/85 dark:bg-white/[0.1] border border-white/95 dark:border-white/[0.12] -z-10"
                  />
                )}
                <span className="relative z-10">Resources</span>
                <motion.span
                  animate={{ rotate: resourcesOpen ? 180 : 0 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="relative z-10 inline-flex"
                >
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </motion.span>
                {isResourceActive && (
                  <motion.span
                    layoutId="public-nav-active-underline"
                    transition={SPRING_SLIDE}
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[14px] h-[2px] rounded-full bg-[#007AFF]"
                  />
                )}
              </button>

              <AnimatePresence>
                {resourcesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                    className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 z-50 origin-top"
                  >
                    <div
                      onMouseLeave={() => setHoveredResource(null)}
                      className="ios-glass-popover w-[320px] rounded-2xl p-2 space-y-2"
                    >
                      {[
                        { title: 'Explore & Learn', items: resourceGroups.learn },
                        { title: 'Support', items: resourceGroups.support },
                      ].map((group) => (
                        <div key={group.title}>
                          <p className="px-2.5 pb-1 pt-0.5 text-[11px] font-medium text-[#8E8E93]">
                            {group.title}
                          </p>
                          <div className="space-y-0.5">
                            {group.items.map((r) => {
                              const meta = RESOURCE_META[r.id] || { icon: FileText, color: 'blue' as IosIconColor };
                              const active = isActive(r);
                              const isItemHovered = hoveredResource === r.to;
                              return (
                                <Link
                                  key={r.id}
                                  to={r.to}
                                  onMouseEnter={() => setHoveredResource(r.to)}
                                  onClick={closeResources}
                                  className={`group relative isolate flex items-center gap-3 rounded-xl px-2.5 py-2 text-[14px] tracking-normal transition-colors ${
                                    active ? 'text-[#007AFF] dark:text-[#5AC8FA]' : 'text-[#1C1C1E] dark:text-[#F5F5F7]'
                                  }`}
                                >
                                  {isItemHovered && (
                                    <motion.span
                                      layoutId="resources-item-hover"
                                      transition={SPRING_SLIDE}
                                      aria-hidden="true"
                                      className="absolute inset-0 rounded-xl bg-white/85 dark:bg-white/[0.09] border border-white/95 dark:border-white/[0.1] -z-10"
                                    />
                                  )}
                                  {active && !isItemHovered && (
                                    <span
                                      aria-hidden="true"
                                      className="absolute inset-0 rounded-xl bg-[#007AFF]/10 dark:bg-[#007AFF]/20 -z-10"
                                    />
                                  )}
                                  <IosIcon icon={meta.icon} color={meta.color} size="compact" />
                                  <span className="min-w-0 flex-1">
                                    <span
                                      className={`block truncate leading-tight ${
                                        active
                                          ? 'font-semibold text-[#007AFF] dark:text-[#5AC8FA]'
                                          : 'font-medium text-[#111827] dark:text-white'
                                      }`}
                                    >
                                      {r.label}
                                    </span>
                                    {r.description && (
                                      <span className="block truncate text-[11.5px] text-[#6B7280] dark:text-[#98989D] leading-tight mt-0.5">
                                        {r.description}
                                      </span>
                                    )}
                                  </span>
                                  <ChevronRight
                                    className="w-3.5 h-3.5 text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-[color,transform] shrink-0"
                                    aria-hidden="true"
                                  />
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <AuthNavButtons
              pausedWebsiteCount={pausedWebsiteCount}
              onShare={handleShareRequest}
              onRequestLogout={handleLogoutRequest}
              onOpenAccountDrawer={() => setAccountDrawerOpen(true)}
            />
            {mobileMenuTrigger}
          </div>
        </div>
      </header>
      {isShareOpen && profile && (
        <ShareModal
          profile={profile}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}
      <ConfirmDialog
        isOpen={confirmLogoutOpen}
        onClose={() => setConfirmLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign out of Linkos"
        description="You will be signed out of your current session on this device."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="danger"
      />
    </>
  );
};
