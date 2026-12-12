# Classic Glass Classic / Translucent Glassmorphism — Source Reference

Ei document-ta **Classic Glass source code theke** banano. Generic onno website-er data, fake component, ba unrelated design system ekhane use kora hoyni.

Ei file-e Classic Glass-er actual:

- `ios-glass-canvas`
- `ios-glass-card`
- `ios-glass-nav`
- `ios-glass-panel`
- `ios-glass-popover`
- `ios-glass-tabbar`
- `ios-glass-band`
- `ios-glass-pill`
- `ios-glass-cta`
- `ios-glass-showcase`
- `ios-glass-squircle`
- `ios-glass-input`
- `IosGlassBackdrop`
- `BrandLogo` / `BrandMark`
- `IosIcon`
- `ScrollAnimation`
- `ScrollReveal`
- `ScrollParallax`
- `ScrollProgressBar`
- `ScrollToTopButton`
- signup/auth glass layout
- maintenance glass card animation

sobgulo-r source path, exact values, usage, ebong copy korar code ache.

Classic Glass repository URL ei file-e intentionally deya hoyni. Nicher source path-gulo original Classic Glass project-er internal path.

## 1. Classic Glass source map

| Feature | Original Classic Glass source |
|---|---|
| App/CSS bootstrap | `src/main.tsx`, `src/index.css` |
| Global glass route wrapper | `src/App.tsx`, `src/components/common/IosGlassBackdrop.tsx` |
| Brand logo | `src/components/common/BrandLogo.tsx` |
| Colored icon tile | `src/components/common/IosIcon.tsx` |
| Low-level scroll animation | `src/components/ui/scroll-animation.tsx` |
| Scroll utilities | `src/components/landing/ScrollMotion.tsx` |
| Signup/login glass page | `src/components/auth/GlassAuthExperience.tsx` |
| Auth glass primitives | `src/components/auth/AuthShell.tsx` |
| Maintenance glass page | `src/lib/maintenance.tsx` |
| Glass design tokens and classes | `src/index.css` |
| CSS/bootstrap entry | `src/main.tsx` |

## 2. Classic Glass dependency setup

Classic Glass source-e ei packages use hoy:

```json
{
  "dependencies": {
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1"
  }
}
```

Install command:

```bash
pnpm add lucide-react motion
```

Original Classic Glass bootstrap `src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from './astryx-themes';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <App />
    </Theme>
  </StrictMode>,
);
```

Jodi Astryx use na koren, tahole Astryx imports bad diye React root ebong `index.css` import rakhlei glass CSS kaj korbe.

## 3. Classic Glass global glass route behavior

Original `src/components/common/IosGlassBackdrop.tsx` route logic:

```tsx
import React from 'react';

const GLASS_BG_POSTER = '/assets/aistudio/auth-bg-poster.webp';

export function isPlatformGlassRoute(pathname: string): boolean {
  if (pathname === '/') return true;

  const platformPrefixes = [
    '/about',
    '/pricing',
    '/features',
    '/studio',
    '/templates',
    '/resources',
    '/legal',
    '/help',
    '/announcements',
    '/dashboard',
    '/admin',
  ];

  if (pathname.startsWith('/templates/preview/')) {
    return false;
  }

  return platformPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export const IosGlassBackdrop: React.FC = () => (
  <div className="ios-glass-global-backdrop" aria-hidden="true">
    <img
      src={GLASS_BG_POSTER}
      alt=""
      decoding="async"
      className="ios-glass-global-photo"
    />
    <div className="ios-glass-global-veil" />
    <div className="ios-glass-global-orb ios-glass-global-orb--sky" />
    <div className="ios-glass-global-orb ios-glass-global-orb--aqua" />
    <div className="ios-glass-global-orb ios-glass-global-orb--meadow" />
  </div>
);
```

`App.tsx`-er Classic Glass shell-e eta ei bhabe use hoy:

```tsx
const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const useGlobalGlass = isPlatformGlassRoute(pathname);

  return (
    <div className={`ios-app relative min-h-screen ${useGlobalGlass ? 'ios-glass-theme' : ''}`}>
      {useGlobalGlass && <IosGlassBackdrop />}
      <div className="relative z-10 min-h-screen">{children}</div>
      <PullToRefresh onRefresh={handleAppRefresh} />
    </div>
  );
};
```

Important source behavior:

- Backdrop fixed layer-e thake.
- Backdrop `pointer-events: none`.
- Page content `relative z-10`.
- Auth pages nijer full-bleed video backdrop use kore.
- Customer-facing `/site/:slug`, `/templates/preview/:id`, and `/:username` merchant theme preserve kore.

## 4. Exact Classic Glass global backdrop CSS

Nicher block-ta Classic Glass `src/index.css`-er exact global backdrop values follow kore:

```css
.ios-glass-global-backdrop {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background: linear-gradient(180deg, #CFE8FF 0%, #E7F3FF 48%, #DFF4EC 100%);
}

.ios-glass-global-photo {
  position: absolute;
  inset: -4%;
  width: 108%;
  height: 108%;
  object-fit: cover;
  object-position: center 42%;
  filter: blur(22px) saturate(132%) brightness(1.06);
  opacity: 0.62;
  transform: scale(1.04);
}

.ios-glass-global-veil {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(1100px 620px at 14% 8%, rgba(255, 255, 255, 0.72), transparent 68%),
    radial-gradient(920px 560px at 86% 18%, rgba(196, 229, 255, 0.52), transparent 66%),
    radial-gradient(960px 640px at 52% 96%, rgba(206, 244, 224, 0.44), transparent 70%),
    linear-gradient(
      180deg,
      rgba(241, 248, 255, 0.66) 0%,
      rgba(244, 249, 255, 0.72) 45%,
      rgba(238, 247, 246, 0.70) 80%,
      rgba(234, 245, 255, 0.76) 100%
    );
}

.ios-glass-global-orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(72px);
  opacity: 0.48;
  will-change: transform;
}

.ios-glass-global-orb--sky {
  top: -120px;
  left: -80px;
  width: 460px;
  height: 460px;
  background: radial-gradient(circle, rgba(0, 122, 255, 0.34) 0%, transparent 72%);
}

.ios-glass-global-orb--aqua {
  top: 26%;
  right: -120px;
  width: 520px;
  height: 520px;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.32) 0%, transparent 72%);
}

.ios-glass-global-orb--meadow {
  bottom: -140px;
  left: 28%;
  width: 540px;
  height: 420px;
  background: radial-gradient(circle, rgba(52, 199, 89, 0.24) 0%, transparent 72%);
}
```

