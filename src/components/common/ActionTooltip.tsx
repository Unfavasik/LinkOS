import React from 'react';

interface ActionTooltipProps {
  label: string;
  disabledReason?: string;
  isDisabled?: boolean;
  children: React.ReactNode;
}

/**
 * Wraps an interactive control with an accessible tooltip and explains
 * why a button is disabled when `isDisabled` and `disabledReason` are set.
 */
export const ActionTooltip: React.FC<ActionTooltipProps> = ({
  label,
  disabledReason,
  isDisabled = false,
  children,
}) => {
  const tooltipText = isDisabled && disabledReason ? disabledReason : label;

  return (
    <span className="group relative inline-flex" title={tooltipText}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1C1C1E] px-2.5 py-1 text-[11.5px] font-medium text-white shadow-lg group-hover:block group-focus-within:block"
      >
        {tooltipText}
      </span>
    </span>
  );
};
