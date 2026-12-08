import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
} from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { AuthNavButtons } from './AuthNavButtons';
import { MenuDrawer } from './MenuDrawer';
import { IosIcon, type IosIconColor } from './IosIcon';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SLIDE = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.6 };

const MAIN_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Templates', to: '/templates' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Features', to: '/features' },
];

const RESOURCE_LINKS: {
  label: string;
  desc: string;
  to: string;
  icon: React.ElementType;
  color: IosIconColor;
}[] = [
  { label: 'Interactive Studio', desc: 'Explore components & live themes', to: '/studio', icon: Layers, color: 'purple' },
  { label: 'Resources', desc: 'Guides & local growth tips', to: '/resources', icon: FileText, color: 'blue' },
  { label: 'Help Center', desc: 'Answers & walkthroughs', to: '/help', icon: BookOpen, color: 'teal' },
  { label: 'Contact Support', desc: 'Reach our merchant team', to: '/help/contact', icon: Headset, color: 'green' },
  { label: 'My Support Tickets', desc: 'Track open requests', to: '/help/tickets', icon: LifeBuoy, color: 'indigo' },
  { label: 'Feedback', desc: 'Suggest features or improvements', to: '/help/feedback', icon: MessageSquareHeart, color: 'orange' },
  { label: 'About Linkos', desc: 'Our story, mission & team', to: '/about', icon: Info, color: 'gray' },
];

/**
 * Shared public-site navbar with fluid spring hover tracking,
 * animated active underline, spring Resources popover, and scroll-aware glass elevation.
 */
export const PublicNavbar: React.FC<{ mobileCentered?: boolean }> = ({ mobileCentered = false }) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [hoveredResource, setHoveredResource] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setResourcesOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const isResourceActive = RESOURCE_LINKS.some((r) => isActive(r.to));

  return (
    <>
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <header
        className={`ios-glass-nav sticky top-0 z-50 transition-[background-color,border-color,box-shadow] duration-200 ${
          scrolled ? '!bg-white/84' : ''
        }`}
      >
        {mobileCentered && (
          <div className="md:hidden relative flex items-center justify-between h-16 px-4">
            <Link to="/" onClick={() => setMenuOpen(false)} aria-label="Linkos home">
              <LinkOsLogo size="md" tone="dark" />
            </Link>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="w-10 h-10 rounded-xl border border-white/85 bg-white/65 hover:bg-white/90 flex items-center justify-center text-[#1C1C1E] transition-colors"
            >
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </motion.button>
          </div>
        )}

        <div
          className={`${mobileCentered ? 'hidden md:flex' : 'flex'} max-w-6xl mx-auto px-4 sm:px-6 h-16 items-center justify-between gap-8`}
        >
          <motion.div whileHover={{ y: -0.5 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }} className="shrink-0">
            <Link to="/" aria-label="Linkos home" className="inline-flex items-center whitespace-nowrap">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
          </motion.div>

          {/* Desktop links with magnetic spring sliding hover pill + animated active underline */}
          <nav
            className="hidden md:flex items-center gap-1.5 text-[14px]"
            aria-label="Main"
            onMouseLeave={() => setHoveredNav(null)}
          >
            {MAIN_LINKS.map((l) => {
              const active = isActive(l.to);
              const isHovered = hoveredNav === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  onMouseEnter={() => setHoveredNav(l.to)}
                  onFocus={() => setHoveredNav(l.to)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3.5 py-2 rounded-xl tracking-normal transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#007AFF] font-semibold'
                      : 'text-[#3C3C43] font-medium hover:text-[#111827]'
                  }`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="public-nav-hover-pill"
                      transition={SPRING_SLIDE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-white/75 border border-white/90 -z-10"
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

            {/* Resources spring popover dropdown */}
            <div
              className="relative"
              onMouseEnter={() => {
                setHoveredNav('resources');
                setResourcesOpen(true);
              }}
              onMouseLeave={() => {
                setResourcesOpen(false);
                setHoveredResource(null);
              }}
            >
              <button
                type="button"
                onClick={() => setResourcesOpen((prev) => !prev)}
                onFocus={() => setHoveredNav('resources')}
                aria-expanded={resourcesOpen}
                aria-haspopup="true"
                className={`relative flex items-center gap-1 px-3.5 py-2 rounded-xl text-[14px] tracking-normal transition-colors whitespace-nowrap shrink-0 ${
                  isResourceActive
                    ? 'text-[#007AFF] font-semibold'
                    : 'text-[#3C3C43] font-medium hover:text-[#111827]'
                }`}
              >
                {hoveredNav === 'resources' && (
                  <motion.span
                    layoutId="public-nav-hover-pill"
                    transition={SPRING_SLIDE}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-white/75 border border-white/90 -z-10"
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
                    initial={{ opacity: 0, y: 10, scale: 0.96, filter: 'blur(4px)' }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      filter: 'blur(0px)',
                      transitionEnd: { filter: 'none' },
                    }}
                    exit={{ opacity: 0, y: 6, scale: 0.97, filter: 'blur(4px)' }}
                    transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                    className="absolute right-0 top-full pt-2.5 z-50"
                  >
                    <div
                      onMouseLeave={() => setHoveredResource(null)}
                      className="ios-glass-popover w-72 rounded-2xl p-2"
                    >
                      {RESOURCE_LINKS.map((r, idx) => {
                        const active = isActive(r.to);
                        const isItemHovered = hoveredResource === r.to;
                        return (
                          <motion.div
                            key={r.to}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.18, delay: idx * 0.025, ease: SMOOTH_EASE }}
                          >
                            <Link
                              to={r.to}
                              onMouseEnter={() => setHoveredResource(r.to)}
                              onClick={() => setResourcesOpen(false)}
                              className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-[14px] tracking-normal transition-colors ${
                                active ? 'text-[#007AFF]' : 'text-[#1C1C1E]'
                              }`}
                            >
                              {isItemHovered && (
                                <motion.span
                                  layoutId="resources-item-hover"
                                  transition={SPRING_SLIDE}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl bg-white/80 border border-white/90 -z-10"
                                />
                              )}
                              {active && !isItemHovered && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl bg-[#007AFF]/8 -z-10"
                                />
                              )}
                              <IosIcon icon={r.icon} color={r.color} size="compact" />
                              <span className="min-w-0 flex-1">
                                <span
                                  className={`block truncate leading-tight ${
                                    active ? 'font-semibold text-[#007AFF]' : 'font-medium text-[#111827]'
                                  }`}
                                >
                                  {r.label}
                                </span>
                                <span className="block truncate text-[11.5px] text-[#6B7280] leading-tight mt-0.5">
                                  {r.desc}
                                </span>
                              </span>
                              <ChevronRight
                                className="w-3.5 h-3.5 text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all shrink-0"
                                aria-hidden="true"
                              />
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <AuthNavButtons />
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-10 h-10 rounded-xl border border-white/85 bg-white/65 hover:bg-white/90 flex items-center justify-center text-[#1C1C1E] transition-colors"
            >
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </motion.button>
          </div>
        </div>
      </header>
    </>
  );
};
