import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cookie,
  Copy,
  Copyright,
  CreditCard,
  FileText,
  Image,
  Link2,
  Lock,
  Mail,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { Footer } from '../components/ui/footer-section';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 34 };

type PolicyGroup = 'core' | 'standards';

interface PolicySection {
  id: string;
  number: string;
  title: string;
  body: string;
}

interface Policy {
  id: string;
  group: PolicyGroup;
  label: string;
  shortLabel: string;
  version: string;
  updatedAt: string;
  readTime: string;
  icon: React.ElementType;
  color: IosIconColor;
  intro: string;
  summaryPoints: string[];
  sections: PolicySection[];
}

const POLICIES: Policy[] = [
  {
    id: 'terms',
    group: 'core',
    label: 'Terms of Service',
    shortLabel: 'Terms',
    version: 'v2.4',
    updatedAt: 'Sep 24, 2026',
    readTime: '3 min read',
    icon: FileText,
    color: 'blue',
    intro:
      'These Terms of Service ("Terms") govern your access to and use of Linkos, including our storefront builder, industry templates, counter QR tools, custom domain routing, and related services. By creating an account or publishing a page, you agree to these Terms.',
    summaryPoints: [
      'You keep full ownership of every menu item, photo, logo, and business listing you publish.',
      'Use Linkos for genuine businesses and services—no impersonation, spam, or unlawful goods.',
      'We provide advance notice for material updates and clear appeals if an account is flagged.',
    ],
    sections: [
      {
        id: 'using-linkos',
        number: '01',
        title: 'Using Linkos & Account Eligibility',
        body: 'You must be at least 13 years old (or the minimum legal age in your region) to create a Linkos account. You agree to provide accurate contact and business details, keep your login credentials confidential, and notify us promptly if you suspect unauthorized access to your workspace.',
      },
      {
        id: 'your-content',
        number: '02',
        title: 'Your Content & Storefront Ownership',
        body: 'You retain 100% ownership of the menus, product catalogs, photography, pricing, and brand assets you upload to Linkos. You grant Linkos a limited, worldwide license strictly to host, display, optimize, and deliver your published pages and QR links to your customers.',
      },
      {
        id: 'customer-orders',
        number: '03',
        title: 'Direct WhatsApp Orders & Merchant Fulfillment',
        body: 'Linkos routes customer inquiries, cart summaries, and appointment requests directly to your chosen WhatsApp number, phone line, or UPI handle with zero marketplace commission. You are solely responsible for fulfilling orders, honoring listed prices, and handling customer service for your business.',
      },
      {
        id: 'acceptable-use',
        number: '04',
        title: 'Acceptable Use & Platform Integrity',
        body: 'You agree not to use Linkos for any illegal, fraudulent, harmful, or abusive activities—including spam, phishing, malware distribution, deceptive pricing, hate speech, or infringement of third-party intellectual property rights.',
      },
      {
        id: 'suspension',
        number: '05',
        title: 'Account Suspension & Appeals',
        body: 'We may pause, unpublish, or suspend storefronts that violate these Terms or put customers at risk. Whenever legally permitted, we notify the account owner by email and provide a clear appeal path through our Merchant Support team.',
      },
      {
        id: 'changes',
        number: '06',
        title: 'Updates to These Terms',
        body: 'As Linkos launches new tools and regional features, we may revise these Terms. Material updates will be reflected in the revision date above and communicated via email or dashboard notice. Continued use of Linkos after an update constitutes acceptance of the revised Terms.',
      },
    ],
  },
  {
    id: 'privacy',
    group: 'core',
    label: 'Privacy Policy',
    shortLabel: 'Privacy',
    version: 'v2.4',
    updatedAt: 'Sep 24, 2026',
    readTime: '3 min read',
    icon: ShieldCheck,
    color: 'green',
    intro:
      'Your trust is foundational to Linkos. This Privacy Policy explains clearly what information we collect when you build and share storefronts, how we protect it, and the direct controls you have over your data.',
    summaryPoints: [
      'We never sell your personal information or merchant customer lists to advertisers or data brokers.',
      'Storefront analytics measure visits, WhatsApp taps, and QR scans without invasive ad trackers.',
      'Export a copy of your data or permanently delete your account and pages at any time.',
    ],
    sections: [
      {
        id: 'information-collected',
        number: '01',
        title: 'Information We Collect',
        body: 'We collect the information you actively provide when creating an account or storefront—such as your name, email address, business name, phone/WhatsApp number, location, and uploaded media—as well as privacy-friendly aggregate metrics like page views, button clicks, and counter QR scans.',
      },
      {
        id: 'how-we-use',
        number: '02',
        title: 'How We Use Your Information',
        body: 'We use your data strictly to host and deliver your storefront, display real-time traffic analytics in your dashboard, verify custom domains, process subscription billing, prevent abuse, and send essential account or security notifications.',
      },
      {
        id: 'data-sharing',
        number: '03',
        title: 'Zero Data Selling & Trusted Sub-Processors',
        body: 'Linkos does not sell, rent, or trade your personal information. Data is shared only with vetted infrastructure partners strictly required to operate the service—such as cloud hosting, authentication, database storage, and payment processing—under binding confidentiality agreements.',
      },
      {
        id: 'security-storage',
        number: '04',
        title: 'Security & Isolated Workspaces',
        body: 'All traffic to Linkos and merchant storefronts is encrypted in transit via HTTPS/TLS. Merchant workspaces are logically isolated with role-based access checks so your customer records, orders, and media remain accessible only to authorized team members.',
      },
      {
        id: 'your-rights',
        number: '05',
        title: 'Your Privacy Controls & Rights',
        body: 'You may update your business details at any time from your dashboard, request a portable copy of your account data, or ask us to permanently delete your account and associated storefronts by visiting Account Settings or contacting our support desk.',
      },
    ],
  },
  {
    id: 'payments',
    group: 'core',
    label: 'Payments & Refunds',
    shortLabel: 'Billing',
    version: 'v2.1',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: CreditCard,
    color: 'green',
    intro:
      'Linkos keeps billing straightforward with a generous Free forever plan and transparent paid upgrades. This policy explains how subscriptions, renewals, cancellations, and refunds work.',
    summaryPoints: [
      'Start on our Free forever plan with zero credit card required and zero order commissions.',
      'Cancel any paid plan in one click from Account Settings—no lock-ins or hidden exit fees.',
      'Request a refund review within 14 days of any renewal or first-time paid charge.',
    ],
    sections: [
      {
        id: 'billing-cycles',
        number: '01',
        title: 'Subscriptions & Automatic Renewal',
        body: 'Paid Linkos plans renew automatically at the end of each monthly or annual billing period until cancelled. You can downgrade or cancel anytime from Dashboard → Settings, and your paid features remain active through the end of the current paid period.',
      },
      {
        id: 'refund-window',
        number: '02',
        title: '14-Day Fair Refund Policy',
        body: 'If a paid upgrade does not meet your expectations or you were billed unexpectedly after forgetting to cancel, contact our support team within 14 days of the charge and we will promptly review and process eligible refunds back to your original payment method.',
      },
      {
        id: 'failed-payments',
        number: '03',
        title: 'Failed Payments & Graceful Downgrade',
        body: 'If a renewal charge fails, we notify you via email and give you a grace window to update your payment method. Your storefront stays online, and if unresolved, the account smoothly transitions to the Free plan without erasing your saved content.',
      },
    ],
  },
  {
    id: 'community',
    group: 'standards',
    label: 'Community Guidelines',
    shortLabel: 'Community',
    version: 'v2.0',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: Users,
    color: 'teal',
    intro:
      'Our community guidelines keep Linkos trustworthy for local customers and shop owners alike. Every public page, review, and interaction on the platform must follow these standards.',
    summaryPoints: [
      'Represent your shop, prices, and hours honestly so local customers can trust every visit.',
      'Treat customers, reviewers, and fellow merchants with respect—zero harassment tolerated.',
      'Only list legal products and legitimate local services.',
    ],
    sections: [
      {
        id: 'be-honest',
        number: '01',
        title: 'Authentic Business Representation',
        body: 'Represent your business, address, hours, and pricing accurately. Do not impersonate other people, local shops, official institutions, or trademarks you are not authorized to represent.',
      },
      {
        id: 'be-respectful',
        number: '02',
        title: 'Respectful Interactions',
        body: 'Harassment, hate speech, threats, doxxing, or abusive behavior directed at customers, visitors, or support staff is strictly prohibited across all Linkos pages and messaging workflows.',
      },
      {
        id: 'keep-it-legal',
        number: '03',
        title: 'Lawful Goods & Services',
        body: 'Pages promoting illegal products, regulated contraband, fraudulent schemes, or deceptive financial offers are prohibited and may result in immediate removal.',
      },
    ],
  },
  {
    id: 'acceptable-use',
    group: 'standards',
    label: 'Acceptable Use Policy',
    shortLabel: 'Acceptable Use',
    version: 'v2.0',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: Ban,
    color: 'red',
    intro:
      'This Acceptable Use Policy outlines technical and behavioral activities that are strictly prohibited on Linkos to protect platform uptime and customer safety.',
    summaryPoints: [
      'Zero tolerance for phishing pages, fake checkout links, malware, or credential harvesting.',
      'No automated scraping, denial-of-service attempts, or unauthorized probing of platform APIs.',
      'Severe violations lead to immediate suspension and, where required, authority reporting.',
    ],
    sections: [
      {
        id: 'prohibited-activities',
        number: '01',
        title: 'Prohibited Security & Fraud Activities',
        body: 'Do not use Linkos to host phishing pages, impersonate banking or payment portals, distribute malware, send unsolicited bulk spam, or attempt unauthorized access to other merchants’ accounts or systems.',
      },
      {
        id: 'fair-resource-use',
        number: '02',
        title: 'Fair Infrastructure & Bandwidth Use',
        body: 'Do not place unreasonable or abusive load on Linkos infrastructure—including automated bulk scraping, hotlinking non-storefront files, or attempting to bypass plan rate limits.',
      },
      {
        id: 'enforcement',
        number: '03',
        title: 'Enforcement & Protection',
        body: 'Violations may result in immediate content removal, custom domain revocation, account suspension, or reporting to relevant cybersecurity and law enforcement authorities.',
      },
    ],
  },
  {
    id: 'content',
    group: 'standards',
    label: 'Content Policy',
    shortLabel: 'Content',
    version: 'v1.9',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: Image,
    color: 'purple',
    intro:
      'Clear rules for photography, logos, menus, and promotional media published on your Linkos storefronts.',
    summaryPoints: [
      'Only upload photos, logos, and copy you own or have licensed permission to publish.',
      'Explicit adult material, graphic violence, and exploitative content are strictly banned.',
      'Keep listed menu prices, descriptions, and availability accurate for walk-in and online buyers.',
    ],
    sections: [
      {
        id: 'media-ownership',
        number: '01',
        title: 'Media Ownership & Licensing',
        body: 'You must own or hold valid rights to display every product photograph, logo, banner, and text description published on your Linkos storefront.',
      },
      {
        id: 'restricted-content',
        number: '02',
        title: 'Restricted & Prohibited Media',
        body: 'Adult or sexually explicit content, graphic violence, self-harm promotion, and any content that exploits or endangers minors are strictly prohibited.',
      },
      {
        id: 'listing-accuracy',
        number: '03',
        title: 'Pricing & Listing Accuracy',
        body: 'Product prices, service packages, store hours, and promotional notices published on your page must be kept reasonably accurate and non-misleading.',
      },
    ],
  },
  {
    id: 'dmca',
    group: 'standards',
    label: 'DMCA & Copyright',
    shortLabel: 'DMCA',
    version: 'v1.8',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: Copyright,
    color: 'indigo',
    intro:
      'Linkos respects the intellectual property of photographers, designers, and businesses. Here is how to report suspected copyright infringement or submit a counter-notice.',
    summaryPoints: [
      'Report unauthorized use of your photos, logos, or copy with the exact Linkos page URL.',
      'Valid notices are reviewed promptly, and infringing media is removed swiftly.',
      'Storefront owners may file a good-faith counter-notice if content was removed in error.',
    ],
    sections: [
      {
        id: 'filing-report',
        number: '01',
        title: 'Filing a Copyright Notice',
        body: 'If you believe content published on Linkos infringes your copyright, contact our support team with the exact storefront URL, a clear description of the copyrighted work, proof of ownership, and your contact information.',
      },
      {
        id: 'our-response',
        number: '02',
        title: 'Review & Removal Process',
        body: 'We review complete notices promptly, remove or disable access to confirmed infringing media, and notify the affected storefront owner with details of the report.',
      },
      {
        id: 'counter-notice',
        number: '03',
        title: 'Submitting a Counter-Notice',
        body: 'If you believe material was removed due to mistake or misidentification, you may submit a formal counter-notice through our support desk explaining your right to use the content.',
      },
    ],
  },
  {
    id: 'cookies',
    group: 'standards',
    label: 'Cookies Policy',
    shortLabel: 'Cookies',
    version: 'v2.0',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: Cookie,
    color: 'orange',
    intro:
      'How Linkos uses lightweight cookies and local browser storage to keep your workspace fast, secure, and free of ad tracking.',
    summaryPoints: [
      'Essential cookies keep you securely signed in and preserve editor drafts cleanly.',
      'Zero third-party advertising pixels or cross-site behavioral tracking cookies.',
      'Control or clear cookies anytime directly from your browser preferences.',
    ],
    sections: [
      {
        id: 'essential-cookies',
        number: '01',
        title: 'Essential Session & Preference Storage',
        body: 'We use strictly necessary cookies and local storage tokens to keep you authenticated, protect forms against CSRF attacks, and remember interface preferences like active storefront selections.',
      },
      {
        id: 'privacy-analytics',
        number: '02',
        title: 'Privacy-First Storefront Analytics',
        body: 'Linkos measures storefront visits, WhatsApp clicks, and QR scans using aggregate, privacy-respecting telemetry. We do not drop third-party ad network trackers on merchant pages.',
      },
      {
        id: 'managing-cookies',
        number: '03',
        title: 'Managing Browser Cookies',
        body: 'You can clear or restrict cookies anytime through your browser settings. Please note that disabling essential session cookies will prevent signing into your merchant dashboard.',
      },
    ],
  },
  {
    id: 'data-deletion',
    group: 'standards',
    label: 'Data Deletion',
    shortLabel: 'Deletion',
    version: 'v2.0',
    updatedAt: 'Sep 24, 2026',
    readTime: '2 min read',
    icon: Trash2,
    color: 'gray',
    intro:
      'Clear, transparent steps for permanently deleting your Linkos account, public storefronts, uploaded media, and personal records.',
    summaryPoints: [
      'Deleting your account immediately unpublishes all public Linkos pages and QR links.',
      'All account records, websites, catalogs, and data are permanently purged from our servers within 7 days.',
      'You can cancel your deletion request anytime during the 7-day grace window before permanent removal.',
    ],
    sections: [
      {
        id: 'deleting-account',
        number: '01',
        title: 'Requesting Permanent Account Deletion',
        body: 'You can apply for permanent account deletion anytime from the Delete Account page or Dashboard → Settings. Once confirmed, your profile, storefronts, product catalogs, orders, analytics, and stored records are scheduled for permanent deletion from our servers within 7 days.',
      },
      {
        id: 'immediate-unpublish',
        number: '02',
        title: 'Immediate Unpublishing & 7-Day Grace Period',
        body: 'As soon as your deletion request is submitted, all public storefront URLs and QR destinations linked to your account are taken offline immediately. If you change your mind within the 7-day window, you can cancel the request to restore your account before permanent erasure.',
      },
      {
        id: 'legal-retention',
        number: '03',
        title: 'Permanent Server Purge & Legal Retention',
        body: 'Once the 7-day window completes, all account and business data is permanently purged from our active servers and cannot be recovered. Minimal transaction invoices or security audit records may be retained strictly as required by tax, accounting, or anti-fraud regulations.',
      },
    ],
  },
];

