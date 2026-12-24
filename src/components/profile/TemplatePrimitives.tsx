import { MessageCircle, Phone, Navigation, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { toSafeMapsUrl } from '../../lib/safeUrl';
import { getTemplateById } from '../../data/templates';
import { QueueWidget } from './QueueWidget';
import { LinkosBrand } from '../common/LinkOsLogo';
import { usePlanEntitlements, shouldShowLinkosBranding } from '../../lib/planLimits';
import { WebsiteInquiryForm } from './WebsiteInquiryForm';

const whatsappHref = (profile: Profile) =>
  `https://wa.me/${profile.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    profile.whatsapp_message || `Hi ${profile.business_name}, I am reaching out from your LinkOS page!`
  )}`;

const telHref = (profile: Profile) => `tel:${profile.phone.replace(/[^0-9+]/g, '')}`;

const mapsHref = (profile: Profile) =>
  toSafeMapsUrl(
    profile.google_maps_url,
    [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || profile.business_name
  );

function track(profile: Profile, event: Parameters<typeof StorageService.recordAnalyticsEvent>[1], source: string) {
  StorageService.recordAnalyticsEvent(profile.id, event, { source }).catch(() => {});
}

export function ActionRow({ profile, shape }: { profile: Profile; shape: Profile['button_style'] }) {
  const { entitlements } = usePlanEntitlements(profile.plan);
  const radius = shape === 'pill' ? '9999px' : shape === 'sharp' ? '6px' : '14px';
  const showWhatsApp = Boolean(profile.whatsapp && entitlements.canUseBookingAndWhatsappCta);
  const showCall = Boolean(profile.phone);
  const showDirections = entitlements.canUseContactLocation;
  const visibleCount = [showWhatsApp, showCall, showDirections].filter(Boolean).length;
  if (visibleCount === 0) return null;
  const gridClass = visibleCount === 1 ? 'grid-cols-1' : visibleCount === 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className={`grid ${gridClass} gap-2.5`}>
      {showWhatsApp && (
        <a
          href={whatsappHref(profile)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track(profile, 'whatsapp_click', 'action_row')}
          className="flex items-center justify-center gap-2 py-3 bg-[#25D366] text-white text-xs font-bold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all"
          style={{ borderRadius: radius }}
        >
          <MessageCircle className="w-4 h-4 fill-current" />
          WhatsApp
        </a>
      )}
      {showCall && (
        <a
          href={telHref(profile)}
          onClick={() => track(profile, 'call_click', 'action_row')}
          className="flex items-center justify-center gap-2 py-3 bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] text-xs font-bold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all"
          style={{ borderRadius: radius }}
        >
          <Phone className="w-4 h-4" />
          Call
        </a>
      )}
      {showDirections && (
        <a
          href={mapsHref(profile)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track(profile, 'directions_click', 'action_row')}
          className="flex items-center justify-center gap-2 py-3 bg-[var(--lk-surface,#fff)] border border-[var(--lk-border,#E4E4E7)] text-[var(--lk-text,#27272A)] text-xs font-bold hover:opacity-85 active:scale-[0.98] transition-all"
          style={{ borderRadius: radius }}
        >
          <Navigation className="w-4 h-4" />
          Directions
        </a>
      )}
    </div>
  );
}

export function QueueSection({ profile }: { profile: Profile }) {
  const { entitlements } = usePlanEntitlements(profile.plan);
  if (!entitlements.canUseBookingAndWhatsappCta || !profile.queue_enabled || !profile.services?.length) return null;
  const template = getTemplateById(profile.template_id);
  return (
    <div className="max-w-md mx-auto w-full px-4 py-2">
      <QueueWidget profile={profile} queueLabel={template?.queue_label} />
    </div>
  );
}

export function OwnerBadge({ profile }: { profile: Profile }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <p className="text-[11px] font-semibold" style={{ color: 'var(--lk-text, currentColor)' }}>
        Owner: {profile.business_name}
      </p>
      {profile.email && (
        <a
          href={`mailto:${profile.email}`}
          className="text-[11px] opacity-70 hover:opacity-100 hover:underline transition-opacity"
        >
          {profile.email}
        </a>
      )}
    </div>
  );
}

export function SiteFooter({ profile }: { profile?: Profile }) {
  const { entitlements } = usePlanEntitlements(profile?.plan);
  const showLinkosBranding = shouldShowLinkosBranding(profile, entitlements);
  if (!profile && !showLinkosBranding) return null;

  const isEmbeddedPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('embed') === '1';

  const navigateEmbed = (path: string) => {
    window.parent?.postMessage(
      { type: 'linkos:navigate', path },
      window.location.origin,
    );
  };

  return (
    <>
      {profile && <WebsiteInquiryForm profile={profile} />}
      <footer className="mt-auto pt-8 pb-10 text-center border-t border-[var(--lk-border,rgba(128,128,128,0.16))]">
        {profile && (
          <div className={`${showLinkosBranding ? 'mb-3.5' : ''} flex flex-col items-center gap-0.5 px-4`}>
            <p className="text-[11px] font-semibold text-[var(--lk-text,currentColor)] opacity-85">
              Owner: {profile.business_name}
            </p>
            {profile.email && (
              <a
                href={`mailto:${profile.email}`}
                className="text-[11px] opacity-65 hover:opacity-100 hover:underline transition-opacity"
              >
                {profile.email}
              </a>
            )}
          </div>
        )}
        {showLinkosBranding && (
          <div className="max-w-md mx-auto w-full px-4 flex items-center justify-between gap-3">
            {isEmbeddedPreview ? (
              <button
                type="button"
                onClick={() => navigateEmbed('/')}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--lk-text,currentColor)] opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
              >
                <span>Powered by</span>
                <LinkosBrand tone="current" className="h-[1.15em]" />
              </button>
            ) : (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--lk-text,currentColor)] opacity-80 hover:opacity-100 transition-opacity"
              >
                <span>Powered by</span>
                <LinkosBrand tone="current" className="h-[1.15em]" />
              </Link>
            )}

            {isEmbeddedPreview ? (
              <button
                type="button"
                onClick={() => navigateEmbed('/templates')}
                className="text-xs font-semibold text-[#007AFF] hover:underline transition-opacity cursor-pointer whitespace-nowrap"
              >
                Create your own page →
              </button>
            ) : (
              <Link
                to="/templates"
                className="text-xs font-semibold text-[#007AFF] hover:underline transition-opacity whitespace-nowrap"
              >
                Create your own page →
              </Link>
            )}
          </div>
        )}
      </footer>
    </>
  );
}

export function ShareCard({ profile: _profile, onShare }: { profile: Profile; onShare: () => void }) {
  return (
    <div className="p-3.5 rounded-xl bg-[var(--lk-bg,#FAFAFA)] border border-[var(--lk-border,#E4E4E7)] flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] flex items-center justify-center">
          <Share2 className="w-4 h-4" />
        </div>
        <div className="text-left">
          <h4 className="text-xs font-bold text-[var(--lk-text,#18181B)]">Scan or Share Page</h4>
          <p className="text-[11px] text-[var(--lk-sub,#71717A)]">Instant digital card & standee</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onShare}
        className="px-3 py-1.5 rounded-lg bg-[var(--lk-surface,#fff)] border border-[var(--lk-border,#E4E4E7)] text-xs font-medium text-[var(--lk-text,#27272A)] hover:opacity-80 shadow-2xs transition-all"
      >
        Share QR
      </button>
    </div>
  );
}
