import React from 'react';

export type IosIconColor =
  | 'blue'
  | 'green'
  | 'purple'
  | 'indigo'
  | 'orange'
  | 'teal'
  | 'red'
  | 'gray';

export type IosIconSize = 'compact' | 'row' | 'feature';

interface IosIconProps {
  icon: React.ElementType;
  color?: IosIconColor;
  size?: IosIconSize;
  className?: string;
  label?: string;
}

const COLOR_CLASS: Record<IosIconColor, string> = {
  blue: 'ios-icon-tile--blue',
  green: 'ios-icon-tile--green',
  purple: 'ios-icon-tile--purple',
  indigo: 'ios-icon-tile--indigo',
  orange: 'ios-icon-tile--orange',
  teal: 'ios-icon-tile--teal',
  red: 'ios-icon-tile--red',
  gray: 'ios-icon-tile--gray',
};

const SIZE_CLASS: Record<IosIconSize, string> = {
  compact: 'ios-icon-tile--compact',
  row: '',
  feature: 'ios-icon-tile--feature',
};

/**
 * Native Apple iOS Squircle Icon container.
 * Wraps a pure white Lucide SVG glyph inside a semantic iOS system color tile:
 *  - compact: 26x26, radius 6px (toolbars, dropdown menus)
 *  - row:     32x32, radius 8px (standard list rows, sidebars, settings)
 *  - feature: 38x38, radius 10px (feature cards, builder widgets)
 */
export const IosIcon: React.FC<IosIconProps> = ({
  icon: Icon,
  color = 'blue',
  size = 'row',
  className = '',
  label,
}) => {
  return (
    <span
      className={`ios-icon-tile ${SIZE_CLASS[size]} ${COLOR_CLASS[color]} ${className}`.trim()}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      <Icon strokeWidth={2} aria-hidden="true" />
    </span>
  );
};
