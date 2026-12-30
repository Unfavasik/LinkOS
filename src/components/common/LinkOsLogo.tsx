import React, { useId } from 'react';

export type LinkOsLogoSize = 'inline' | 'sm' | 'md' | 'lg' | 'xl';
export type LinkOsLogoTone = 'dark' | 'light' | 'current';

interface LinkOsLogoProps {
  className?: string;
  size?: LinkOsLogoSize;
  showTagline?: boolean;
  /** Show the geometric Linkos symbol beside the wordmark (defaults to true for non-inline sizes). */
  showSymbol?: boolean;
  /** 'dark' renders #050505 lettering; 'light' renders #FFFFFF lettering; 'current' inherits surrounding text color. */
  tone?: LinkOsLogoTone;
  /** Override the signature blue dot color (e.g. '#FFFFFF' on solid blue buttons for crisp contrast). */
  dotColor?: string;
}

export interface LinkosSymbolProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  tone?: LinkOsLogoTone;
  dotColor?: string;
  /** 'bare' renders the vector mark directly; 'tile' wraps it in an Apple/SaaS squircle badge. */
  variant?: 'bare' | 'tile';
}

const SYMBOL_SIZES: Record<NonNullable<LinkosSymbolProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-[20px] w-[20px]',
  md: 'h-[26px] w-[26px] sm:h-[28px] sm:w-[28px]',
  lg: 'h-[36px] w-[36px]',
  xl: 'h-[56px] w-[56px]',
};

const SVG_SIZES: Record<LinkOsLogoSize, string> = {
  inline: 'h-[0.98em] w-auto align-[-0.07em]',
  sm: 'h-[19px] w-auto',
  md: 'h-[25px] sm:h-[27px] w-auto',
  lg: 'h-[35px] w-auto',
  xl: 'h-[48px] w-auto',
};

const LOCKUP_GAPS: Record<Exclude<LinkOsLogoSize, 'inline'>, string> = {
  sm: 'gap-1.5',
  md: 'gap-2',
  lg: 'gap-2.5',
  xl: 'gap-3',
};

/** Exact single-source-of-truth vector geometry traced from the official Linkos brand mark (viewBox 0 0 1033 320). */
export const LINKOS_LOGO_DOT = {
  cx: 212.89,
  cy: 46.27,
  r: 40.84,
  fill: '#1044FC',
} as const;