## 5. Exact Classic Glass `ios-glass-canvas` and video backdrop

Original `src/index.css` canvas:

```css
.ios-glass-canvas {
  position: relative;
  min-height: 100vh;
  overflow-x: clip;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif;
  background-color: #2B8AE8;
  color: #1C1C1E;
}

.ios-glass-video-veil {
  background: linear-gradient(
    180deg,
    rgba(12, 34, 68, 0.24) 0%,
    rgba(12, 34, 68, 0.10) 40%,
    rgba(10, 28, 16, 0.34) 76%,
    rgba(8, 22, 12, 0.54) 100%
  );
}

@media (min-width: 1024px) {
  .ios-glass-video-veil {
    background:
      linear-gradient(
        90deg,
        rgba(8, 22, 46, 0.58) 0%,
        rgba(8, 22, 46, 0.38) 46%,
        rgba(8, 22, 46, 0.14) 100%
      ),
      linear-gradient(
        180deg,
        rgba(10, 26, 54, 0.20) 0%,
        rgba(10, 26, 54, 0.08) 45%,
        rgba(8, 22, 16, 0.42) 100%
      );
  }
}

.ios-glass-hero-text {
  text-shadow: 0 2px 16px rgba(10, 30, 68, 0.38);
}
```

Exact full-screen video structure from `GlassAuthExperience.tsx`:

```tsx
const AUTH_BG_VIDEO = '/assets/aistudio/motionsites-background-0d05813f_f20b016b.mp4';
const AUTH_BG_POSTER = '/assets/aistudio/auth-bg-poster.webp';

<div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
  <video
    src={AUTH_BG_VIDEO}
    poster={AUTH_BG_POSTER}
    autoPlay
    muted
    loop
    playsInline
    preload="auto"
    className="h-full w-full object-cover"
  />
  <div className="ios-glass-video-veil absolute inset-0" />
</div>
```

Plain CSS version:

```css
.brand-full-bleed-video {
  position: fixed;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}
```

## 6. Exact Classic Glass glass surface classes

### `ios-glass-card`

Main signup, success, maintenance, and centered content surface:

```css
.ios-glass-card {
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(28px) saturate(185%);
  -webkit-backdrop-filter: blur(28px) saturate(185%);
  border: 1px solid rgba(255, 255, 255, 0.90);
  border-radius: 28px;
  box-shadow:
    0 24px 56px -14px rgba(15, 23, 42, 0.20),
    0 8px 20px -6px rgba(0, 122, 255, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}
```

### `ios-glass-nav`

```css
.ios-glass-nav {
  background: rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(22px) saturate(185%);
  -webkit-backdrop-filter: blur(22px) saturate(185%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.76);
  box-shadow: 0 1px 0 rgba(15, 23, 42, 0.06);
}
```

### `ios-glass-panel`

```css
.ios-glass-panel {
  background: rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(26px) saturate(185%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  border-color: rgba(255, 255, 255, 0.86);
  box-shadow:
    0 20px 44px -16px rgba(15, 35, 66, 0.16),
    0 4px 12px -4px rgba(0, 122, 255, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}
```

### `ios-glass-popover`

```css
.ios-glass-popover {
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(28px) saturate(190%);
  -webkit-backdrop-filter: blur(28px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow:
    0 24px 52px -14px rgba(15, 35, 66, 0.22),
    0 6px 18px -6px rgba(0, 122, 255, 0.10),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}
```

### `ios-glass-tabbar`

```css
.ios-glass-tabbar {
  background: rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(24px) saturate(185%);
  -webkit-backdrop-filter: blur(24px) saturate(185%);
  border-top: 1px solid rgba(255, 255, 255, 0.86);
  box-shadow:
    0 -8px 26px -12px rgba(15, 35, 66, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}
```

### `ios-glass-band`

```css
.ios-glass-band {
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border-color: rgba(255, 255, 255, 0.78);
  box-shadow:
    0 12px 32px -18px rgba(15, 35, 66, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.86);
}
```

### `ios-glass-showcase`

Dark translucent compact surface:

```css
.ios-glass-showcase {
  background: rgba(12, 24, 44, 0.36);
  backdrop-filter: blur(22px) saturate(165%);
  -webkit-backdrop-filter: blur(22px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 24px;
  box-shadow:
    0 20px 44px -16px rgba(8, 18, 36, 0.38),
    inset 0 1px 0 rgba(255, 255, 255, 0.24);
}
```

## 7. Exact buttons, pills, inputs, and icon tiles

### `ios-glass-cta`

Original Classic Glass primary blue CTA:

```css
.ios-glass-cta {
  height: 52px;
  border-radius: 15px;
  background: linear-gradient(180deg, #1E8FFF 0%, #007AFF 58%, #006BE6 100%);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #FFFFFF;
  box-shadow:
    0 12px 24px -8px rgba(0, 122, 255, 0.45),
    0 3px 8px -2px rgba(0, 102, 204, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.36);
  transition: transform 140ms cubic-bezier(0.16, 1, 0.3, 1), filter 160ms ease, box-shadow 160ms ease, opacity 160ms ease;
}

.ios-glass-cta:hover:not(:disabled) {
  filter: brightness(1.04);
  box-shadow:
    0 14px 28px -8px rgba(0, 122, 255, 0.52),
    0 4px 10px -2px rgba(0, 102, 204, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.42);
}

.ios-glass-cta:active:not(:disabled) {
  transform: scale(0.98);
}

.ios-glass-cta:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}
```

Source usage from signup:

```tsx
<button
  type="submit"
  className="ios-glass-cta mt-1 flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
>
  <span>Create Brand Account</span>
  <ArrowRight className="h-4 w-4" aria-hidden="true" />
</button>
```

### `ios-glass-pill`

