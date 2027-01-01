import React from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from 'lucide-react';
import { LinkOsLogo } from '../common/LinkOsLogo';
import { toSafeExternalUrl } from '../../lib/safeUrl';

interface FooterLink {
  title: string;
  href: string;
  external?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}

interface FooterSection {
  label: string;
  links: FooterLink[];
}

const viteEnv =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? ((import.meta as { env?: Record<string, string | undefined> }).env as Record<string, string | undefined>)
    : {};

const configuredSocialLinks: FooterLink[] = [
  { title: 'Facebook', raw: viteEnv.VITE_SOCIAL_FACEBOOK_URL, icon: FacebookIcon },
  { title: 'Instagram', raw: viteEnv.VITE_SOCIAL_INSTAGRAM_URL, icon: InstagramIcon },
  { title: 'YouTube', raw: viteEnv.VITE_SOCIAL_YOUTUBE_URL, icon: YoutubeIcon },
  { title: 'LinkedIn', raw: viteEnv.VITE_SOCIAL_LINKEDIN_URL, icon: LinkedinIcon },
]
  .map((item) => {
    const safeHref = item.raw ? toSafeExternalUrl(item.raw) : null;
    if (!safeHref) return null;
    return { title: item.title, href: safeHref, external: true, icon: item.icon } as FooterLink;
  })
  .filter((item): item is FooterLink => item !== null);

const footerLinks: FooterSection[] = [
  {
    label: 'Product',
    links: [
      { title: 'Features', href: '/features' },
      { title: 'Templates', href: '/templates' },
      { title: 'Pricing', href: '/pricing' },
      { title: 'Interactive Studio', href: '/studio' },
    ],
  },
  {
    label: 'Resources',
    links: [
      { title: 'All Resources', href: '/resources' },
      { title: 'Guides', href: '/resources/guides' },
      { title: 'Business Tips', href: '/resources/business-tips' },
      { title: 'Announcements', href: '/announcements' },
    ],
  },
  {
    label: 'Support',
    links: [
      { title: 'Help Center', href: '/help' },
      { title: 'Contact Support', href: '/help/contact' },
      { title: 'Support Tickets', href: '/help/tickets' },
      { title: 'Share Feedback', href: '/help/feedback' },
    ],
  },
  {
    label: 'Company',
    links: [
      { title: 'About Us', href: '/about' },
      { title: 'Privacy Policy', href: '/legal?policy=privacy' },
      { title: 'Terms of Service', href: '/legal?policy=terms' },
      { title: 'Delete Account', href: '/delete-account' },
    ],
  },
];

interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  return (
    <footer
      className={`w-full border-t border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7] dark:bg-[#0A0A0C] ${className}`}
    >
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
        <div className="grid w-full gap-10 xl:grid-cols-3 xl:gap-8">
          <AnimatedContainer className="space-y-4">
            <Link to="/" aria-label="Linkos Home" className="inline-block">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
            <p className="text-[14px] leading-[1.55] text-[#6E6E73] dark:text-[#86868B] max-w-xs">
              Fast, mobile-first storefronts, live menus, WhatsApp ordering, and counter QR standees for local businesses.
            </p>
            {configuredSocialLinks.length > 0 && (
              <div className="flex items-center gap-2 pt-1" aria-label="Official social links">
                {configuredSocialLinks.map((social) => (
                  <a
                    key={social.title}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.title}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-white transition-colors duration-200"
                  >
                    {social.icon && <social.icon className="size-4 shrink-0" />}
                  </a>
                ))}
              </div>
            )}
            <p className="text-[12.5px] text-[#6E6E73] dark:text-[#86868B] pt-2">
              © {new Date().getFullYear()} Linkos. All rights reserved.
            </p>
          </AnimatedContainer>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 xl:col-span-2">
            {footerLinks.map((section, index) => (
              <AnimatedContainer key={section.label} delay={0.04 + index * 0.04}>
                <div>
                  <h3 className="text-[12.5px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {section.label}
                  </h3>
                  <ul className="text-[#6E6E73] dark:text-[#86868B] mt-3.5 space-y-2.5 text-[13.5px]">
                    {section.links.map((link) => (
                      <li key={link.title}>
                        {link.external ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#1D1D1F] dark:hover:text-white inline-flex items-center gap-2 transition-colors duration-150"
                          >
                            {link.icon && <link.icon className="size-4 shrink-0" />}
                            <span>{link.title}</span>
                          </a>
                        ) : (
                          <Link
                            to={link.href}
                            className="hover:text-[#1D1D1F] dark:hover:text-white inline-flex items-center gap-2 transition-colors duration-150"
                          >
                            {link.icon && <link.icon className="size-4 shrink-0" />}
                            <span>{link.title}</span>
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </AnimatedContainer>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

type ViewAnimationProps = {
  delay?: number;
  className?: ComponentProps<typeof motion.div>['className'];
  children: ReactNode;
};

function AnimatedContainer({ className, delay = 0.05, children }: ViewAnimationProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ translateY: 10, opacity: 0 }}
      whileInView={{ translateY: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ delay, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default Footer;
