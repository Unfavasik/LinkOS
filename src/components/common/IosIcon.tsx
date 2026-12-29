import React from 'react';

export type IosIconColor =
  | 'blue'
  | 'green'
  | 'purple'
  | 'indigo'
  | 'orange'
  | 'yellow'
  | 'pink'
  | 'teal'
  | 'red'
  | 'gray';

export type IosIconSize = 'micro' | 'compact' | 'row' | 'feature';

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
  yellow: 'ios-icon-tile--yellow',
  pink: 'ios-icon-tile--pink',
  teal: 'ios-icon-tile--teal',
  red: 'ios-icon-tile--red',
  gray: 'ios-icon-tile--gray',
};

const SIZE_CLASS: Record<IosIconSize, string> = {
  micro: 'ios-icon-tile--micro',
  compact: 'ios-icon-tile--compact',
  row: '',
  feature: 'ios-icon-tile--feature',
};

/**
 * Native Apple iOS Classic Glass Squircle Icon container.
 * Wraps a crisp white SF-style SVG glyph inside a glossy multi-stop iOS system tile:
 *  - micro:   20x20, radius 6px   (inline chips, mobile policy tabs)
 *  - compact: 26x26, radius 7.5px (toolbars, dropdown menus, dense lists)
 *  - row:     32x32, radius 9px   (standard list rows, sidebars, settings)
 *  - feature: 40x40, radius 11px  (feature cards, legal headers, builder widgets)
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
      <Icon strokeWidth={2.15} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />
    </span>
  );
};
