import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, BookOpen, Headset, LifeBuoy, MessageSquareHeart, Info, FileText, Layers } from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { AuthNavButtons } from './AuthNavButtons';
import { MenuDrawer } from './MenuDrawer';
import { IosIcon, type IosIconColor } from './IosIcon';

const MAIN_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Templates', to: '/templates' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Features', to: '/features' },
];

const RESOURCE_LINKS: { label: string; to: string; icon: React.ElementType; color: IosIconColor }[] = [
  { label: 'Interactive Studio', to: '/studio', icon: Layers, color: 'purple' },
  { label: 'Resources', to: '/resources', icon: FileText, color: 'blue' },
  { label: 'Help Center', to: '/help', icon: BookOpen, color: 'teal' },
  { label: 'Contact Support', to: '/help/contact', icon: Headset, color: 'green' },
  { label: 'My Support Tickets', to: '/help/tickets', icon: LifeBuoy, color: 'indigo' },
  { label: 'Feedback', to: '/help/feedback', icon: MessageSquareHeart, color: 'orange' },
  { label: 'About Linkos', to: '/about', icon: Info, color: 'gray' },
];

/**
 * Shared public-site navbar in native Apple iOS translucent light style.
 */
export const PublicNavbar: React.FC<{ mobileCentered?: boolean }> = ({ mobileCentered = false }) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const linkCls = (active: boolean) =>
    `relative text-[14px] tracking-normal transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'text-[#007AFF] font-semibold after:absolute after:-bottom-[21px] after:left-0 after:right-0 after:h-0.5 after:bg-[#007AFF]'
        : 'text-[#3C3C43] font-medium hover:text-[#1C1C1E]'
    }`;

  return (
    <>
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <header className="sticky top-0 z-50 bg-white/88 backdrop-blur-xl border-b border-[#E5E5EA]">
        {mobileCentered && (
          <div className="md:hidden relative flex items-center justify-between h-16 px-4">
            <Link to="/" onClick={() => setMenuOpen(false)} aria-label="Linkos home">
              <LinkOsLogo size="md" tone="dark" />
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="w-10 h-10 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 flex items-center justify-center text-[#1C1C1E] transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        )}
        <div className={`${mobileCentered ? 'hidden md:flex' : 'flex'} max-w-6xl mx-auto px-4 sm:px-6 h-16 items-center justify-between`}>
          <Link to="/" aria-label="Linkos home">
            <LinkOsLogo size="md" tone="dark" />
          </Link>

          {/* Desktop links */}
          <nav className="hidden md:flex items-center gap-7 text-[14px]" aria-label="Main">
            {MAIN_LINKS.map((l) =>
              isActive(l.to) && l.to !== '/' ? (
                <span key={l.to} className={linkCls(true)} aria-current="page">{l.label}</span>
              ) : (
                <Link key={l.to} to={l.to} className={linkCls(isActive(l.to))} aria-current={isActive(l.to) ? 'page' : undefined}>
                  {l.label}
                </Link>
              ),
            )}

            {/* Resources dropdown */}
            <div className="relative group">
              <button
                type="button"
                className={`flex items-center gap-1 text-[14px] tracking-normal transition-colors whitespace-nowrap shrink-0 ${
                  RESOURCE_LINKS.some((r) => isActive(r.to))
                    ? 'text-[#007AFF] font-semibold'
                    : 'text-[#3C3C43] font-medium hover:text-[#1C1C1E]'
                }`}
                aria-haspopup="true"
              >
                Resources
                <ChevronDown className="w-3.5 h-3.5 transition-transform group-hover:rotate-180" aria-hidden="true" />
              </button>
              <div
                className="absolute right-0 top-full pt-3 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 transition-[opacity,transform,visibility] duration-150"
              >
                <div className="w-64 rounded-2xl border border-[#E5E5EA] bg-white p-1.5 shadow-sm">
                  {RESOURCE_LINKS.map((r) => (
                    <Link
                      key={r.to}
                      to={r.to}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] tracking-normal transition-colors ${
                        isActive(r.to)
                          ? 'bg-[#007AFF]/10 text-[#007AFF] font-semibold'
                          : 'text-[#1C1C1E] font-medium hover:bg-[#F2F2F7]'
                      }`}
                    >
                      <IosIcon icon={r.icon} color={r.color} size="compact" />
                      <span className="flex-1 truncate">{r.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </nav>

          <div className="flex items-center gap-2.5">
            <AuthNavButtons />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-10 h-10 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 flex items-center justify-center text-[#1C1C1E] transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
