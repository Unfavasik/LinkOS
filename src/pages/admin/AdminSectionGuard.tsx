import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { getCachedAdmin } from '../../lib/adminAuth';
import { canAccessSection, type AdminSection } from '../../lib/adminPermissions';
import { getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import { IosIcon } from '../../components/common/IosIcon';

/**
 * Wraps an admin route and only renders it when the signed-in admin's role
 * may access the section. Otherwise shows a restricted panel instead of the
 * page content (nav links for disallowed sections are hidden too).
 * Support Mode further restricts owner/admin to the support section set.
 */
export const AdminSectionGuard: React.FC<{
  section: AdminSection;
  children: React.ReactNode;
}> = ({ section, children }) => {
  const supportModeActive = useSupportModeActive();
  const cachedAdmin = getCachedAdmin();
  const role = cachedAdmin
    ? (supportModeActive ? 'support' : getEffectiveRole(cachedAdmin.role))
    : null;

  if (!cachedAdmin || !role || !canAccessSection(role, section)) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <div
          role="alert"
          className="rounded-2xl bg-white border border-[#E5E5EA] p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
        >
          <div className="flex justify-center">
            <IosIcon icon={ShieldAlert} color="orange" size="feature" />
          </div>
          <h2 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Access restricted</h2>
          <p className="mt-1.5 text-[14px] text-[#6B7280] leading-[1.45]">
            Your role (<span className="font-semibold text-[#1C1C1E] capitalize">{role || 'unknown'}</span>) does
            not have permission to open this section. Contact the owner if you
            believe this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