```css
.ios-glass-pill {
  height: 46px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.68);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.88);
  box-shadow:
    0 4px 12px -4px rgba(15, 23, 42, 0.08),
    0 1px 2px rgba(15, 23, 42, 0.04),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease, box-shadow 150ms ease;
}

.ios-glass-pill:hover {
  background: rgba(255, 255, 255, 0.88);
  transform: translateY(-1px);
}

.ios-glass-pill:active {
  transform: scale(0.98);
}
```

Maintenance status badge usage:

```tsx
<span className="inline-flex items-center gap-2 rounded-full border border-[#D8E0EA]/80 bg-white/55 px-3.5 py-1.5 text-[12px] font-semibold text-[#526174] backdrop-blur-md">
  <span className="h-2 w-2 animate-pulse rounded-full bg-[#FFB800]" aria-hidden="true" />
  Scheduled update
</span>
```

### `ios-glass-input`

```css
.ios-glass-input {
  height: 50px;
  border-radius: 14px;
  background: rgba(242, 242, 247, 0.75);
  border: 1px solid rgba(60, 60, 67, 0.10);
  color: #1C1C1E;
  transition: background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
}

.ios-glass-input::placeholder {
  color: #8E8E93;
}

.ios-glass-input:hover:not(:focus):not(:focus-within) {
  background: rgba(242, 242, 247, 0.92);
  border-color: rgba(60, 60, 67, 0.16);
}

.ios-glass-input:focus,
.ios-glass-input:focus-within {
  outline: none;
  background: rgba(255, 255, 255, 0.94);
  border-color: #007AFF;
  box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.18);
}
```

### `ios-glass-squircle`

```css
.ios-glass-squircle {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: linear-gradient(145deg, #1A8CFF 0%, #0066CC 100%);
  border: 1px solid rgba(255, 255, 255, 0.38);
  box-shadow:
    0 14px 28px -8px rgba(0, 102, 204, 0.52),
    0 4px 10px -2px rgba(0, 102, 204, 0.30),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.50);
}

.ios-glass-squircle--success {
  background: linear-gradient(145deg, #3ED868 0%, #28B44B 100%);
  border: 1px solid rgba(255, 255, 255, 0.42);
  box-shadow:
    0 14px 28px -8px rgba(52, 199, 89, 0.46),
    0 4px 10px -2px rgba(40, 180, 75, 0.24),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.48);
}
```

### `ios-glass-segmented` and `ios-glass-thumb`

```css
.ios-glass-segmented {
  background: rgba(255, 255, 255, 0.42);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.68);
  border-radius: 14px;
  padding: 4px;
  box-shadow:
    0 8px 24px -8px rgba(15, 23, 42, 0.14),
    inset 0 1px 1px rgba(255, 255, 255, 0.55);
}

.ios-glass-thumb {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.98);
  border-radius: 11px;
  box-shadow:
    0 3px 10px rgba(15, 23, 42, 0.12),
    0 1px 2px rgba(15, 23, 42, 0.06);
}
```

## 8. Exact Classic Glass icon system

Original file: `src/components/common/IosIcon.tsx`.

```tsx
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

export const IosIcon: React.FC<IosIconProps> = ({
  icon: Icon,
  color = 'blue',
  size = 'row',
  className = '',
  label,
}) => (
  <span
    className={`ios-icon-tile ${SIZE_CLASS[size]} ${COLOR_CLASS[color]} ${className}`.trim()}
    aria-hidden={label ? undefined : true}
    aria-label={label}
    role={label ? 'img' : undefined}
  >
    <Icon
      strokeWidth={2.15}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    />
  </span>
);
```

Exact semantic sizes from the source comments:

```text
micro:   20x20, radius 6px    inline chips and mobile policy tabs
compact: 26x26, radius 7.5px  toolbars and dense lists
row:     32x32, radius 9px    standard rows and sidebars
feature: 40x40, radius 11px   feature cards and builder widgets
```

Classic Glass-e common Lucide icons:

```tsx
import {
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Code2,
  FileText,
  Globe,
  LayoutGrid,
  LayoutTemplate,
  Lock,
  Mail,
  MoreHorizontal,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
```

Usage:

```tsx
<IosIcon icon={LayoutTemplate} color="blue" size="feature" />
<IosIcon icon={Sparkles} color="green" size="row" />
<IosIcon icon={ShieldCheck} color="teal" size="compact" label="Secure" />
```

## 9. Exact Classic Glass logo API

Original file: `src/components/common/BrandLogo.tsx`.

```tsx
export type BrandLogoSize = 'inline' | 'sm' | 'md' | 'lg' | 'xl';
export type BrandLogoTone = 'dark' | 'light' | 'current';

interface BrandLogoProps {
  className?: string;
  size?: BrandLogoSize;
  showTagline?: boolean;
  tone?: BrandLogoTone;
  dotColor?: string;
}
```

Exact source values:

```tsx
const SVG_SIZES: Record<BrandLogoSize, string> = {
  inline: 'h-[0.98em] w-auto align-[-0.07em]',
  sm: 'h-[20px] w-auto',
  md: 'h-[28px] sm:h-[30px] w-auto',
  lg: 'h-[38px] w-auto',
  xl: 'h-[52px] w-auto',
};

export const BRAND_LOGO_DOT = {
  cx: 212.89,
  cy: 46.27,
  r: 40.84,
  fill: '#1044FC',
} as const;
```

Exact usage examples from Classic Glass:

```tsx
<BrandLogo size="md" tone="dark" />
<BrandLogo size="lg" tone="light" showTagline />
<BrandLogo size="inline" tone="current" />
<BrandLogo size="sm" tone="dark" dotColor="#FFFFFF" />
```

Brand text replacement helper:

```tsx
import { renderBrandText } from '../components/common/BrandLogo';

const rendered = renderBrandText('Build with Classic Glass', {
  tone: 'current',
});
```

`BrandMark` is the inline wrapper:

```tsx
<BrandMark tone="current" />
```

Logo source-er SVG path geometry original `BrandLogo.tsx`-e single source of truth hisebe ache. Onno website-e exact logo reuse korte hole oi component-er full `BRAND_LETTER_PATHS` object copy korte hobe; visual logo-r jonno text diye approximate logo banaben na.

