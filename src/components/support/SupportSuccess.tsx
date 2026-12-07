import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, FileText, Home, Mail, Ticket, Users } from 'lucide-react';
import type { SupportTicket } from '../../lib/supportTickets';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { SupportFooter } from './SupportFooter';

const INFO_ITEMS: Array<{ icon: React.ElementType; color: IosIconColor; title: string; desc: string }> = [
  { icon: Mail, color: 'blue', title: 'Email confirmation', desc: 'A copy of your request was sent to your inbox.' },
  { icon: Clock, color: 'orange', title: 'Response time', desc: 'Usually within 1 to 6 hours.' },
  { icon: Users, color: 'teal', title: 'Direct support', desc: 'Reviewed by our support team.' },
];

export const SupportSuccess: React.FC<{
  ticket: SupportTicket | null;
  onTrack: () => void;
  onBack: () => void;
}> = ({ ticket, onTrack, onBack }) => {
  const submittedAt = ticket
    ? new Date(ticket.created_at).toLocaleString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="bg-[#F2F2F7]">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 pb-14" aria-live="polite">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#34C759]">
            <Check className="w-8 h-8 text-white" strokeWidth={2.75} aria-hidden="true" />
          </div>
        </div>

        <h1 className="mt-5 text-center text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] text-[#111827] text-balance">
          Request submitted
        </h1>
        <p className="mx-auto mt-2.5 max-w-lg text-center text-[14px] leading-[1.5] text-[#6B7280]">
          Thank you for contacting Linkos Support. We received your message and will reply as soon as possible.
        </p>

        {/* Ticket ID card */}
        <div className="mt-7 mx-auto max-w-2xl rounded-2xl border border-[#E5E5EA] bg-white p-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <IosIcon icon={FileText} color="blue" size="feature" />
              <div className="min-w-0">
                <p className="text-[12px] text-[#6B7280]">Ticket ID</p>
                <p className="text-[17px] font-semibold text-[#1C1C1E] break-all">{ticket?.ticket_id}</p>
                <p className="mt-0.5 text-[12px] text-[#8E8E93]">Keep this ID for future reference.</p>
              </div>
            </div>
            <div className="sm:text-right shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#34C759]/15 px-2.5 py-1 text-[12px] font-medium text-[#248A3D]">
                Open
              </span>
              <p className="mt-1.5 text-[12px] text-[#8E8E93]">Submitted on</p>
              <p className="text-[13px] font-medium text-[#1C1C1E]">{submittedAt}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 mx-auto max-w-2xl grid sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onTrack}
            className="h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] transition-colors flex items-center justify-center gap-2 text-[14px] font-semibold text-white"
          >
            <Ticket className="w-4 h-4" aria-hidden="true" />
            Track My Ticket
          </button>
          <button
            type="button"
            onClick={onBack}
            className="h-12 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F9F9FB] transition-colors flex items-center justify-center gap-2 text-[14px] font-medium text-[#1C1C1E]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Support
          </button>
          <Link
            to="/"
            className="h-12 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F9F9FB] transition-colors flex items-center justify-center gap-2 text-[14px] font-medium text-[#1C1C1E]"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Go to Home
          </Link>
        </div>

        {/* Reassurance items */}
        <div className="mt-8 mx-auto max-w-3xl grid sm:grid-cols-3 gap-4">
          {INFO_ITEMS.map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <IosIcon icon={item.icon} color={item.color} size="row" />
              <div>
                <p className="text-[14px] font-semibold text-[#1C1C1E]">{item.title}</p>
                <p className="mt-0.5 text-[12px] leading-[1.45] text-[#6B7280]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Help Center banner */}
        <div className="mt-8 mx-auto max-w-4xl rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center gap-5 p-5 sm:p-6">
            <img
              src="/images/support-helper.png"
              alt="Linkos support specialist"
              className="w-24 h-24 rounded-2xl object-cover object-top shrink-0"
              draggable={false}
            />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-[12px] font-medium text-[#007AFF]">Need faster answers</p>
              <p className="mt-0.5 text-[20px] font-bold tracking-[-0.02em] text-[#111827]">Browse the Help Center</p>
              <p className="mt-1 text-[13px] text-[#6B7280]">Read setup walkthroughs and troubleshooting guides while you wait.</p>
            </div>
            <Link
              to="/help"
              className="shrink-0 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] px-5 text-[14px] font-semibold text-[#1C1C1E] transition-colors"
            >
              Browse Help Center
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>

      <SupportFooter />
    </div>
  );
};