export const LINKOS_LETTER_PATHS = {
  l: 'M6.4 28.0L7.0 27.5L63.0 27.5L64.3 28.0L64.3 260.0L65.0 260.7L187.0 260.8L187.4 262.0L187.4 294.0L186.7 295.0L175.0 300.5L159.0 309.3L6.6 309.0Z',
  i: 'M190.8 101.0L192.0 100.5L246.0 100.5L247.3 101.0L247.3 277.0L244.0 278.3L235.0 279.6L221.0 282.7L199.0 289.7L192.0 292.7L190.8 292.0Z',
  n: 'M371.9 98.0L380.0 97.5L388.0 97.8L401.0 99.7L410.0 102.8L418.0 106.6L427.0 112.8L434.2 120.0L438.2 125.0L443.2 133.0L447.5 143.0L450.3 153.0L452.1 165.0L452.5 174.0L452.6 308.0L451.7 309.0L400.0 309.3L397.0 308.8L396.3 308.0L396.3 187.0L395.4 176.0L394.3 171.0L391.2 163.0L386.3 156.0L380.0 150.8L374.0 147.8L367.0 145.7L358.0 145.0L350.0 145.6L346.0 146.6L338.0 149.6L333.0 152.8L326.7 159.0L322.7 165.0L320.6 170.0L318.7 177.0L317.6 186.0L317.6 281.0L317.0 281.8L302.0 278.7L294.0 277.7L282.0 276.5L262.0 276.6L261.3 276.0L261.3 101.0L262.0 100.5L314.0 100.5L314.9 101.0L315.5 139.0L316.0 140.1L320.7 131.0L327.6 121.0L336.0 112.5L341.0 108.6L349.0 103.9L355.0 101.6L361.0 99.7Z',
  k: 'M466.6 28.0L468.0 27.5L522.0 27.5L522.9 28.0L522.9 180.0L524.0 180.7L526.0 180.5L527.4 179.0L595.0 100.6L659.0 100.5L660.3 101.0L582.0 191.0L592.4 206.0L592.2 207.0L583.0 211.9L570.0 219.8L558.0 227.7L548.0 235.2L547.0 235.4L546.6 235.0L539.0 224.5L523.3 242.0L522.9 243.0L522.9 255.0L522.5 256.0L485.0 291.3L477.0 297.3L467.0 303.2L466.6 302.0Z M618.3 247.0L620.0 246.4L621.0 247.0L662.4 306.0L664.0 309.2L599.0 309.3L596.6 307.0L575.7 277.0L574.5 275.0L574.5 274.0L595.0 259.7L605.0 253.7Z',
  o: 'M730.0 98.0L742.0 97.5L757.0 98.4L765.0 99.7L778.0 102.8L790.0 107.7L802.0 114.7L811.0 121.7L818.3 129.0L825.4 138.0L831.4 148.0L837.2 161.0L840.3 171.0L843.3 187.0L844.3 198.0L844.3 213.0L842.9 226.0L842.0 226.4L825.0 214.7L813.0 207.7L797.0 199.7L787.0 195.7L785.3 185.0L782.4 174.0L778.4 165.0L775.4 160.0L770.5 154.0L763.0 147.9L757.0 144.7L749.0 142.5L741.0 142.1L734.0 142.6L729.0 143.7L722.0 146.6L716.0 150.7L710.7 156.0L705.7 163.0L701.8 171.0L698.6 181.0L698.0 181.7L685.0 182.0L667.0 183.7L654.0 185.7L640.0 188.8L639.5 188.0L639.7 186.0L641.6 175.0L643.7 167.0L647.6 156.0L650.9 149.0L656.8 139.0L666.0 127.5L673.0 120.8L681.0 114.6L695.0 106.7L705.0 102.8L713.0 100.7L723.0 98.7Z M679.3 230.0L698.0 229.1L704.5 246.0L710.7 255.0L715.0 259.3L719.0 262.2L722.0 264.2L727.0 266.4L735.0 268.1L742.0 268.6L752.0 267.3L759.0 265.1L765.0 261.5L771.0 256.4L775.3 251.0L778.8 245.0L780.0 243.8L790.0 248.9L802.0 255.9L819.0 267.8L825.0 273.0L822.3 277.0L816.3 284.0L812.0 288.2L803.0 295.4L791.0 302.5L777.0 308.1L770.0 310.2L758.0 312.4L742.0 313.3L725.0 312.4L710.0 309.4L698.0 305.3L686.0 299.4L677.0 293.3L671.0 288.3L664.8 282.0L657.6 273.0L651.6 263.0L645.7 250.0L642.6 240.0L642.3 238.0L643.0 237.3L652.0 234.7L665.0 231.8Z',
  s: 'M920.5 98.0L941.0 97.7L959.0 99.7L975.0 103.8L986.0 108.6L997.0 115.7L1001.0 119.2L1008.3 127.0L1011.3 131.0L1016.2 140.0L1019.1 148.0L1020.3 153.0L1020.7 156.0L1020.0 156.4L971.0 163.3L966.2 153.0L962.0 148.0L958.0 144.6L953.0 141.7L948.0 139.7L942.0 138.6L934.0 138.0L925.0 138.7L917.0 140.8L913.0 142.6L907.0 147.0L903.7 151.0L902.5 154.0L901.6 159.0L902.6 165.0L905.5 170.0L912.0 175.4L922.0 179.4L967.0 188.6L980.0 191.8L993.0 196.6L1003.0 201.8L1012.0 208.8L1018.2 216.0L1021.2 221.0L1023.3 226.0L1025.3 233.0L1026.4 240.0L1026.4 247.0L1025.5 256.0L1023.3 265.0L1020.3 272.0L1015.3 280.0L1007.0 289.3L1001.0 294.3L992.0 300.0L981.0 305.3L972.0 308.4L960.0 311.3L945.0 313.1L930.0 313.3L902.4 282.0L887.2 266.0L867.5 247.0L893.0 243.4L895.5 250.0L898.6 256.0L902.5 261.0L909.0 266.2L915.0 269.3L923.0 271.4L933.0 272.3L941.0 272.0L950.0 270.4L956.0 268.2L959.8 266.0L965.1 261.0L968.3 255.0L968.7 250.0L968.2 246.0L967.1 243.0L965.0 240.0L958.0 234.7L948.0 230.6L898.0 220.2L886.0 216.4L875.0 211.3L867.0 206.3L862.0 202.2L854.7 194.0L849.6 185.0L846.6 175.0L845.6 169.0L845.4 162.0L845.9 154.0L847.7 145.0L851.6 135.0L856.8 127.0L862.0 121.3L871.0 113.7L879.0 108.9L886.0 105.6L898.0 101.8L907.0 99.7Z',
} as const;