## 10. Exact Classic Glass low-level scroll animation

Original file: `src/components/ui/scroll-animation.tsx`.

```tsx
import { cn } from '../../lib/utils';
import {
  motion,
  type HTMLMotionProps,
  type SVGMotionProps,
  type TargetAndTransition,
  type Variant,
  type Variants,
} from 'motion/react';
import React, { forwardRef } from 'react';

export type Direction = 'up' | 'down' | 'left' | 'right';

const generateVariants = (
  direction: Direction,
  distance = 100,
): { hidden: TargetAndTransition; visible: TargetAndTransition } => {
  const isHorizontal = direction === 'left' || direction === 'right';
  const value = direction === 'right' || direction === 'down' ? distance : -distance;

  return {
    hidden: isHorizontal
      ? { filter: 'blur(10px)', opacity: 0, x: value }
      : { filter: 'blur(10px)', opacity: 0, y: value },
    visible: {
      filter: 'blur(0px)',
      opacity: 1,
      ...(isHorizontal ? { x: 0 } : { y: 0 }),
      transition: {
        duration: 0.5,
        ease: 'easeOut',
      },
      transitionEnd: {
        filter: 'none',
      },
    },
  };
};

const defaultViewport = { amount: 0.3, margin: '0px 0px -200px 0px' };

type MotionComponentProps = HTMLMotionProps<'div'> & Partial<SVGMotionProps<any>>;

export interface ScrollAnimationProps extends Omit<MotionComponentProps, 'children'> {
  children: React.ReactNode;
  className?: string;
  variants?: {
    hidden?: Variant;
    visible?: Variant;
  };
  viewport?: {
    amount?: number | 'some' | 'all';
    margin?: string;
    once?: boolean;
  };
  delay?: number;
  direction?: Direction;
  distance?: number;
}

const ScrollAnimation = forwardRef<HTMLDivElement, ScrollAnimationProps>(
  (
    {
      children,
      className,
      variants,
      viewport = defaultViewport,
      delay = 0,
      direction = 'down',
      distance = 100,
      ...rest
    },
    ref,
  ) => {
    const generated = generateVariants(direction, distance);
    const hiddenVariant: Variant = variants?.hidden ?? generated.hidden;
    const rawVisible: Variant = variants?.visible ?? generated.visible;

    const visibleVariant: Variant =
      typeof rawVisible === 'function'
        ? rawVisible
        : {
            ...rawVisible,
            transition: {
              ...(rawVisible.transition ?? {}),
              delay,
            },
          };

    const modifiedVariants: Variants = {
      hidden: hiddenVariant,
      visible: visibleVariant,
    };

    return (
      <motion.div
        ref={ref}
        whileInView="visible"
        initial="hidden"
        variants={modifiedVariants}
        viewport={viewport}
        className={cn(className)}
        {...rest}
      >
        {children}
      </motion.div>
    );
  },
);

ScrollAnimation.displayName = 'ScrollAnimation';

export { ScrollAnimation };
export default ScrollAnimation;
```

Behavior:

- `up`: নিচ থেকে উঠে আসে.
- `down`: উপর থেকে নামে.
- `left`: বাম দিক থেকে আসে.
- `right`: ডান দিক থেকে আসে.
- Hidden state-e `blur(10px)` and `opacity: 0`.
- Visible state-e blur remove hoy.
- Default viewport: `amount: 0.3`, bottom margin `-200px`.
- Default distance: `100`.
- Default duration: `0.5s`.

Usage:

```tsx
<ScrollAnimation direction="up" distance={48} delay={0.1}>
  <section className="ios-glass-card">Animated card</section>
</ScrollAnimation>
```

## 11. Exact Classic Glass scroll utilities

Original file: `src/components/landing/ScrollMotion.tsx`.

### `ScrollReveal`

Classic Glass wrapper `ScrollAnimation` use kore:

```tsx
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  distance = 36,
  amount = 0.06,
  margin = '0px 0px 40px 0px',
  direction,
  once = true,
}) => {
  const scrollDir = useScrollDirection();
  const resolvedDirection: Direction = direction ?? scrollDir;

  return (
    <ScrollAnimation
      direction={resolvedDirection}
      distance={distance}
      delay={delay}
      viewport={{ once, amount, margin }}
      className={className}
    >
      {children}
    </ScrollAnimation>
  );
};
```

Exact props:

```text
children:  React.ReactNode
className: string, default ''
delay:     number, default 0
distance:  number, default 36
amount:    number, default 0.06
margin:    string, default '0px 0px 40px 0px'
direction: 'left' | 'right' | 'up' | 'down'
once:      boolean, default true
```

Usage:

```tsx
<ScrollReveal direction="left" delay={0.08} distance={36}>
  <div className="ios-glass-card">Feature section</div>
</ScrollReveal>
```

Direction omit korle Classic Glass current window scroll direction follow kore.

### `ScrollProgressBar`

Exact source behavior:

```tsx
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-16 left-0 right-0 z-40 h-[2px] bg-[#007AFF] pointer-events-none"
    />
  );
};
```

### `ScrollParallax`

Exact source behavior:

```tsx
export const ScrollParallax: React.FC<ScrollParallaxProps> = ({
  children,
  className = '',
  offset = 26,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const rawY = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const y = useSpring(rawY, { stiffness: 160, damping: 28, mass: 0.35 });

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
};
```

Usage:

```tsx
<ScrollParallax offset={26} className="overflow-hidden">
  <div className="ios-glass-card">Parallax content</div>
</ScrollParallax>
```

### `ScrollToTopButton`

Classic Glass exact behavior:

```tsx
export const ScrollToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll back to top"
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="ios-glass-popover fixed right-4 bottom-20 md:bottom-6 md:right-6 z-40 inline-flex items-center justify-center w-11 h-11 rounded-full text-[#111827] hover:text-[#007AFF] transition-colors"
        >
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
```

## 12. Exact maintenance page composition

Original file: `src/lib/maintenance.tsx`.

Maintenance page-er key structure:

