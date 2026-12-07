import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Instagram, MessageCircle, Twitter, Youtube } from 'lucide-react';
import { LinkOsLogo } from '../common/LinkOsLogo';

const COLUMNS = [
  { title: 'Product', links: ['Templates', 'Features', 'Pricing', 'Domains'], to: '/templates' },
  { title: 'Resources', links: ['Help Center', 'Documentation', 'Blog', 'Community'], to: '/help' },
  { title: 'Company', links: ['About', 'Contact', 'Privacy', 'Terms'], to: '/about' },
];

const SOCIALS = [
  { icon: Twitter, label: 'X (Twitter)' },
  { icon: Instagram, label: 'Instagram' },
  { icon: Youtube, label: 'YouTube' },
  { icon: MessageCircle, label: 'Discord' },
];

/** Clean Apple iOS light footer shown on the support success view. */
export const SupportFooter: React.FC = () => {
  return (
    <footer className="bg-white border-t border-[#E5E5EA] text-[#6B7280]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))_minmax(0,1.3fr)]">
        <div>
          <LinkOsLogo tone="dark" showTagline />
          <p className="mt-3 text-[13px] leading-[1.45] text-[#6B7280] max-w-[220px]">
            The all-in-one platform to create, launch and grow your online business.
          </p>
          <div className="mt-4 flex items-center gap-2.5">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href="#"
                aria-label={s.label}
                className="flex w-8 h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] items-center justify-center text-[#6B7280] hover:text-[#1C1C1E] transition-colors"
              >
                <s.icon className="w-4 h-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">{col.title}</p>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l}>
                  <Link to={col.to} className="text-[14px] text-[#3C3C43] hover:text-[#007AFF] transition-colors">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Stay Updated</p>
          <p className="mt-2 text-[13px] text-[#6B7280]">Get the latest news and updates.</p>
          <form className="mt-3 flex" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="footer-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-email"
              type="email"
              placeholder="Enter your email"
              className="min-w-0 flex-1 h-10 px-3.5 rounded-l-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF]"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="h-10 px-3.5 rounded-r-xl bg-[#007AFF] hover:bg-[#0066D6] transition-colors text-white"
            >
              <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-[#E5E5EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#6B7280]">
          <p>
            © 2026 Linkos. All rights reserved.
          </p>
          <p className="flex items-center gap-1">
            Made with <Heart className="w-3.5 h-3.5 text-[#FF3B30] fill-[#FF3B30]" aria-hidden="true" /> in India
          </p>
        </div>
      </div>
    </footer>
  );
};