const LINKOS_WORDMARK_PATH = `${LINKOS_LETTER_PATHS.l} ${LINKOS_LETTER_PATHS.i} ${LINKOS_LETTER_PATHS.n} ${LINKOS_LETTER_PATHS.k} ${LINKOS_LETTER_PATHS.o} ${LINKOS_LETTER_PATHS.s}`;

/** Precision-filled geometric Linkos brand symbol: concentric interlocking link arms framing the Royal Blue core node. */
export const LinkosSymbol: React.FC<LinkosSymbolProps> = ({
  className = '',
  size = 'md',
  tone = 'dark',
  dotColor,
  variant = 'bare',
}) => {
  const uid = useId().replace(/:/g, '');
  const coreGradId = `linkos-core-${uid}`;
  const inkFill =
    tone === 'current' ? 'currentColor' : tone === 'light' ? '#FFFFFF' : '#09090B';

  const svg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="Linkos Symbol"
      className={`linkos-logo-svg block shrink-0 select-none ${
        variant === 'tile' ? 'h-[64%] w-[64%]' : SYMBOL_SIZES[size]
      } ${variant === 'bare' ? className : ''}`}
    >
      <defs>
        <linearGradient id={coreGradId} x1="18" y1="18" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#1044FC" />
          <stop offset="100%" stopColor="#0A36D8" />
        </linearGradient>
      </defs>
      {/* Bottom-left concentric link arm */}
      <path
        d="M9 13.5C9 11.567 10.567 10 12.5 10C14.433 10 16 11.567 16 13.5V27C16 29.7614 18.2386 32 21 32H29.5C31.433 32 33 33.567 33 35.5C33 37.433 31.433 39 29.5 39H21C14.3726 39 9 33.6274 9 27V13.5Z"
        fill={inkFill}
        className={tone === 'dark' ? 'linkos-logo-wordmark' : undefined}
      />
      {/* Top-right concentric interlocking link arm */}
      <path
        d="M39 34.5C39 36.433 37.433 38 35.5 38C33.567 38 32 36.433 32 34.5V21C32 18.2386 29.7614 16 27 16H18.5C16.567 16 15 14.433 15 12.5C15 10.567 16.567 9 18.5 9H27C33.6274 9 39 14.3726 39 21V34.5Z"
        fill={inkFill}
        className={tone === 'dark' ? 'linkos-logo-wordmark' : undefined}
      />
      {/* Signature Royal Blue core node */}
      <circle
        cx="24"
        cy="24"
        r="4.7"
        fill={dotColor ?? `url(#${coreGradId})`}
      />
    </svg>
  );

  if (variant === 'tile') {
    const tileTone =
      tone === 'light'
        ? 'bg-[#151518] border-white/[0.14] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.04)_inset]'
        : 'bg-white border-black/[0.08] shadow-[0_14px_34px_-10px_rgba(16,68,252,0.20),0_2px_8px_rgba(0,0,0,0.05)]';

    return (
      <span
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-[16px] border select-none shrink-0 ${SYMBOL_SIZES[size]} ${tileTone} ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,68,252,0.14),transparent_72%)]"
        />
        <span className="relative flex h-full w-full items-center justify-center">
          {svg}
        </span>
      </span>
    );
  }

  return svg;
};