```tsx
<main className="ios-glass-canvas flex min-h-screen flex-col overflow-x-clip">
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <video
      src="/assets/maintenance/maintenance-bg.mp4"
      poster="/assets/maintenance/maintenance-poster.webp"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      className="h-full w-full object-cover"
    />
    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(236,248,255,0.56),rgba(247,252,255,0.28)_48%,rgba(242,250,229,0.48))]" />
  </div>

  <section className="relative z-10 flex min-h-screen items-center justify-center px-5 py-8 sm:px-6">
    <motion.article
      initial={{ opacity: 0, y: 22, scale: 0.975 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="ios-glass-card w-full max-w-xl p-8 sm:p-10"
      aria-labelledby="maintenance-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.42, ease: 'easeOut' }}
        className="flex items-center justify-between gap-3"
      >
        <BrandLogo size="md" tone="dark" />
        <span className="inline-flex items-center gap-2 rounded-full border border-[#D8E0EA]/80 bg-white/55 px-3.5 py-1.5 text-[12px] font-semibold text-[#526174] backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#FFB800]" aria-hidden="true" />
          Scheduled update
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22, duration: 0.48, ease: 'easeOut' }}
        className="mt-20 max-w-lg sm:mt-24"
      >
        <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#1769D2]">
          We&apos;ll be back shortly
        </p>
        <h1
          id="maintenance-title"
          className="mt-3 whitespace-nowrap text-[clamp(26px,7.5vw,56px)] font-bold leading-[1.04] tracking-[-0.055em] text-[#10213F]"
        >
          Making Classic Glass better.
        </h1>
        <p className="mt-5 max-w-md text-[15px] leading-7 text-[#526784] sm:text-[16px]">
          {message || DEFAULT_MAINTENANCE_MESSAGE}
        </p>
      </motion.div>

      <motion.button
        type="button"
        onClick={() => window.location.reload()}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.34, duration: 0.44, ease: 'easeOut' }}
        className="ios-glass-cta mt-10 flex w-full items-center justify-center text-[15px] font-bold"
      >
        Try again
      </motion.button>

      <motion.button
        type="button"
        onClick={handleStatusTap}
        aria-label="Maintenance status"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.44, duration: 0.42, ease: 'easeOut' }}
        className="mt-10 flex w-full cursor-default items-start gap-3 border-t border-[#DCE7F4]/90 pt-5 text-left text-[12px] leading-5 text-[#68809D]"
      >
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#34C759]" aria-hidden="true" />
        <span>Your account and websites are safe. We&apos;re applying a short platform update.</span>
      </motion.button>
    </motion.article>
  </section>
</main>
```

Maintenance logic-er actual hidden admin gesture-o source-e ache:

```tsx
const handleStatusTap = () => {
  setTapCount((current) => {
    const next = current + 1;
    if (next >= 5) {
      window.clearTimeout(resetTimer.current ?? undefined);
      navigate('/admin');
      return 0;
    }
    return next;
  });

  window.clearTimeout(resetTimer.current ?? undefined);
  resetTimer.current = window.setTimeout(() => setTapCount(0), 1400);
};
```

## 13. Exact signup/auth glass structure

Original `src/components/auth/GlassAuthExperience.tsx`-er outer structure:

```tsx
return (
  <div className="ios-glass-canvas flex flex-col overflow-x-clip">
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <video
        src={AUTH_BG_VIDEO}
        poster={AUTH_BG_POSTER}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="h-full w-full object-cover"
      />
      <div className="ios-glass-video-veil absolute inset-0" />
    </div>

    <header className="ios-glass-nav sticky top-0 z-30">
      {/* Mobile and desktop auth navigation */}
    </header>

    <main className="relative z-10 mx-auto flex w-full flex-1 flex-col justify-center px-4 pt-8 pb-12 sm:px-6 sm:pt-10 sm:pb-14 lg:px-8 lg:py-10">
      <section className="ios-glass-card p-6 sm:p-8">
        {/* Signup form */}
      </section>
    </main>
  </div>
);
```

Signup form-er exact input example:

```tsx
<input
  id="auth-signup-password"
  type={showPassword ? 'text' : 'password'}
  required
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  placeholder="Create a password"
  autoComplete="new-password"
  className="ios-glass-input w-full pl-11 pr-11 text-[15px]"
/>
```

Signup OAuth glass pills:

```tsx
<div className="grid grid-cols-3 gap-2.5">
  <button type="button" className="ios-glass-pill flex items-center justify-center gap-2 px-2 text-[14px] font-medium text-[#1C1C1E]">
    Google
  </button>
  <button type="button" className="ios-glass-pill flex items-center justify-center gap-2 px-2 text-[14px] font-medium text-[#1C1C1E]">
    GitHub
  </button>
  <button type="button" className="ios-glass-pill flex items-center justify-center gap-2 px-2 text-[14px] font-medium text-[#1C1C1E]">
    Discord
  </button>
</div>
```

## 14. Classic Glass color and spacing data

Source-e repeatedly use kora values:

```text
#007AFF  iOS blue / CTA / focus border
#006BE6  CTA lower blue
#1E8FFF  CTA highlight blue
#1C1C1E  primary dark text
#6E6E73  secondary gray text
#8E8E93  placeholder / muted icon
#34C759  success green
#248A3D  dark success text
#1769D2  eyebrow and maintenance blue
#10213F  maintenance heading navy
#526784  maintenance paragraph
#68809D  maintenance status text
#FFB800  scheduled update dot
#1044FC  Classic Glass logo dot
#CFE8FF  glass background sky
#DFF4EC  glass background meadow
```

Source spacing patterns:

```text
Card radius:       28px
Nav blur:          22px
Card blur:         28px
Panel blur:        26px
Popover blur:      28px
Pill blur:         14px
Showcase blur:     22px
CTA height:        52px
Input height:      50px
Pill height:       46px
Squircle:          64x64px
Mobile card pad:   24px approximately
Desktop card pad:  32px-40px
```

## 15. Accessibility behavior in Classic Glass source

Classic Glass source-e ei rules maintain kora hoy:

