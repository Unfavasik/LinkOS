export function LinkosSymbol({
  size = 40,
  withBg = false,
  accentColor = '#3B82F6',
  primaryColor,
  className = '',
}: {
  size?: number;
  withBg?: boolean;
  accentColor?: string;
  primaryColor?: string;
  className?: string;
}) {
  const mainFill = primaryColor ?? (withBg ? '#FFFFFF' : 'currentColor');
  const groupTransform = withBg
    ? 'translate(13, 13) scale(0.74)'
    : 'translate(2, 2) scale(0.96)';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      className={className}
      role="img"
      aria-label="Linkos"
    >
      {withBg && <rect width="100" height="100" rx="26" fill="#09090D" />}
      <g transform={groupTransform}>
        <path
          d="M16 40 C16 25 28 15 43 15 H55 C60 15 63 18 63 23 C63 28 60 31 55 31 H43 C36 31 31 35 31 41 C31 47 36 51 43 51 H49 C51 51 53 53 53 55 V62 C53 64 51 66 49 66 H43 C27 66 16 55 16 40 Z"
          fill={mainFill}
        />
        <path
          d="M84 60 C84 75 72 85 57 85 H45 C40 85 37 82 37 77 C37 72 40 69 45 69 H57 C64 69 69 65 69 59 C69 53 64 49 57 49 H51 C49 49 47 47 47 45 V38 C47 36 49 34 51 34 H57 C73 34 84 45 84 60 Z"
          fill={accentColor}
        />
        <circle cx="77" cy="23" r="8.5" fill={mainFill} />
      </g>
    </svg>
  );
}
