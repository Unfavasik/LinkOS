import React, { useEffect } from 'react';
import { planDrawer } from '../../lib/planDrawerStore';

/**
 * Shown when a Free user taps "Use this Template" on a Premium template.
 * Immediately hands off to the global Apple iOS PlanUpgradeDrawer so the user
 * can inspect Starter/Pro plans and upgrade in-place without leaving the page.
 */
export const ProPaywallModal: React.FC<{
  templateName: string;
  templateId?: string;
  onClose: () => void;
}> = ({ templateName, templateId, onClose }) => {
  useEffect(() => {
    planDrawer.open({
      title: `Unlock ${templateName}`,
      description: `${templateName} is a Premium template. Upgrade to Starter or Pro to unlock it and publish right away.`,
      requiredPlan: 'starter',
      highlights: ['All Premium Templates', 'Instant One-Click Setup', 'Up to 3–5 Websites'],
      templateName,
      templateId,
      source: 'premium-template',
    });
    onClose();
  }, [templateName, templateId, onClose]);

  return null;
};
