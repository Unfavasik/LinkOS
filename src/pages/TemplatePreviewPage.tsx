import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, Rocket } from 'lucide-react';
import { getTemplateById } from '../data/templates';
import { useTemplateOverrides, mergeTemplate, isProTemplate, templatePromoBadge } from '../lib/templateService';
import { ProPaywallModal } from '../components/templates/ProPaywallModal';
import { StorageService } from '../lib/storage';
import { TemplateSite } from '../components/profile/TemplateSite';
import { TemplateApplyWizard } from '../components/templates/TemplateApplyWizard';
import { buildTemplatePreviewData } from '../lib/templateDemoData';
import { Profile } from '../types';
import { hasAuthenticatedTemplateUser, templateLoginPath, templateSetupPath } from '../lib/templateAuth';
import { usePlanEntitlements } from '../lib/planLimits';
import { useSmartBack } from '../hooks/useSmartBack';

export const TemplatePreviewPage: React.FC = () => {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const goBack = useSmartBack('/templates');
  const [searchParams] = useSearchParams();
  const isEmbedded = searchParams.get('embed') === '1';
  const { data: overrides } = useTemplateOverrides();
  const baseTemplate = getTemplateById(templateId || '');
  // Admin edits from the panel land in Supabase; merge them over the local
  // base so the preview always shows the latest admin-configured version.
  const template = useMemo(
    () => (baseTemplate ? mergeTemplate(baseTemplate, overrides?.[baseTemplate.id]) : undefined),
    [baseTemplate, overrides]
  );
  const override = baseTemplate ? overrides?.[baseTemplate.id] : undefined;
  const [wizardOpen, setWizardOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [existingProfile, setExistingProfile] = useState<Profile | null>(null);
  const { entitlements } = usePlanEntitlements(
    existingProfile?.plan || StorageService.getActiveUser()?.plan
  );

  const handleUseTemplate = async () => {
    const targetId = template?.id || templateId || '';
    // Never navigate Linkos inside an embedded device preview iframe — hand off to parent window.
    if (isEmbedded && typeof window !== 'undefined' && window.parent && window.parent !== window) {
      window.parent.postMessage(
        { type: 'linkos:use-template', templateId: targetId },
        window.location.origin,
      );
      return;
    }
    if (!(await hasAuthenticatedTemplateUser())) {
      navigate(templateLoginPath(targetId));
      return;
    }
    if (template && isProTemplate(template) && !entitlements.canUsePremiumTemplates) {
      setPaywallOpen(true);
      return;
    }
    navigate(templateSetupPath(targetId));
  };

  // If the visitor already owns a page, the wizard pre-fills and re-themes it
  useEffect(() => {
    StorageService.getCurrentUserProfile()
      .then((p) => setExistingProfile(p))
      .catch(() => setExistingProfile(null));
  }, []);

  const previewBundle = useMemo(
    () => (template ? buildTemplatePreviewData(template, override) : null),
    [template, override],
  );

  if (!template || !previewBundle) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-zinc-400">Template not found.</p>
        <button
          type="button"
          onClick={() => goBack()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-zinc-900 text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Go back
        </button>
      </div>
    );
  }

  const promoBadge = templatePromoBadge(template);
  const isPro = isProTemplate(template);

  return (
    <div className={isEmbedded ? 'min-h-screen' : 'min-h-screen bg-zinc-950'}>
      {/* Read-only preview bar — only shown on full standalone preview, never inside device mockups */}
      {!isEmbedded && (
        <div className="sticky top-0 z-50 bg-zinc-950/95 backdrop-blur border-b border-white/10">
          <div className="max-w-2xl mx-auto px-3 py-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goBack()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold transition-colors shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="hidden xs:inline-flex sm:inline-flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-full">
                <Lock className="w-3 h-3 shrink-0" />
                <span className="truncate">Preview only</span>
              </span>
              {isPro && (
                <span className="hidden sm:inline-flex text-[11px] font-semibold text-white bg-[#FF9500] px-2.5 py-0.5 rounded-full shrink-0">
                  Premium
                </span>
              )}
              {promoBadge && (
                <span className="hidden sm:inline-flex text-[11px] font-semibold text-white bg-[#007AFF] px-2.5 py-0.5 rounded-full shrink-0">
                  {promoBadge}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleUseTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#34C759] hover:bg-[#2DB24D] text-white text-[12px] font-semibold transition-colors shrink-0 whitespace-nowrap"
            >
              <Rocket className="w-3.5 h-3.5 shrink-0" /> Use Template
            </button>
          </div>
        </div>
      )}

      {/* The actual template page, rendered with demo data — fills device viewport cleanly when embedded */}
      <div
        className={isEmbedded ? 'w-full min-h-screen' : 'max-w-lg mx-auto sm:border-x sm:border-white/10 sm:shadow-2xl sm:shadow-black/50'}
        style={{ ...previewBundle.siteVars, background: 'var(--lk-bg)', color: 'var(--lk-text)' }}
      >
        <TemplateSite
          profile={previewBundle.profile}
          products={previewBundle.products}
          links={previewBundle.links}
          reviews={previewBundle.reviews}
          onSelectProduct={() => {}}
          onShare={() => {}}
        />
      </div>

      {/* Apply wizard — collects the user's own details and publishes their own URL */}
      {wizardOpen && (
        <TemplateApplyWizard
          template={template}
          existingProfile={existingProfile}
          onClose={() => setWizardOpen(false)}
          onPublished={() => navigate('/dashboard')}
        />
      )}
      {paywallOpen && template && (
        <ProPaywallModal
          templateName={template.name}
          templateId={template.id}
          onClose={() => setPaywallOpen(false)}
        />
      )}
    </div>
  );
};