export const LinkOsLogo: React.FC<LinkOsLogoProps> = ({
  className = '',
  size = 'md',
  showTagline = false,
  showSymbol,
  tone = 'dark',
  dotColor,
}) => {
  const wordmarkFill =
    tone === 'current' ? 'currentColor' : tone === 'light' ? '#FFFFFF' : '#050505';
  const resolvedDotFill = dotColor ?? LINKOS_LOGO_DOT.fill;
  const shouldShowSymbol = showSymbol ?? size !== 'inline';

  if (size === 'inline') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1033 320"
        role="img"
        aria-label="Linkos"
        className={`linkos-logo-svg inline-block shrink-0 select-none mx-[0.06em] ${SVG_SIZES.inline} ${className}`}
      >
        <circle
          cx={LINKOS_LOGO_DOT.cx}
          cy={LINKOS_LOGO_DOT.cy}
          r={LINKOS_LOGO_DOT.r}
          fill={resolvedDotFill}
          className="linkos-logo-dot"
        />
        <path
          fill={wordmarkFill}
          fillRule="evenodd"
          d={LINKOS_WORDMARK_PATH}
          className={tone === 'dark' ? 'linkos-logo-wordmark' : undefined}
        />
      </svg>
    );
  }

  return (
    <span
      className={`inline-flex items-center select-none shrink-0 ${LOCKUP_GAPS[size]} ${className}`}
    >
      {shouldShowSymbol && (
        <LinkosSymbol size={size} tone={tone} dotColor={dotColor} />
      )}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1033 320"
        role="img"
        aria-label="Linkos Logo"
        className={`linkos-logo-svg block shrink-0 ${SVG_SIZES[size]}`}
      >
        {/* Signature Royal Blue Dot over 'i' — matches attached brand mark */}
        <circle
          cx={LINKOS_LOGO_DOT.cx}
          cy={LINKOS_LOGO_DOT.cy}
          r={LINKOS_LOGO_DOT.r}
          fill={resolvedDotFill}
          className="linkos-logo-dot"
        />

        {/* Exact 'Linkos' Wordmark with Negative-Space Wave Cutout */}
        <path
          fill={wordmarkFill}
          fillRule="evenodd"
          d={LINKOS_WORDMARK_PATH}
          className={tone === 'dark' ? 'linkos-logo-wordmark' : undefined}
        />
      </svg>
      {showTagline && (
        <span
          className={`text-[11px] tracking-[0.04em] uppercase font-medium ml-1 whitespace-nowrap ${
            tone === 'light' ? 'text-white/65' : 'text-[#6B7280]'
          }`}
        >
          Smart Business Page
        </span>
      )}
    </span>
  );
};

/** Inline Linkos brand mark matching the top bar logo, sized cleanly to surrounding text. */
export const LinkosBrand: React.FC<{
  className?: string;
  tone?: LinkOsLogoTone;
  dotColor?: string;
}> = ({ className = '', tone = 'current', dotColor }) => (
  <LinkOsLogo size="inline" tone={tone} dotColor={dotColor} className={className} />
);

/** Replaces every visible "LinkOS" / "Linkos" brand mention in a text string with the top-bar Linkos logo mark. */
export function renderBrandText(
  text: string,
  options?: { tone?: LinkOsLogoTone; dotColor?: string; className?: string },
): React.ReactNode {
  const parts = text.split(/\b(LinkOS|Linkos)\b/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    part === 'LinkOS' || part === 'Linkos' ? (
      <LinkOsLogo
        key={idx}
        size="inline"
        tone={options?.tone ?? 'current'}
        dotColor={options?.dotColor}
        className={options?.className}
      />
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}