const CORE_POLICIES = POLICIES.filter((p) => p.group === 'core');
const STANDARD_POLICIES = POLICIES.filter((p) => p.group === 'standards');

const QUICK_SEARCH_TERMS = ['refund', 'WhatsApp', 'delete', 'cookies', 'copyright'];

const TRUST_PILLARS: {
  icon: React.ElementType;
  color: IosIconColor;
  title: string;
  detail: string;
}[] = [
  {
    icon: Lock,
    color: 'blue',
    title: '100% content ownership',
    detail: 'Every menu, catalog photo, and brand asset remains exclusively yours.',
  },
  {
    icon: ShieldCheck,
    color: 'green',
    title: 'Zero personal data sold',
    detail: 'No ad trackers, no data brokers, and isolated per-shop workspaces.',
  },
  {
    icon: RefreshCw,
    color: 'teal',
    title: '14-day fair refund window',
    detail: 'Transparent subscriptions with one-click cancellation anytime.',
  },
];

const BANNER_CLASS_BY_COLOR: Partial<Record<IosIconColor, string>> = {
  blue: 'ios-legal-banner--blue',
  green: 'ios-legal-banner--green',
  teal: 'ios-legal-banner--teal',
  red: 'ios-legal-banner--red',
  purple: 'ios-legal-banner--purple',
  indigo: 'ios-legal-banner--indigo',
  orange: 'ios-legal-banner--orange',
  gray: 'ios-legal-banner--gray',
};

