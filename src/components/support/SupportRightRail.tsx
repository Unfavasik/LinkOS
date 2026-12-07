import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Bug, ChevronRight, Headset, LifeBuoy, Mail, MessageCircle } from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';

const QUICK_HELP = [
  { title: 'How do I edit a template?', desc: 'Step-by-step guide' },
  { title: 'How to connect my domain?', desc: 'Domain setup tutorial' },
  { title: 'How does billing work?', desc: 'Payment & subscription info' },
  { title: 'Can I use my own images?', desc: 'Customization guide' },
  { title: 'Do you offer refunds?', desc: 'Refund policy details' },
];

const QUICK_LINKS: { label: string; icon: React.ElementType; color: IosIconColor; to?: string; href?: string }[] = [
  { label: 'Live Chat', icon: MessageCircle, color: 'green', to: '/help/contact' },
  { label: 'Email Us', icon: Mail, color: 'blue', href: 'mailto:support@linkos.app' },
  { label: 'Help Center', icon: BookOpen, color: 'teal', to: '/help' },
  { label: 'Report a Bug', icon: Bug, color: 'red', to: '/help/contact' },
];

/** Right rail for the contact form view — quick help links + live chat card. */
export const SupportRightRail: React.FC = () => {
  return (
    <aside className="flex flex-col gap-5">
      {/* Live chat — crisp Apple iOS white card */}
      <section
        className="order-1 md:order-2 rounded-2xl border border-[#E5E5EA] bg-white p-5"
        aria-label="Live chat"
      >
        <div className="flex items-center gap-3">
          <IosIcon icon={Headset} color="blue" size="feature" />
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Need immediate help?</h2>
            <p className="text-[13px] text-[#6B7280]">Chat with our support team now.</p>
          </div>

          {/* Mobile: button + online stacked at the right */}
          <div className="ml-auto md:hidden flex flex-col items-stretch gap-1.5 shrink-0">
            <button
              type="button"
              className="rounded-xl bg-[#007AFF] px-3.5 py-2 text-[14px] font-semibold text-white active:bg-[#0066D6] transition-colors"
            >
              Start Live Chat
            </button>
            <span className="text-center text-[12px] font-medium text-[#34C759]">Online</span>
          </div>
        </div>

        {/* Desktop: button + online row below */}
        <div className="mt-4 hidden md:flex items-center justify-between gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
          >
            Start Live Chat
            <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
          </button>
          <span className="text-[12px] font-semibold text-[#34C759]">Online</span>
        </div>
      </section>

      {/* Mobile-only quick link cards */}
      <section className="order-2 md:hidden grid grid-cols-4 gap-2" aria-label="Quick support links">
        {QUICK_LINKS.map((l) => {
          const inner = (
            <>
              <span className="flex items-center justify-between">
                <IosIcon icon={l.icon} color={l.color} size="compact" />
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
              </span>
              <span className="text-[12px] font-medium text-[#1C1C1E] leading-tight">{l.label}</span>
            </>
          );
          const cls = 'rounded-2xl border border-[#E5E5EA] bg-white p-2.5 flex flex-col justify-between gap-2.5 min-h-[78px]';
          if (l.href) {
            return (
              <a key={l.label} href={l.href} className={cls}>
                {inner}
              </a>
            );
          }
          return (
            <Link key={l.label} to={l.to ?? '/help/contact'} className={cls}>
              {inner}
            </Link>
          );
        })}
      </section>

      <section
        className="order-3 md:order-1 rounded-2xl border border-[#E5E5EA] bg-white p-5"
        aria-label="Quick help"
      >
        <div className="flex items-center gap-3">
          <IosIcon icon={LifeBuoy} color="teal" size="feature" />
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Quick Help</h2>
            <p className="text-[13px] text-[#6B7280]">Find instant answers to common questions.</p>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-[#E5E5EA]">
          {QUICK_HELP.map((q) => (
            <li key={q.title}>
              <Link to="/help" className="group flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#1C1C1E] group-hover:text-[#007AFF] transition-colors">
                    {q.title}
                  </span>
                  <span className="block text-[13px] text-[#6B7280]">{q.desc}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
};