```tsx
// Decorative backdrop
<div aria-hidden="true">
  <img src="..." alt="" />
</div>

// Icon-only button
<button type="button" aria-label="Scroll back to top">
  <ArrowUp aria-hidden="true" />
</button>

// Status/semantic icon tile
<IosIcon icon={ShieldCheck} color="teal" size="row" label="Secure" />
```

Reduced motion CSS block:

```css
@media (prefers-reduced-motion: reduce) {
  .animate-marquee,
  .ios-glass-orb--blue,
  .ios-glass-orb--indigo,
  .ios-glass-orb--cyan {
    animation: none;
  }
}
```

Motion component use korle user preference respect korun:

```tsx
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

<motion.div
  initial={reduced ? false : { opacity: 0, y: 22 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: reduced ? 0 : 0.6 }}
/>
```

## 16. Classic Glass asset paths

Classic Glass source-e glass/auth/splash visual assets-er path:

```text
/assets/aistudio/auth-bg-poster.webp
/assets/aistudio/motionsites-background-0d05813f_f20b016b.mp4
/assets/aistudio/splash-poster.webp
/assets/aistudio/motionsites-background-1ed54127_db250406.mp4
/assets/maintenance/maintenance-poster.webp
/assets/maintenance/maintenance-bg.mp4
```

Onno website-e ei exact asset path thakbe na. Nijer public asset path boshiye din, kintu component structure ebong CSS class unchanged rakhte paren.

## 17. Initial HTML fallback fix from Classic Glass

Classic Glass-e CSS/React load howar age poster jeno native `480x272` rectangle hoye na jay, `index.html` fallback-e inline viewport sizing use kora hoy:

```html
<body style="margin:0; min-width:320px; background:#02040A">
  <div id="root" style="min-height:100vh">
    <div
      style="position:relative; min-height:100vh; display:flex; align-items:center; justify-content:center; overflow:hidden; background:#02040A; padding:0 24px"
    >
      <img
        src="/assets/aistudio/splash-poster.webp"
        alt=""
        aria-hidden="true"
        style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none"
      />
      <div
        style="position:absolute; inset:0; background:rgba(0,0,0,.15); pointer-events:none"
        aria-hidden="true"
      ></div>
    </div>
  </div>
</body>
```

Ei inline style-gulo critical fallback-er jonno. Main React CSS load howar por normal classes active hoy.

## 18. Copy করার minimum set

Shudhu Classic Glass-er glass card + animation use korte chaile minimum ei 4-ta part copy korun:

```text
1. src/index.css-er ios-glass-canvas + ios-glass-card + ios-glass-cta blocks
2. src/components/common/IosGlassBackdrop.tsx
3. src/components/landing/ScrollMotion.tsx-er ScrollReveal
4. lucide-react + motion dependency
```

Exact full Classic Glass UI stack chaile nicher source files preserve korun:

```text
src/index.css
src/components/common/IosGlassBackdrop.tsx
src/components/common/BrandLogo.tsx
src/components/common/IosIcon.tsx
src/components/ui/scroll-animation.tsx
src/components/landing/ScrollMotion.tsx
src/components/auth/GlassAuthExperience.tsx
src/lib/maintenance.tsx
```

## 19. Official package and platform links

Ei links-gulo Classic Glass source-e use kora package/platform-er official documentation:

