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
    <div className={`w-full px-3 sm:px-6 pt-4 pb-6 bg-transparent ${className}`}>
      <footer className="ios-glass-card relative w-full max-w-6xl mx-auto flex flex-col items-center justify-center !rounded-t-[2rem] md:!rounded-t-[3rem] !rounded-b-2xl px-6 sm:px-10 py-12 lg:py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="bg-[#007AFF]/35 absolute top-0 right-1/2 left-1/2 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[2px]"
        />

        <div className="grid w-full gap-10 xl:grid-cols-3 xl:gap-8">
          <AnimatedContainer className="space-y-4">
            <Link to="/" aria-label="Linkos Home" className="inline-block">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
            <p className="text-[14px] leading-[1.55] text-[#6B7280] dark:text-[#98989D] max-w-xs">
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
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/75 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.1] text-[#6B7280] dark:text-[#98989D] hover:text-[#111827] dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.12] transition-colors duration-200"
                  >
                    {social.icon && <social.icon className="size-4 shrink-0" />}
                  </a>
                ))}
              </div>
            )}
            <p className="text-[13px] text-[#6B7280] dark:text-[#71717A] pt-2">
              © {new Date().getFullYear()} Linkos. All rights reserved.
            </p>
          </AnimatedContainer>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 xl:col-span-2">
            {footerLinks.map((section, index) => (
              <AnimatedContainer key={section.label} delay={0.08 + index * 0.08}>
                <div>
                  <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-[#111827] dark:text-white">
                    {section.label}
                  </h3>
                  <ul className="text-[#6B7280] dark:text-[#98989D] mt-4 space-y-2.5 text-[14px]">
                    {section.links.map((link) => (
                      <li key={link.title}>
                        {link.external ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#111827] dark:hover:text-white inline-flex items-center gap-2 transition-colors duration-200"
                          >
                            {link.icon && <link.icon className="size-4 shrink-0" />}
                            <span>{link.title}</span>
                          </a>
                        ) : (
                          <Link
                            to={link.href}
                            className="hover:text-[#111827] dark:hover:text-white inline-flex items-center gap-2 transition-colors duration-200"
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
      </footer>
    </div>
  );
}

type ViewAnimationProps = {
  delay?: number;
  className?: ComponentProps<typeof motion.div>['className'];
  children: ReactNode;
};

function AnimatedContainer({ className, delay = 0.1, children }: ViewAnimationProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ filter: 'blur(4px)', translateY: -8, opacity: 0 }}
      whileInView={{
        filter: 'blur(0px)',
        translateY: 0,
        opacity: 1,
        transitionEnd: { filter: 'none' },
      }}
      viewport={{ once: false, amount: 0.15 }}
      transition={{ delay, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default Footer;
