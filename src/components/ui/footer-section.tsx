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
    label: 'Company',
    links: [
      { title: 'About Us', href: '/about' },
      { title: 'Announcements', href: '/announcements' },
      { title: 'Privacy Policy', href: '/legal' },
      { title: 'Terms of Service', href: '/legal' },
    ],
  },
  {
    label: 'Resources',
    links: [
      { title: 'Guides', href: '/resources/guides' },
      { title: 'Business Tips', href: '/resources/business-tips' },
      { title: 'Help Center', href: '/help' },
      { title: 'Contact Support', href: '/help/contact' },
    ],
  },
  {
    label: 'Social Links',
    links: [
      { title: 'Facebook', href: 'https://facebook.com', external: true, icon: FacebookIcon },
      { title: 'Instagram', href: 'https://instagram.com', external: true, icon: InstagramIcon },
      { title: 'YouTube', href: 'https://youtube.com', external: true, icon: YoutubeIcon },
      { title: 'LinkedIn', href: 'https://linkedin.com', external: true, icon: LinkedinIcon },
    ],
  },
];

interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  return (
    <div className={`w-full px-3 sm:px-6 pt-4 pb-6 bg-transparent ${className}`}>
      <footer className="relative w-full max-w-6xl mx-auto flex flex-col items-center justify-center rounded-t-[2rem] md:rounded-t-[3rem] rounded-b-2xl border border-[#E5E5EA] bg-white bg-[radial-gradient(40%_140px_at_50%_0%,rgba(0,122,255,0.08),transparent)] px-6 sm:px-10 py-12 lg:py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="bg-[#007AFF]/30 absolute top-0 right-1/2 left-1/2 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[2px]"
        />

        <div className="grid w-full gap-10 xl:grid-cols-3 xl:gap-8">
          <AnimatedContainer className="space-y-4">
            <Link to="/" aria-label="Linkos Home" className="inline-block">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
            <p className="text-[14px] leading-[1.55] text-[#6B7280] max-w-xs">
              Fast, mobile-first storefronts, live menus, WhatsApp ordering, and counter QR standees for local businesses.
            </p>
            <p className="text-[13px] text-[#6B7280] pt-2">
              © {new Date().getFullYear()} Linkos. All rights reserved.
            </p>
          </AnimatedContainer>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 xl:col-span-2">
            {footerLinks.map((section, index) => (
              <AnimatedContainer key={section.label} delay={0.08 + index * 0.08}>
                <div>
                  <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-[#111827]">
                    {section.label}
                  </h3>
                  <ul className="text-[#6B7280] mt-4 space-y-2.5 text-[14px]">
                    {section.links.map((link) => (
                      <li key={link.title}>
                        {link.external ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#111827] inline-flex items-center gap-2 transition-colors duration-200"
                          >
                            {link.icon && <link.icon className="size-4 shrink-0" />}
                            <span>{link.title}</span>
                          </a>
                        ) : (
                          <Link
                            to={link.href}
                            className="hover:text-[#111827] inline-flex items-center gap-2 transition-colors duration-200"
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