- [React documentation](https://react.dev/)
- [Lucide React documentation](https://lucide.dev/guide/packages/lucide-react)
- [Lucide icon catalog](https://lucide.dev/icons/)
- [Motion React quick start](https://motion.dev/docs/react-quick-start)
- [Motion scroll animations](https://motion.dev/docs/react-scroll-animations)
- [Motion `useScroll`](https://motion.dev/docs/react-use-scroll)
- [Motion `useSpring`](https://motion.dev/docs/react-use-spring)
- [Motion `useTransform`](https://motion.dev/docs/react-use-transform)
- [Motion `AnimatePresence`](https://motion.dev/docs/react-animate-presence)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [MDN `backdrop-filter`](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter)
- [MDN `object-fit`](https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit)
- [MDN `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- [WCAG accessibility guidelines](https://www.w3.org/WAI/standards-guidelines/wcag/)

## 20. Source accuracy note

Ei document-er values, class names, component names, animation defaults, asset paths, and code patterns Classic Glass source structure follow kore likha. Generic example-er jaygay Classic Glass-er actual class and component naming use kora hoyeche.


## 21. Exact `ios-icon-tile` CSS from Classic Glass

আগের sections-e `IosIcon` React wrapper chhilo. Ei section-e tar matching `src/index.css` tile CSS-o deya holo. `IosIcon` properly render korte wrapper ebong ei CSS duita-i lagbe.

```css
.ios-app svg.lucide {
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ios-icon-tile {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  color: #FFFFFF;
  isolation: isolate;
}

.ios-icon-tile::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.44) 0%,
    rgba(255, 255, 255, 0.10) 48%,
    rgba(255, 255, 255, 0.0) 54%
  ) !important;
  pointer-events: none;
  z-index: 1;
}

.ios-icon-tile svg {
  position: relative;
  z-index: 2;
  width: 17.5px;
  height: 17.5px;
  stroke-width: 2.15;
  color: #FFFFFF;
  filter: drop-shadow(0 1px 1.25px rgba(0, 0, 0, 0.18));
}

.ios-icon-tile--feature { width: 40px; height: 40px; border-radius: 11px; }
.ios-icon-tile--feature svg { width: 21px; height: 21px; stroke-width: 2.1; }
.ios-icon-tile--compact { width: 26px; height: 26px; border-radius: 7.5px; }
.ios-icon-tile--compact svg { width: 14.5px; height: 14.5px; stroke-width: 2.15; }
.ios-icon-tile--micro { width: 20px; height: 20px; border-radius: 6px; }
.ios-icon-tile--micro svg { width: 11.5px; height: 11.5px; stroke-width: 2.25; }

.ios-icon-tile--blue {
  background-color: #007AFF;
  background-image: linear-gradient(180deg, #3DA2FF 0%, #007AFF 56%, #005CE6 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(0, 122, 255, 0.46),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.52),
    inset 0 -1px 0.5px rgba(0, 48, 128, 0.22) !important;
}

.ios-icon-tile--green {
  background-color: #34C759;
  background-image: linear-gradient(180deg, #5EE37E 0%, #34C759 56%, #20A342 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(52, 199, 89, 0.44),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.52),
    inset 0 -1px 0.5px rgba(16, 92, 36, 0.22) !important;
}

.ios-icon-tile--purple {
  background-color: #AF52DE;
  background-image: linear-gradient(180deg, #CF76FA 0%, #AF52DE 56%, #8C33BA 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(175, 82, 222, 0.44),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.50),
    inset 0 -1px 0.5px rgba(84, 20, 118, 0.22) !important;
}

.ios-icon-tile--indigo {
  background-color: #5856D6;
  background-image: linear-gradient(180deg, #7D7BF7 0%, #5856D6 56%, #3E3CB5 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(88, 86, 214, 0.45),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.50),
    inset 0 -1px 0.5px rgba(34, 32, 112, 0.24) !important;
}

.ios-icon-tile--orange {
  background-color: #FF9500;
  background-image: linear-gradient(180deg, #FFB845 0%, #FF9500 56%, #DE7900 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(255, 149, 0, 0.44),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.54),
    inset 0 -1px 0.5px rgba(145, 72, 0, 0.22) !important;
}

.ios-icon-tile--teal {
  background-color: #30B0C7;
  background-image: linear-gradient(180deg, #64D2FF 0%, #30B0C7 56%, #1B8FA6 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(48, 176, 199, 0.44),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.54),
    inset 0 -1px 0.5px rgba(14, 88, 104, 0.22) !important;
}

.ios-icon-tile--red {
  background-color: #FF3B30;
  background-image: linear-gradient(180deg, #FF6961 0%, #FF3B30 56%, #D62218 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(255, 59, 48, 0.44),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.50),
    inset 0 -1px 0.5px rgba(128, 16, 12, 0.24) !important;
}

.ios-icon-tile--gray {
  background-color: #8E8E93;
  background-image: linear-gradient(180deg, #AEAEB2 0%, #8E8E93 56%, #68686E 100%) !important;
  box-shadow:
    0 4px 10px -3px rgba(72, 72, 78, 0.36),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.48),
    inset 0 -1px 0.5px rgba(36, 36, 42, 0.24) !important;
}
```

## 22. Exact Classic Glass logo geometry and render code

Original `BrandLogo.tsx`-er full logo data. Ei path values bad dile logo-r shape exact thakbe na.

```tsx
export const BRAND_LOGO_DOT = {
  cx: 212.89,
  cy: 46.27,
  r: 40.84,
  fill: '#1044FC',
} as const;

export const BRAND_LETTER_PATHS = {
  l: 'M6.4 28.0L7.0 27.5L63.0 27.5L64.3 28.0L64.3 260.0L65.0 260.7L187.0 260.8L187.4 262.0L187.4 294.0L186.7 295.0L175.0 300.5L159.0 309.3L6.6 309.0Z',
  i: 'M190.8 101.0L192.0 100.5L246.0 100.5L247.3 101.0L247.3 277.0L244.0 278.3L235.0 279.6L221.0 282.7L199.0 289.7L192.0 292.7L190.8 292.0Z',
  n: 'M371.9 98.0L380.0 97.5L388.0 97.8L401.0 99.7L410.0 102.8L418.0 106.6L427.0 112.8L434.2 120.0L438.2 125.0L443.2 133.0L447.5 143.0L450.3 153.0L452.1 165.0L452.5 174.0L452.6 308.0L451.7 309.0L400.0 309.3L397.0 308.8L396.3 308.0L396.3 187.0L395.4 176.0L394.3 171.0L391.2 163.0L386.3 156.0L380.0 150.8L374.0 147.8L367.0 145.7L358.0 145.0L350.0 145.6L346.0 146.6L338.0 149.6L333.0 152.8L326.7 159.0L322.7 165.0L320.6 170.0L318.7 177.0L317.6 186.0L317.6 281.0L317.0 281.8L302.0 278.7L294.0 277.7L282.0 276.5L262.0 276.6L261.3 276.0L261.3 101.0L262.0 100.5L314.0 100.5L314.9 101.0L315.5 139.0L316.0 140.1L320.7 131.0L327.6 121.0L336.0 112.5L341.0 108.6L349.0 103.9L355.0 101.6L361.0 99.7Z',
  k: 'M466.6 28.0L468.0 27.5L522.0 27.5L522.9 28.0L522.9 180.0L524.0 180.7L526.0 180.5L527.4 179.0L595.0 100.6L659.0 100.5L660.3 101.0L582.0 191.0L592.4 206.0L592.2 207.0L583.0 211.9L570.0 219.8L558.0 227.7L548.0 235.2L547.0 235.4L546.6 235.0L539.0 224.5L523.3 242.0L522.9 243.0L522.9 255.0L522.5 256.0L485.0 291.3L477.0 297.3L467.0 303.2L466.6 302.0Z M618.3 247.0L620.0 246.4L621.0 247.0L662.4 306.0L664.0 309.2L599.0 309.3L596.6 307.0L575.7 277.0L574.5 275.0L574.5 274.0L595.0 259.7L605.0 253.7Z',
  o: 'M730.0 98.0L742.0 97.5L757.0 98.4L765.0 99.7L778.0 102.8L790.0 107.7L802.0 114.7L811.0 121.7L818.3 129.0L825.4 138.0L831.4 148.0L837.2 161.0L840.3 171.0L843.3 187.0L844.3 198.0L844.3 213.0L842.9 226.0L842.0 226.4L825.0 214.7L813.0 207.7L797.0 199.7L787.0 195.7L785.3 185.0L782.4 174.0L778.4 165.0L775.4 160.0L770.5 154.0L763.0 147.9L757.0 144.7L749.0 142.5L741.0 142.1L734.0 142.6L729.0 143.7L722.0 146.6L716.0 150.7L710.7 156.0L705.7 163.0L701.8 171.0L698.6 181.0L698.0 181.7L685.0 182.0L667.0 183.7L654.0 185.7L640.0 188.8L639.5 188.0L639.7 186.0L641.6 175.0L643.7 167.0L647.6 156.0L650.9 149.0L656.8 139.0L666.0 127.5L673.0 120.8L681.0 114.6L695.0 106.7L705.0 102.8L713.0 100.7L723.0 98.7Z M679.3 230.0L698.0 229.1L704.5 246.0L710.7 255.0L715.0 259.3L719.0 262.2L722.0 264.2L727.0 266.4L735.0 268.1L742.0 268.6L752.0 267.3L759.0 265.1L765.0 261.5L771.0 256.4L775.3 251.0L778.8 245.0L780.0 243.8L790.0 248.9L802.0 255.9L819.0 267.8L825.0 273.0L822.3 277.0L816.3 284.0L812.0 288.2L803.0 295.4L791.0 302.5L777.0 308.1L770.0 310.2L758.0 312.4L742.0 313.3L725.0 312.4L710.0 309.4L698.0 305.3L686.0 299.4L677.0 293.3L671.0 288.3L664.8 282.0L657.6 273.0L651.6 263.0L645.7 250.0L642.6 240.0L642.3 238.0L643.0 237.3L652.0 234.7L665.0 231.8Z',
  s: 'M920.5 98.0L941.0 97.7L959.0 99.7L975.0 103.8L986.0 108.6L997.0 115.7L1001.0 119.2L1008.3 127.0L1011.3 131.0L1016.2 140.0L1019.1 148.0L1020.3 153.0L1020.7 156.0L1020.0 156.4L971.0 163.3L966.2 153.0L962.0 148.0L958.0 144.6L953.0 141.7L948.0 139.7L942.0 138.6L934.0 138.0L925.0 138.7L917.0 140.8L913.0 142.6L907.0 147.0L903.7 151.0L902.5 154.0L901.6 159.0L902.6 165.0L905.5 170.0L912.0 175.4L922.0 179.4L967.0 188.6L980.0 191.8L993.0 196.6L1003.0 201.8L1012.0 208.8L1018.2 216.0L1021.2 221.0L1023.3 226.0L1025.3 233.0L1026.4 240.0L1026.4 247.0L1025.5 256.0L1023.3 265.0L1020.3 272.0L1015.3 280.0L1007.0 289.3L1001.0 294.3L992.0 300.0L981.0 305.3L972.0 308.4L960.0 311.3L945.0 313.1L930.0 313.3L902.4 282.0L887.2 266.0L867.5 247.0L893.0 243.4L895.5 250.0L898.6 256.0L902.5 261.0L909.0 266.2L915.0 269.3L923.0 271.4L933.0 272.3L941.0 272.0L950.0 270.4L956.0 268.2L959.8 266.0L965.1 261.0L968.3 255.0L968.7 250.0L968.2 246.0L967.1 243.0L965.0 240.0L958.0 234.7L948.0 230.6L898.0 220.2L886.0 216.4L875.0 211.3L867.0 206.3L862.0 202.2L854.7 194.0L849.6 185.0L846.6 175.0L845.6 169.0L845.4 162.0L845.9 154.0L847.7 145.0L851.6 135.0L856.8 127.0L862.0 121.3L871.0 113.7L879.0 108.9L886.0 105.6L898.0 101.8L907.0 99.7Z',
} as const;

const BRAND_WORDMARK_PATH = `${BRAND_LETTER_PATHS.l} ${BRAND_LETTER_PATHS.i} ${BRAND_LETTER_PATHS.n} ${BRAND_LETTER_PATHS.k} ${BRAND_LETTER_PATHS.o} ${BRAND_LETTER_PATHS.s}`;
```

Render implementation:

```tsx
const SVG_SIZES: Record<BrandLogoSize, string> = {
  inline: 'h-[0.98em] w-auto align-[-0.07em]',
  sm: 'h-[20px] w-auto',
  md: 'h-[28px] sm:h-[30px] w-auto',
  lg: 'h-[38px] w-auto',
  xl: 'h-[52px] w-auto',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 'md',
  showTagline = false,
  tone = 'dark',
  dotColor,
}) => {
  const wordmarkFill =
    tone === 'current' ? 'currentColor' : tone === 'light' ? '#FFFFFF' : '#050505';
  const resolvedDotFill = dotColor ?? BRAND_LOGO_DOT.fill;

  return (
    <span className={`inline-flex items-center select-none shrink-0 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1033 320"
        role="img"
        aria-label="Brand Logo"
        className={`brand-logo-svg block shrink-0 ${SVG_SIZES[size]}`}
      >
        <circle
          cx={BRAND_LOGO_DOT.cx}
          cy={BRAND_LOGO_DOT.cy}
          r={BRAND_LOGO_DOT.r}
          fill={resolvedDotFill}
          className="brand-logo-dot"
        />
        <path fill={wordmarkFill} fillRule="evenodd" d={BRAND_WORDMARK_PATH} />
      </svg>
      {showTagline && (
        <span className="text-[11px] tracking-[0.04em] uppercase font-medium ml-2 whitespace-nowrap text-[#6B7280]">
          Smart Business Page
        </span>
      )}
    </span>
  );
};

export const BrandMark: React.FC<{
  className?: string;
  tone?: BrandLogoTone;
  dotColor?: string;
}> = ({ className = '', tone = 'current', dotColor }) => (
  <BrandLogo size="inline" tone={tone} dotColor={dotColor} className={className} />
);
```

## 23. Completeness status

Ekhon ei single file-e listed Classic Glass system-er jonno source-backed code ache:

```text
[done] ios-glass-canvas
[done] ios-glass-card
[done] ios-glass-nav
[done] ios-glass-panel
[done] ios-glass-popover
[done] ios-glass-tabbar
[done] ios-glass-band
[done] ios-glass-pill
[done] ios-glass-cta
[done] ios-glass-showcase
[done] ios-glass-squircle
[done] ios-glass-input
[done] IosGlassBackdrop
[done] BrandLogo / BrandMark
[done] Full Classic Glass logo path data
[done] IosIcon React wrapper
[done] Full ios-icon-tile CSS
[done] ScrollAnimation
[done] ScrollReveal
[done] ScrollParallax
[done] ScrollProgressBar
[done] ScrollToTopButton
[done] Signup/auth glass layout
[done] Maintenance glass card animation
```