export const LegalPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const shouldReduceMotion = useReducedMotion();

  const resolvePolicyParam = useCallback(() => {
    const param = searchParams.get('policy') || searchParams.get('tab');
    if (param && POLICIES.some((p) => p.id === param)) return param;
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashId = window.location.hash.replace('#', '');
      if (POLICIES.some((p) => p.id === hashId)) return hashId;
    }
    return POLICIES[0].id;
  }, [searchParams]);

  const [activeId, setActiveId] = useState<string>(() => resolvePolicyParam());
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const mobileRailRef = useRef<HTMLDivElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const railThumbRef = useRef<HTMLDivElement>(null);
  const railRafRef = useRef<number | null>(null);
  const mobileTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [railEdges, setRailEdges] = useState({ canLeft: false, canRight: true });

  // Zero-re-render GPU update for scroll progress thumb; only flips React state when edge arrows appear/disappear
  const syncMobileRailScroll = useCallback(() => {
    if (railRafRef.current !== null) return;
    railRafRef.current = window.requestAnimationFrame(() => {
      railRafRef.current = null;
      const el = mobileRailRef.current;
      if (!el) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const left = el.scrollLeft;
      const nextCanLeft = left > 6;
      const nextCanRight = maxScroll - left > 6;

      setRailEdges((prev) =>
        prev.canLeft === nextCanLeft && prev.canRight === nextCanRight
          ? prev
          : { canLeft: nextCanLeft, canRight: nextCanRight }
      );

      const thumb = railThumbRef.current;
      const track = railTrackRef.current;
      if (thumb && track) {
        const ratio = el.scrollWidth > 0 ? Math.max(0.22, Math.min(1, el.clientWidth / el.scrollWidth)) : 1;
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, left / maxScroll)) : 0;
        const trackWidth = track.clientWidth;
        const thumbWidth = Math.max(24, trackWidth * ratio);
        const travel = Math.max(0, trackWidth - thumbWidth);
        thumb.style.width = `${thumbWidth}px`;
        thumb.style.transform = `translate3d(${progress * travel}px, 0, 0)`;
      }
    });
  }, []);

  useEffect(() => {
    syncMobileRailScroll();
    window.addEventListener('resize', syncMobileRailScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', syncMobileRailScroll);
      if (railRafRef.current !== null) {
        window.cancelAnimationFrame(railRafRef.current);
      }
    };
  }, [syncMobileRailScroll]);

  // Smoothly center the active policy tab horizontally WITHOUT triggering vertical page scroll jitter
  useEffect(() => {
    const rail = mobileRailRef.current;
    const btn = mobileTabRefs.current[activeId];
    if (rail && btn) {
      const targetLeft = Math.max(
        0,
        Math.min(
          rail.scrollWidth - rail.clientWidth,
          btn.offsetLeft - (rail.clientWidth - btn.offsetWidth) / 2
        )
      );
      rail.scrollTo({
        left: targetLeft,
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
      });
    }
  }, [activeId, shouldReduceMotion]);

  const scrollMobileRailBy = (delta: number) => {
    const el = mobileRailRef.current;
    if (!el) return;
    el.scrollBy({
      left: delta,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  // Sync only when external navigation changes the query string (e.g. clicking Privacy Policy in Footer)
  useEffect(() => {
    const param = searchParams.get('policy') || searchParams.get('tab');
    if (param && POLICIES.some((p) => p.id === param)) {
      setActiveId(param);
      setSearchQuery('');
    }
  }, [searchParams]);

  const activeIndex = Math.max(
    0,
    POLICIES.findIndex((p) => p.id === activeId)
  );
  const active = POLICIES[activeIndex] ?? POLICIES[0];
  const prevPolicy = activeIndex > 0 ? POLICIES[activeIndex - 1] : null;
  const nextPolicy = activeIndex < POLICIES.length - 1 ? POLICIES[activeIndex + 1] : null;

  const handleSelectPolicy = useCallback((id: string) => {
    setActiveId(id);
    setSearchQuery('');
    // Update URL silently without triggering a full React Router reconciliation cycle
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('policy', id);
      url.hash = '';
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    }
  }, []);

  const handleCopyUrl = (sectionId?: string) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('policy', active.id);
    url.hash = sectionId ? sectionId : '';
    const key = sectionId ?? 'doc';
    navigator.clipboard?.writeText(url.toString()).catch(() => undefined);
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const scrollToClause = (clauseId: string) => {
    const el = document.getElementById(`clause-${clauseId}`);
    if (el) {
      el.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return POLICIES.flatMap((policy) => {
      const matches: { policy: Policy; section?: PolicySection; snippet: string }[] = [];
      if (
        policy.label.toLowerCase().includes(q) ||
        policy.intro.toLowerCase().includes(q)
      ) {
        matches.push({ policy, snippet: policy.intro });
      }
      policy.sections.forEach((sec) => {
        if (
          sec.title.toLowerCase().includes(q) ||
          sec.body.toLowerCase().includes(q)
        ) {
          matches.push({ policy, section: sec, snippet: sec.body });
        }
      });
      return matches;
    });
  }, [searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const activeBannerClass = BANNER_CLASS_BY_COLOR[active.color] ?? 'ios-legal-banner--blue';

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] overflow-x-clip pb-20 md:pb-0">
      <SeoHead
        title={`${active.label} — Linkos Legal & Trust Center`}
        description="Read Linkos Terms of Service, Privacy Policy, Refund Policy, and Platform Guidelines in plain English."
      />
      <ScrollProgressBar />
      <PublicNavbar />

      {/* ══════════════════════════════════════════════════════════════════
          TOP EDITORIAL LEGAL & TRUST HEADER
         ══════════════════════════════════════════════════════════════════ */}
      <section className="bg-white border-b border-[#E5E5EA]">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-10 lg:pt-9 lg:pb-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[13px] text-[#6B7280]"
          >
            <Link to="/" className="text-[#007AFF] hover:underline font-medium">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#C7C7CC]" />
            <span className="text-[#1C1C1E] font-medium">Legal &amp; Trust Center</span>
          </nav>

          <div className="mt-5 grid lg:grid-cols-12 gap-6 lg:gap-10 items-end">
            <div className="lg:col-span-7">
              <p className="text-[12.5px] font-medium text-[#6B7280] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[#007AFF] font-semibold">Legal &amp; Trust Center</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{POLICIES.length} published policies</span>
                <span aria-hidden="true">·</span>
                <span>Updated Sep 24, 2026</span>
              </p>
              <h1 className="mt-2.5 text-[30px] sm:text-[42px] font-bold tracking-[-0.034em] leading-[1.06] text-[#111827] text-balance">
                Terms, Privacy &amp; Platform Policies
              </h1>
              <p className="mt-3 max-w-xl text-[15px] sm:text-[15.5px] leading-[1.58] text-[#3C3C43] text-pretty">
                Written to be understood, not hidden in fine print. Review our agreements, plain-English summaries, and data protection standards in one place.
              </p>
            </div>

            {/* Sculpted Instant Search + One-Tap Quick Keyword Suggestions */}
            <div className="lg:col-span-5">
              <label htmlFor="legal-search" className="sr-only">
                Search across all Linkos legal policies
              </label>
              <div className="ios-glass-card !rounded-2xl p-1.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#007AFF]" />
                  <input
                    id="legal-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search terms, privacy, refund, cookies..."
                    className="w-full h-11 rounded-xl border border-transparent bg-white/80 pl-10 pr-9 text-[14px] text-[#111827] placeholder:text-[#8E8E93] focus:outline-none"
                  />
                  {isSearching && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear policy search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8E8E93] hover:text-[#111827] transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#6B7280]">
                {isSearching ? (
                  <span className="font-medium text-[#007AFF] tabular-nums">
                    {searchResults.length} matching clause{searchResults.length === 1 ? '' : 's'} found
                  </span>
                ) : (
                  <>
                    <span>Quick search:</span>
                    {QUICK_SEARCH_TERMS.map((term, idx) => (
                      <React.Fragment key={term}>
                        <button
                          type="button"
                          onClick={() => setSearchQuery(term)}
                          className="font-medium text-[#1C1C1E] hover:text-[#007AFF] underline decoration-[#C7C7CC] underline-offset-2 transition-colors"
                        >
                          {term}
                        </button>
                        {idx < QUICK_SEARCH_TERMS.length - 1 && (
                          <span aria-hidden="true" className="text-[#C7C7CC]">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 3-Column Sculpted Apple iOS Glass Trust Pillars */}
          <div className="mt-8 grid sm:grid-cols-3 gap-3.5 lg:gap-4">
            {TRUST_PILLARS.map(({ icon, color, title, detail }) => (
              <div
                key={title}
                className="ios-glass-card !rounded-[18px] px-4 py-3.5 flex items-start gap-3"
              >
                <div className="shrink-0 mt-0.5">
                  <IosIcon icon={icon} color={color} size="compact" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold tracking-[-0.012em] text-[#111827]">
                    {title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.45]">
                    {detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          MAIN LEGAL READING WORKSPACE (Sticky Directory + Editorial Document)
         ══════════════════════════════════════════════════════════════════ */}
      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-7 lg:py-12">
        {/* Sticky Mobile Frosted Policy Switcher Dock — 120fps Zero-Jank Scroll */}
        <div className="lg:hidden sticky top-[66px] z-30 -mx-4 px-4 py-2.5 mb-5">
          {/* Header cue row: active policy counter + lightweight swipe hint */}
          <div className="mb-1.5 px-1 flex items-center justify-between gap-2 text-[11.5px]">
            <span className="font-semibold text-[#3C3C43] tabular-nums">
              Policies{' '}
              <span className="font-mono text-[#007AFF]">
                {String(activeIndex + 1).padStart(2, '0')} / {String(POLICIES.length).padStart(2, '0')}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#007AFF]">
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Swipe left &amp; right</span>
            </span>
          </div>

          {/* Rail with clickable Left / Right edge fade scroll buttons */}
          <div className="ios-glass-popover relative rounded-2xl p-1.5 overflow-hidden">
            {railEdges.canLeft && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 z-20 flex items-center pl-1.5 pr-7"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(246, 250, 255, 0.98) 0%, rgba(246, 250, 255, 0.84) 55%, transparent 100%)',
                }}
              >
                <button
                  type="button"
                  onClick={() => scrollMobileRailBy(-180)}
                  aria-label="Scroll policies left"
                  className="pointer-events-auto inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-white text-[#007AFF] shadow-[0_4px_12px_-3px_rgba(0,122,255,0.28)] active:scale-95 transition-transform"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}

            <div
              ref={mobileRailRef}
              onScroll={syncMobileRailScroll}
              role="tablist"
              aria-label="Select policy document"
              className="flex items-center gap-1 overflow-x-auto px-0.5 touch-pan-x [-webkit-overflow-scrolling:touch] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {POLICIES.map((p) => {
                const isSelected = p.id === active.id && !isSearching;
                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      mobileTabRefs.current[p.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectPolicy(p.id)}
                    className={`relative shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-200 ease-out active:scale-[0.97] ${
                      isSelected
                        ? 'ios-glass-active-pill text-white'
                        : 'text-[#3C3C43] hover:text-[#111827] hover:bg-white/55'
                    }`}
                  >
                    {isSelected ? (
                      <p.icon className="w-3.5 h-3.5 text-white shrink-0" strokeWidth={2.2} />
                    ) : (
                      <IosIcon icon={p.icon} color={p.color} size="micro" />
                    )}
                    <span>{p.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {railEdges.canRight && (
              <div
                className="pointer-events-none absolute inset-y-0 right-0 z-20 flex items-center pl-7 pr-1.5"
                style={{
                  background:
                    'linear-gradient(270deg, rgba(246, 250, 255, 0.98) 0%, rgba(246, 250, 255, 0.84) 55%, transparent 100%)',
                }}
              >
                <button
                  type="button"
                  onClick={() => scrollMobileRailBy(180)}
                  aria-label="Scroll policies right"
                  className="pointer-events-auto inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-white text-[#007AFF] shadow-[0_4px_12px_-3px_rgba(0,122,255,0.28)] active:scale-95 transition-transform"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Live GPU-Driven Horizontal Scroll Progress Track (Zero React Re-renders) */}
          <div className="mt-2 px-3" aria-hidden="true">
            <div
              ref={railTrackRef}
              className="relative h-1 w-full rounded-full bg-[#1C1C1E]/10 overflow-hidden"
            >
              <div
                ref={railThumbRef}
                className="absolute top-0 bottom-0 left-0 rounded-full bg-[#007AFF] will-change-transform"
                style={{ width: '35%', transform: 'translate3d(0px, 0, 0)' }}
              />
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-7 items-start">
          {/* ── Desktop Sticky Left Policy Directory ── */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 space-y-4">
            <div
              className="ios-glass-card !rounded-[24px] p-2.5"
              role="tablist"
              aria-label="Legal policy directory"
            >
              <p className="px-3 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                Core Agreements
              </p>
              <div className="space-y-0.5">
                {CORE_POLICIES.map((p) => {
                  const isSelected = p.id === active.id && !isSearching;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => handleSelectPolicy(p.id)}
                      className="group relative flex w-full items-center justify-between rounded-[14px] px-3 py-2.5 text-[13.5px] transition-colors"
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="legal-desktop-active"
                          transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
                          className="ios-glass-row-active absolute inset-0 rounded-[14px]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                        <IosIcon icon={p.icon} color={p.color} size="compact" />
                        <span
                          className={`truncate font-semibold ${
                            isSelected
                              ? 'text-[#007AFF]'
                              : 'text-[#1C1C1E] group-hover:text-[#111827]'
                          }`}
                        >
                          {p.label}
                        </span>
                      </span>
                      <span className="relative z-10 inline-flex items-center gap-1 shrink-0">
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isSelected ? 'text-[#007AFF]/80' : 'text-[#AEAEB2]'
                          }`}
                        >
                          {p.sections.length}
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 transition-transform ${
                            isSelected
                              ? 'text-[#007AFF] translate-x-0.5'
                              : 'text-[#C7C7CC] group-hover:text-[#8E8E93]'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="my-2.5 border-t border-[#1C1C1E]/8" />

              <p className="px-3 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                Platform Standards
              </p>
              <div className="space-y-0.5">
                {STANDARD_POLICIES.map((p) => {
                  const isSelected = p.id === active.id && !isSearching;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => handleSelectPolicy(p.id)}
                      className="group relative flex w-full items-center justify-between rounded-[14px] px-3 py-2 text-[13.5px] transition-colors"
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="legal-desktop-active"
                          transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
                          className="ios-glass-row-active absolute inset-0 rounded-[14px]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                        <IosIcon icon={p.icon} color={p.color} size="compact" />
                        <span
                          className={`truncate font-medium ${
                            isSelected
                              ? 'text-[#007AFF] font-semibold'
                              : 'text-[#3C3C43] group-hover:text-[#111827]'
                          }`}
                        >
                          {p.label}
                        </span>
                      </span>
                      <span className="relative z-10 inline-flex items-center gap-1 shrink-0">
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isSelected ? 'text-[#007AFF]/80' : 'text-[#AEAEB2]'
                          }`}
                        >
                          {p.sections.length}
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 transition-transform ${
                            isSelected
                              ? 'text-[#007AFF] translate-x-0.5'
                              : 'text-[#C7C7CC] group-hover:text-[#8E8E93]'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Legal & Privacy Contact Card */}
            <div className="ios-glass-card !rounded-[22px] p-4">
              <div className="flex items-start gap-3">
                <IosIcon icon={Mail} color="blue" size="compact" />
                <div>
                  <p className="text-[13.5px] font-semibold text-[#111827]">
                    Legal &amp; Privacy Desk
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#6B7280] leading-[1.5]">
                    Request a data export, report copyright issues, or ask our team about terms.
                  </p>
                  <Link
                    to="/help/contact"
                    className="mt-2.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007AFF] hover:underline"
                  >
                    Contact support
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* ── Main Reading Canvas OR Live Search Results (Permanently Mounted Glass Shell for Instant 60fps Swaps) ── */}
          <div className="lg:col-span-8 xl:col-span-9 min-w-0">
            <div className="ios-glass-stage-shell rounded-[28px] overflow-hidden">
              {isSearching ? (
                <motion.div
                  key="search-results"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                  className="p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#1C1C1E]/8">
                    <div>
                      <p className="text-[12px] font-semibold text-[#007AFF]">
                        Search Results
                      </p>
                      <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#111827]">
                        Matches for “{searchQuery.trim()}”
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="ios-glass-pill px-3.5 py-2 !rounded-xl text-[13px] font-semibold text-[#1C1C1E] hover:text-[#007AFF]"
                    >
                      Clear search
                    </button>
                  </div>

                  {searchResults.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-[16px] font-semibold text-[#111827]">
                        No clauses matched “{searchQuery.trim()}”
                      </p>
                      <p className="mt-1.5 text-[14px] text-[#6B7280] max-w-md mx-auto">
                        Try broader keywords like “refund”, “WhatsApp”, “delete”, “cookies”, or “copyright”, or contact our support desk directly.
                      </p>
                      <Link
                        to="/help/contact"
                        className="mt-5 bg-[#007AFF] text-white inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-semibold"
                      >
                        Ask Support Team
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-5 divide-y divide-[#1C1C1E]/8">
                      {searchResults.map((match, idx) => (
                        <div
                          key={`${match.policy.id}-${match.section?.id ?? 'intro'}-${idx}`}
                          className="py-4 first:pt-1 last:pb-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[12px] font-semibold text-[#007AFF]">
                              {match.policy.label}
                              {match.section ? ` · Clause ${match.section.number}` : ' · Overview'}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectPolicy(match.policy.id);
                                if (match.section) {
                                  window.setTimeout(() => scrollToClause(match.section!.id), 280);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007AFF] hover:underline"
                            >
                              Open document
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {match.section && (
                            <h3 className="mt-1 text-[15.5px] font-bold text-[#111827]">
                              {match.section.title}
                            </h3>
                          )}
                          <p className="mt-1 text-[14px] leading-[1.6] text-[#3C3C43]">
                            {match.snippet}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.article
                  key={active.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                  className="will-change-[opacity,transform]"
                >
                  {/* Policy-Tinted Frosted Keynote Document Banner */}
                  <div
                    className={`${activeBannerClass} px-5 py-6 sm:px-8 sm:py-7 border-b border-white/85`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <IosIcon icon={active.icon} color={active.color} size="feature" />
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#007AFF]">
                            {active.group === 'core' ? 'Core Agreement' : 'Platform Standard'}
                          </p>
                          <h2 className="mt-0.5 text-[24px] sm:text-[28px] font-bold tracking-[-0.028em] text-[#111827] leading-tight">
                            {active.label}
                          </h2>
                          <p className="mt-1.5 text-[12.5px] font-medium text-[#6B7280] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                            <span className="font-mono text-[#007AFF] font-semibold">
                              {active.version}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Updated {active.updatedAt}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#8E8E93]" />
                              {active.readTime}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Utility Actions: Copy Direct Link + Print / Save PDF */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl()}
                          className="ios-glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 !rounded-xl text-[12.5px] font-semibold text-[#1C1C1E] hover:text-[#007AFF] active:scale-95 transition-transform"
                        >
                          {copiedId === 'doc' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#248A3D]" />
                              <span className="text-[#248A3D]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy link</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="ios-glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 !rounded-xl text-[12.5px] font-semibold text-[#1C1C1E] hover:text-[#007AFF] active:scale-95 transition-transform"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Document Body */}
                  <div className="px-5 py-6 sm:px-8 sm:py-8 bg-white/60">
                    {/* Overview Lead Paragraph */}
                    <p className="text-[15.5px] sm:text-[16px] leading-[1.7] text-[#1C1C1E] max-w-[68ch] text-pretty">
                      {active.intro}
                    </p>

                    {/* Plain-English Executive Summary Spotlight Card */}
                    <div className="mt-6 rounded-[20px] border border-[#007AFF]/20 border-l-[3.5px] border-l-[#007AFF] bg-white/85 p-5 sm:p-6 shadow-[0_12px_28px_-16px_rgba(0,122,255,0.18)]">
                      <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-[#007AFF]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>In Plain English — Key Takeaways</span>
                      </p>
                      <ul className="mt-3.5 space-y-3">
                        {active.summaryPoints.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-3 text-[14px] sm:text-[14.5px] leading-[1.58] text-[#1C1C1E]"
                          >
                            <span className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#007AFF]/12 text-[#007AFF] shrink-0">
                              <Check className="w-3 h-3 stroke-[2.6]" />
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* In-Document Clause Quick Jump Strip */}
                    <div className="mt-7 pb-6 border-b border-[#1C1C1E]/8">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                        Jump to clause
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {active.sections.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => scrollToClause(sec.id)}
                            className="ios-glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 !rounded-xl text-[12.5px] font-medium text-[#3C3C43] hover:text-[#007AFF] active:scale-95 transition-all"
                          >
                            <span className="font-mono text-[11px] font-semibold text-[#007AFF] tabular-nums">
                              {sec.number}
                            </span>
                            <span>{sec.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Numbered Formal Legal Clauses */}
                    <div className="mt-6 space-y-3.5">
                      {active.sections.map((sec) => (
                        <section
                          key={sec.id}
                          id={`clause-${sec.id}`}
                          className="group scroll-mt-36 rounded-[20px] border border-white/85 bg-white/75 px-5 py-5 sm:px-6 sm:py-5 transition-colors hover:bg-white/95 hover:border-[#007AFF]/22"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 min-w-0">
                              <span className="mt-0.5 inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-lg bg-[#007AFF]/10 font-mono text-[12px] font-bold text-[#007AFF] tabular-nums shrink-0">
                                {sec.number}
                              </span>
                              <h3 className="text-[16.5px] sm:text-[18px] font-bold tracking-[-0.018em] text-[#111827] leading-snug">
                                {sec.title}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(sec.id)}
                              aria-label={`Copy link to ${sec.title}`}
                              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#8E8E93] opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#007AFF] transition-all shrink-0 pt-1"
                            >
                              {copiedId === sec.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#248A3D]" />
                                  <span className="text-[#248A3D]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Link2 className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Copy link</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-2.5 sm:pl-10 text-[14.5px] sm:text-[15px] leading-[1.72] text-[#3C3C43] max-w-[68ch] text-pretty">
                            {sec.body}
                          </p>
                        </section>
                      ))}
                    </div>

                    {/* Direct Action Card for Data Deletion Policy */}
                    {active.id === 'data-deletion' && (
                      <div className="mt-6 rounded-[20px] border border-[#FF3B30]/30 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <IosIcon icon={Trash2} color="red" size="row" />
                          <div>
                            <p className="text-[15px] font-semibold text-[#111827]">
                              Ready to delete your account?
                            </p>
                            <p className="mt-0.5 text-[13px] text-[#6B7280] leading-[1.45]">
                              Submit a deletion request online — all of your data will be permanently erased from our servers within 7 days.
                            </p>
                          </div>
                        </div>
                        <Link
                          to="/delete-account"
                          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] px-4 h-10 text-[13.5px] font-semibold text-white transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-white" />
                          <span>Open Delete Account Page</span>
                        </Link>
                      </div>
                    )}

                    {/* Verification Stamp + Prev / Next Policy Pagination */}
                    <div className="mt-8 pt-6 border-t border-[#1C1C1E]/8">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6B7280] mb-5">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#3C3C43]">
                          <ShieldCheck className="w-4 h-4 text-[#248A3D]" />
                          Published by Linkos Trust &amp; Compliance · Effective {active.updatedAt}
                        </span>
                        <Link
                          to="/help/contact"
                          className="font-semibold text-[#007AFF] hover:underline"
                        >
                          Have a question about this policy?
                        </Link>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        {prevPolicy ? (
                          <button
                            type="button"
                            onClick={() => handleSelectPolicy(prevPolicy.id)}
                            className="ios-glass-card !rounded-2xl p-4 text-left hover:border-[#007AFF]/45 transition-all active:scale-[0.99] flex items-center gap-3"
                          >
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#007AFF]/10 text-[#007AFF] shrink-0">
                              <ArrowLeft className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-medium text-[#6B7280]">
                                Previous policy
                              </p>
                              <p className="text-[14px] font-semibold text-[#111827] truncate">
                                {prevPolicy.label}
                              </p>
                            </div>
                          </button>
                        ) : (
                          <div className="hidden sm:block" />
                        )}

                        {nextPolicy && (
                          <button
                            type="button"
                            onClick={() => handleSelectPolicy(nextPolicy.id)}
                            className="ios-glass-card !rounded-2xl p-4 text-right hover:border-[#007AFF]/45 transition-all active:scale-[0.99] flex items-center justify-end gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-medium text-[#6B7280]">
                                Next policy
                              </p>
                              <p className="text-[14px] font-semibold text-[#111827] truncate">
                                {nextPolicy.label}
                              </p>
                            </div>
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#007AFF]/10 text-[#007AFF] shrink-0">
                              <ArrowRight className="w-4 h-4" />
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.article>
              )}
            </div>

            {/* Mobile Support Footer Card */}
            <ScrollReveal distance={18} className="mt-6 lg:hidden">
              <div className="ios-glass-card !rounded-[24px] p-5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <IosIcon icon={Mail} color="blue" size="compact" />
                  <div>
                    <p className="text-[14.5px] font-semibold text-[#111827]">
                      Need legal or privacy help?
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.45]">
                      Data exports, refunds, or policy questions answered promptly.
                    </p>
                  </div>
                </div>
                <Link
                  to="/help/contact"
                  className="bg-[#007AFF] text-white shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold"
                >
                  Contact
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </main>

      <Footer />
      <MobileTabBar active="" />
    </div>
  );
};
