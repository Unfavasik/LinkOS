# Universal iOS Classic Glass Design System & Motion Specification (`universal.md`)

> **How to use this file:** Drop this `universal.md` file into any web project (or attach it to your AI coding prompt) to recreate this exact **Apple iOS Classic Frosted Liquid-Glass** aesthetic—complete with typography, color tokens, ambient glass backdrop, glossy squircle icons, cards, buttons, forms, navigation bars, floating mobile dock, drawers, badges, skeletons, pull-to-refresh, motion springs, and scroll effects.
>
> **Brand-Neutral Rule:** This specification contains zero brand-specific names or assets. Replace `YourBrand` and placeholder links/icons with your own application's identity.

---

## 1. Tech Stack & Setup Contract

- **Framework:** React 18/19 + TypeScript + Vite (or Next.js App Router)
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";`) + the complete CSS token & glass system in **Section 11**
- **Icons:** `lucide-react` (always rounded caps & joins: `strokeLinecap="round"`, `strokeLinejoin="round"`)
- **Motion & Scroll:** `motion` (`motion/react` — wrap root app in `<MotionConfig reducedMotion="user">`)
- **Fonts:**
  - **UI & Display:** Native Apple SF Pro stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif`)
  - **Monospace (URLs, code, KPIs, badges):** `IBM Plex Mono` (`400`, `500`, `600`) loaded via Google Fonts

### Required Packages
```bash
npm install tailwindcss @tailwindcss/vite motion lucide-react
```

### HTML Entry Setup (`index.html`)
```html
<meta name="theme-color" content="#F2F2F7" />
<body class="bg-[#F2F2F7] text-[#1C1C1E] antialiased selection:bg-[#007AFF] selection:text-white">
  <div id="root"></div>
</body>
```

### Root App Wrapper
Wrap the entire application in:
```tsx
<MotionConfig reducedMotion="user">
  <div className="ios-app ios-glass-theme relative min-h-screen">
    <IosGlassBackdrop />
    <div className="relative z-10 min-h-screen">{children}</div>
    <PullToRefresh onRefresh={handleRefresh} />
  </div>
</MotionConfig>
```

---

## 2. Color Palette & Design Tokens

### Semantic System Palette
| Role | Token | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| Primary Accent | `--ios-blue` | `#007AFF` | Primary CTAs, active tabs, links, focus rings, progress bars |
| Success | `--ios-green` | `#34C759` | Live status, completed uploads, positive badges |
| Purple Accent | `--ios-purple` | `#AF52DE` | Studio/creative squircle icons, secondary highlights |
| Indigo Accent | `--ios-indigo` | `#5856D6` | Support/tickets, popular promo badges, gradient endpoints |
| Warning / Pro | `--ios-orange` | `#FF9500` | Pro corner ribbons, admin badges, highlights |
| Info / Teal | `--ios-teal` | `#30B0C7` | Help, websites, customer/directory icons |
| Destructive | `--ios-red` | `#FF3B30` | Cancel CTAs, suspended ribbons, errors, destructive actions |
| Neutral Gray | `--ios-gray` | `#8E8E93` | Placeholders, secondary icons, subtle labels |

### Surfaces, Ink & Dividers
| Role | Token | Value |
| :--- | :--- | :--- |
| Page Canvas Fallback | `--ios-background` | `#F2F2F7` |
| Solid Card Surface | `--ios-card` | `#FFFFFF` |
| Frosted Glass Card | — | `rgba(255, 255, 255, 0.72)` + `backdrop-filter: blur(22px) saturate(185%)` |
| Frosted Glass Border | — | `1px solid rgba(255, 255, 255, 0.86)` |
| Hairline Divider | `--ios-divider` | `#E5E5EA` (or `rgba(0, 0, 0, 0.06)` inside glass cards) |
| Display Heading Ink | `--ios-heading` | `#111827` |
| Primary Ink | `--ios-ink` | `#1C1C1E` |
| Body Ink | `--ios-body` | `#3C3C43` |
| Muted Secondary Ink | `--ios-muted` | `#6B7280` |
| Chevron / Disclosure | `--ios-chevron` | `#C7C7CC` |

### Dark Mode Surface Tokens (`.app-dark`)
| Token | Value |
| :--- | :--- |
| `--surface-bg` | `#0B1120` |
| `--surface-card` | `#111B2E` |
| `--surface-text` | `#F1F5F9` |
| `--surface-sub` | `#94A3B8` |
| `--surface-border` | `rgba(255, 255, 255, 0.10)` |

---

## 3. Typography System (5-Tier SF Pro Hierarchy)

- **Default Body:** `15px`, weight `400`, line-height `1.45`, color `#3C3C43`, `-webkit-font-smoothing: antialiased`, `text-rendering: optimizeLegibility`.
- **Tabular Numerals:** Always apply `tabular-nums` to prices, counters, KPIs, and timers to prevent jitter.

| Tier | Class | Size | Weight | Tracking | Line Height | Color |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Hero Headline | — | `clamp(34px, 5vw, 56px)` | `700` | `-0.03em` | `1.06` | `#111827` |
| Page Title | `.ios-page-title` | `clamp(26px, 2.4vw, 30px)` | `700` | `-0.02em` | `1.18` | `#111827` |
| Section Title | `.ios-section-title` | `17px` | `600` | `-0.01em` | `1.30` | `#1C1C1E` |
| Card Title | `.ios-card-title` | `15px` | `600` | `-0.01em` | `1.30` | `#1C1C1E` |
| Body Copy | `.ios-body` | `14px` | `400` | `0` | `1.45` | `#3C3C43` |
| Section Eyebrow | `.ios-section-label` | `12px` uppercase | `500` | `0.04em` | `1.25` | `#6B7280` |
| Monospace Meta | `font-mono` | `12px–13px` | `400–600` | `0` | `1.35` | `#3C3C43` |

---

## 4. Global Ambient Glass Backdrop (`IosGlassBackdrop`)

Every page sits on a fixed, pointer-events-none luminous daylight sky-and-meadow glass canvas so frosted cards, navbars, drawers, and floating docks refract softly over living ambient color while keeping crisp dark-ink readability.

```tsx
import React from 'react';

interface IosGlassBackdropProps {
  /** Optional soft blurred atmospheric photo behind the daylight veil. */
  wallpaperUrl?: string;
}

export const IosGlassBackdrop: React.FC<IosGlassBackdropProps> = ({ wallpaperUrl }) => (
  <div className="ios-glass-global-backdrop" aria-hidden="true">
    {wallpaperUrl && (
      <img
        src={wallpaperUrl}
        alt=""
        decoding="async"
        className="ios-glass-global-photo"
      />
    )}
    <div className="ios-glass-global-veil" />
    <div className="ios-glass-global-orb ios-glass-global-orb--sky" />
    <div className="ios-glass-global-orb ios-glass-global-orb--aqua" />
    <div className="ios-glass-global-orb ios-glass-global-orb--meadow" />
  </div>
);
```

### Surface Hierarchy Rules
1. **Page roots** (`min-h-screen bg-[#F2F2F7]`) become transparent inside `.ios-glass-theme` so the ambient backdrop shines through.
2. **Standard cards** (`rounded-2xl`, `rounded-3xl`, `.ios-card`) automatically receive translucent frosted glass (`rgba(255,255,255,0.72)`, `blur(22px) saturate(185%)`, crisp `rgba(255,255,255,0.86)` specular border, and layered elevation shadow + `inset 0 1px 0 rgba(255,255,255,0.94)` top highlight).
3. **Modals & dialogs** inside `.fixed.inset-0` (or with `.ios-modal-solid`) stay crisp solid `#FFFFFF` with `#E5E5EA` border for maximum legibility over dimmed backdrops.
4. **Quiet Chrome Rule:** Avoid loud arbitrary gradients or pulsing blobs on standard UI; use explicit semantic glass classes (`.ios-glass-card`, `.ios-glass-cta`, `.ios-icon-tile`, etc.) where genuine specular gradients belong.

---

## 5. Classic Glass Squircle Icon System (`IosIcon`)

Wraps any `lucide-react` glyph in an authentic glossy Apple iOS squircle tile with:
- Multi-stop vertical system gradient (8 colors: `blue`, `green`, `purple`, `indigo`, `orange`, `teal`, `red`, `gray`)
- Top glass specular dome highlight (`::before`)
- Color-matched ambient drop shadow + crisp inner top/bottom rims
- White SF-style rounded glyph with subtle drop shadow

### Sizes
| Size | Box | Border Radius | Glyph Size | Best For |
| :--- | :--- | :--- | :--- | :--- |
| `micro` | `20×20px` | `6px` | `11.5px` | Inline chips, compact badges |
| `compact` | `26×26px` | `7.5px` | `14.5px` | Dropdown items, dense toolbars |
| `row` (default) | `32×32px` | `9px` | `17.5px` | Settings rows, drawer links, sidebars |
| `feature` | `40×40px` | `11px` | `21px` | Feature cards, section headers, modals |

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
    <Icon strokeWidth={2.15} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />
  </span>
);
```

---

## 6. Cards, Buttons, Forms, Switches, Ribbons, Badges & Skeletons

### Cards & Grouped Lists
- **Primary Glass Card:** `ios-glass-card p-6 sm:p-8` (radius `28px`, `blur(28px)`)
- **Standard Content Card:** `ios-card p-5` or `bg-white rounded-2xl border border-[#E5E5EA] p-5` (auto-frosted inside `.ios-glass-theme`)
- **iOS Grouped List Card:**
  ```tsx
  <div className="rounded-2xl bg-white/72 border border-white/88 overflow-hidden divide-y divide-black/[0.06]">
    <button className="group flex items-center gap-3 w-full px-3.5 py-2.5 hover:bg-white/75 transition-colors">
      <IosIcon icon={Settings} color="blue" size="row" />
      <span className="text-[15px] font-medium text-[#1C1C1E] flex-1 text-left">Preferences</span>
      <ChevronRight className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all" />
    </button>
  </div>
  ```
- **Featured / Flagship Tier Card:** `.ios-pro-featured-card` with a 3px top accent bar (`.ios-pro-top-bar`)
- **Tier-Tinted Cards:** `.tier-card--pro` (warm frosted amber-gold) and `.tier-card--starter` (frosted iOS sky blue)

### Buttons & CTAs
| Style | Class / Pattern | Visual Spec |
| :--- | :--- | :--- |
| Primary Glossy CTA | `.ios-glass-cta` (or `bg-[#007AFF]` inside `.ios-glass-theme`) | `52px` height, `15px` radius, `#1E8FFF → #007AFF → #006BE6` gloss, inner top sheen, `scale(0.98)` press |
| Primary Shimmer CTA | `.inspira-shimmer-btn bg-[#007AFF] text-white rounded-xl` | Adds continuous diagonal glass shimmer sweep (`3.8s`) |
| Secondary Glass Pill | `.ios-glass-pill` | `46px` height, `14px` radius, `rgba(255,255,255,0.68)`, `-1px` hover lift |
| Crisp Light CTA | `.ios-free-cta-btn` | `#FFFFFF → #F4F6FA` gradient, `#0F172A` text |
| Dark Obsidian CTA | `.ios-starter-cta-btn` | `#2A3548 → #151C28 → #0C111A` gradient, white text |
| Destructive CTA | `.ios-cancel-cta-btn` | `#FF554A → #FF3B30 → #D92D20` crimson glass |

### Inputs, Segmented Controls & iOS Switches
- **Glass Input (`.ios-glass-input`):** `50px` height, `14px` radius, `#F2F2F7` translucent fill, focus transforms to white with `#007AFF` border and `0 0 0 4px rgba(0,122,255,0.18)` halo.
- **Segmented Control:** Wrapper `.ios-glass-segmented` + active indicator `.ios-glass-thumb` (animate with Framer Motion `layoutId` spring).
- **Apple Toggle Switch:** Track `.ios-switch-track` (`51×31px`, `bg-[#34C759]` when on / `bg-[#E5E5EA]` when off) + thumb `.ios-switch-thumb` (`27×27px`, spring cubic-bezier `cubic-bezier(0.34, 1.4, 0.64, 1)`, `translate-x-5` when on).

### Corner Ribbons & Promo Badges
```tsx
// Top-right 45deg Corner Ribbon (parent card needs `relative overflow-hidden`)
<div className="pointer-events-none absolute top-0 right-0 z-20 h-[106px] w-[106px] overflow-hidden rounded-tr-2xl">
  <div className="ios-pro-corner-ribbon absolute top-[20px] -right-[34px] flex h-[32px] w-[140px] rotate-45 flex-col items-center justify-center text-center">
    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.1em] leading-none">
      <Crown className="w-3 h-3 fill-current" /> PRO
    </span>
    <span className="mt-0.5 text-[7.5px] font-bold uppercase tracking-[0.16em] opacity-90 leading-none">
      PREMIUM
    </span>
  </div>
</div>
```
Available ribbon classes: `.ios-pro-corner-ribbon` (amber-gold), `.ios-pro-corner-ribbon--locked` (charcoal/gold), `.ios-discount-ribbon` (crimson), `.ios-discount-ribbon--yearly` (iOS blue), `.ios-status-ribbon--live` (green), `.ios-status-ribbon--suspended` (red).

Available editorial promo badges (`.ios-promo-badge`): `--bestseller` (obsidian + gold text), `--new` (blue gradient), `--hot` (rose-crimson), `--popular` (indigo), `--trending` (emerald).

### Shimmering Skeleton Loaders
```tsx
export const Skeleton: React.FC<{ className?: string; dark?: boolean }> = ({
  className = '',
  dark = false,
}) => (
  <div
    aria-hidden="true"
    className={`${dark ? 'ios-skeleton--dark' : 'ios-skeleton'} rounded-lg ${className}`}
  />
);
```

---

## 7. Navigation Patterns (Navbar, Drawer, Floating Mobile Dock & Footer)

### 7.1 Sticky Frosted Navbar (`PublicNavbar` Pattern)
- Sticky top bar (`h-16 sticky top-0 z-50 ios-glass-nav`), becomes `!bg-white/84` after `window.scrollY > 12`.
- **Magnetic Spring Hover Pill:** Track `hoveredNav` state and render `<motion.span layoutId="nav-hover-pill" transition={SPRING_SLIDE} className="absolute inset-0 rounded-xl bg-white/75 border border-white/90 -z-10" />`.
- **Animated Active Underline:** `<motion.span layoutId="nav-active-underline" transition={SPRING_SLIDE} className="absolute left-3 right-3 -bottom-[14px] h-[2px] rounded-full bg-[#007AFF]" />`.
- **Dropdown Popover (`.ios-glass-popover`):** Enters with `{ opacity: 0, y: 10, scale: 0.96, filter: 'blur(4px)' }` → `{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }`, items stagger by `idx * 0.025s`, each row uses `<IosIcon size="compact" />`.

### 7.2 Spring Slide-In Glass Menu Drawer
- Backdrop: `bg-[#0B1B36]/32 backdrop-blur-sm`, fade duration `0.24s` with `SMOOTH_EASE`.
- Drawer Panel: `ios-glass-panel absolute right-0 top-0 h-full w-full max-w-sm border-l overflow-y-auto`.
- Motion: `initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8 }}`.
- Close button rotates `90deg` on hover (`whileHover={{ rotate: 90 }} whileTap={{ scale: 0.92 }}`).
- Grouped sections slide in staggered from `x: 18` (`delay: 0.05, 0.1, 0.15, 0.2`).

### 7.3 Floating Glass Mobile Dock (`MobileTabBar`)
```tsx
const SPRING_DOCK = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.7 };

// Outer safe-area container
<nav aria-label="Primary" className="fixed bottom-0 inset-x-0 z-50 md:hidden pointer-events-none px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
  <div className="ios-glass-dock pointer-events-auto mx-auto max-w-[420px] rounded-[28px] p-1.5">
    <div className="grid grid-cols-5 items-center gap-0.5">
      {/* Standard tab item */}
      <a className="relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] px-1 py-1.5 text-[10px]">
        {isActive && (
          <motion.span
            layoutId="mobile-dock-active-pill"
            transition={SPRING_DOCK}
            className="absolute inset-0 rounded-[22px] bg-[#007AFF]/[0.12] border border-[#007AFF]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
          />
        )}
        <motion.span animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.04 : 1 }} whileTap={{ scale: 0.88 }} transition={SPRING_DOCK} className="relative z-10 inline-flex flex-col items-center gap-0.5">
          <Icon className="w-[21px] h-[21px]" strokeWidth={isActive ? 2.2 : 1.8} fill={isActive ? 'currentColor' : 'none'} fillOpacity={isActive ? 0.16 : 0} />
          <span className={isActive ? 'font-semibold' : 'font-medium'}>{label}</span>
        </motion.span>
      </a>

      {/* Center glossy primary action button (slot 3 of 5) */}
      <a className="relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px]">
        <motion.span whileTap={{ scale: 0.88 }} whileHover={{ scale: 1.05 }} transition={SPRING_DOCK} className="ios-dock-create-btn inline-flex items-center justify-center w-12 h-11 rounded-[18px] text-white">
          <Plus className="w-[22px] h-[22px] text-white" strokeWidth={2.6} />
        </motion.span>
      </a>
    </div>
  </div>
</nav>
```

### 7.4 Floating Frosted Footer
- Container: `ios-glass-card relative w-full max-w-6xl mx-auto !rounded-t-[2rem] md:!rounded-t-[3rem] !rounded-b-2xl px-6 sm:px-10 py-12 lg:py-16 overflow-hidden`.
- Top luminous accent line: `<div aria-hidden="true" className="bg-[#007AFF]/35 absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 h-px w-1/3 rounded-full blur-[2px]" />`.
- Columns animate in staggered (`delay: 0.08 + index * 0.08`) with subtle blur-up reveal.

---

## 8. Motion Constants & Interactive Animation Primitives

### Canonical Curves & Springs
```ts
export const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const UNSLOP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const COUNT_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];

export const SPRING_SLIDE = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.6 };
export const SPRING_DOCK  = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.7 };
export const SPRING_TAB   = { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.6 };
export const SPRING_DRAWER = { type: 'spring' as const, stiffness: 360, damping: 34, mass: 0.8 };
export const SPRING_TILT  = { stiffness: 260, damping: 24, mass: 0.4 };
```

### 8.1 `BorderBeam` (Orbiting Luminous 1.5px Conic Border)
```tsx
export const BorderBeam: React.FC<{
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
  className?: string;
}> = ({ duration = 7, colorFrom = '#007AFF', colorTo = '#38BDF8', className = '' }) => (
  <div
    aria-hidden="true"
    style={{ '--beam-duration': `${duration}s`, '--beam-from': colorFrom, '--beam-to': colorTo } as React.CSSProperties}
    className={`inspira-border-beam ${className}`}
  />
);
```

### 8.2 `SpotlightCard` (Pointer-Tracking Radial Sheen)
```tsx
export const SpotlightCard: React.FC<React.HTMLAttributes<HTMLDivElement> & { spotColor?: string }> = ({
  children,
  spotColor = 'rgba(0, 122, 255, 0.09)',
  className = '',
  onMouseMove,
  ...rest
}) => {
  const cardRef = React.useRef<HTMLDivElement>(null);
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
      el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };
  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      style={{ '--spot-color': spotColor } as React.CSSProperties}
      className={`inspira-spotlight-card relative overflow-hidden ${className}`}
      {...rest}
    >
      <div aria-hidden="true" className="inspira-spotlight-overlay" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};
```

### 8.3 `Card3D` (Spring Pointer-Responsive 3D Tilt)
```tsx
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

export const Card3D: React.FC<{ children: React.ReactNode; maxTilt?: number; className?: string }> = ({
  children,
  maxTilt = 6,
  className = '',
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.4 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.4 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    rawX.set(-((e.clientY - rect.top) / rect.height - 0.5) * maxTilt * 2);
    rawY.set(((e.clientX - rect.left) / rect.width - 0.5) * maxTilt * 2);
  };

  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={() => { rawX.set(0); rawY.set(0); }} style={{ perspective: '1000px' }} className={className}>
      <motion.div style={{ rotateX: reduced ? 0 : rotateX, rotateY: reduced ? 0 : rotateY, transformStyle: 'preserve-3d' }} className="w-full h-full">
        {children}
      </motion.div>
    </div>
  );
};
```

### 8.4 `FlipWords` (Blur-Settle Rotating Headline Phrase)
```tsx
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export const FlipWords: React.FC<{ words: string[]; duration?: number; className?: string }> = ({
  words,
  duration = 2800,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    if (reduced || words.length <= 1) return;
    const id = window.setInterval(() => setIndex((c) => (c + 1) % words.length), duration);
    return () => window.clearInterval(id);
  }, [words.length, duration, reduced]);

  const current = words[index] ?? words[0] ?? '';
  if (reduced) return <span className={`inline-block ${className}`}>{words[0]}</span>;

  return (
    <span className="inline-grid align-baseline overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={current}
          initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
          exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className={`inline-block ${className}`}
        >
          {current}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};
```

### 8.5 `Marquee` (Edge-Masked Pause-on-Hover Horizontal Ticker)
```tsx
export const Marquee: React.FC<{
  children: React.ReactNode;
  reverse?: boolean;
  duration?: number;
  gap?: string;
  className?: string;
}> = ({ children, reverse = false, duration = 34, gap = '1rem', className = '' }) => (
  <div
    style={{ '--inspira-duration': `${duration}s`, '--inspira-gap': gap } as React.CSSProperties}
    className={`inspira-marquee-group inspira-marquee-mask flex overflow-hidden select-none gap-[var(--inspira-gap)] ${className}`}
  >
    <div className={`inspira-marquee-track ${reverse ? 'inspira-marquee-track--reverse' : ''}`}>{children}</div>
    <div aria-hidden="true" className={`inspira-marquee-track ${reverse ? 'inspira-marquee-track--reverse' : ''}`}>{children}</div>
  </div>
);
```

---

## 9. Scroll Effects Suite

### 9.1 `ScrollAnimation` & Auto-Direction `ScrollReveal`
Smooth `blur(10px) -> blur(0px)` + directional slide reveal. When `direction` is omitted on `ScrollReveal`, it automatically slides from the direction the user is scrolling (`down` vs `up`). Always cleans up `filter: 'none'` and `transform: 'none'` on `transitionEnd` so child `position: fixed` elements and text subpixel rendering stay crisp.

```tsx
import { motion, type TargetAndTransition } from 'motion/react';

export type Direction = 'up' | 'down' | 'left' | 'right';

const generateVariants = (direction: Direction, distance = 36): { hidden: TargetAndTransition; visible: TargetAndTransition } => {
  const isHorizontal = direction === 'left' || direction === 'right';
  const value = direction === 'right' || direction === 'down' ? distance : -distance;
  return {
    hidden: isHorizontal ? { filter: 'blur(10px)', opacity: 0, x: value } : { filter: 'blur(10px)', opacity: 0, y: value },
    visible: {
      filter: 'blur(0px)',
      opacity: 1,
      ...(isHorizontal ? { x: 0 } : { y: 0 }),
      transition: { duration: 0.5, ease: 'easeOut' },
      transitionEnd: { filter: 'none', transform: 'none' },
    },
  };
};

export const ScrollReveal: React.FC<{
  children: React.ReactNode;
  direction?: Direction;
  distance?: number;
  delay?: number;
  once?: boolean;
  className?: string;
}> = ({ children, direction = 'down', distance = 36, delay = 0, once = true, className = '' }) => {
  const v = generateVariants(direction, distance);
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: 0.06, margin: '0px 0px 40px 0px' }}
      variants={{
        hidden: v.hidden,
        visible: { ...v.visible, transition: { ...(v.visible.transition as object), delay } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
```

### 9.2 `ScrollProgressBar` (2px Spring Reading Progress Bar)
```tsx
import { motion, useScroll, useSpring } from 'motion/react';

export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-16 left-0 right-0 z-40 h-[2px] bg-[#007AFF] pointer-events-none"
    />
  );
};
```

### 9.3 `ScrollParallax` (Spring-Damped Continuous Vertical Parallax)
```tsx
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

export const ScrollParallax: React.FC<{ children: React.ReactNode; offset?: number; className?: string }> = ({
  children,
  offset = 26,
  className = '',
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [offset, -offset]), {
    stiffness: 160,
    damping: 28,
    mass: 0.35,
  });
  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
};
```

### 9.4 `ScrollCountUp` (Scroll-Triggered Tabular Counter)
```tsx
import { animate, useInView, useReducedMotion } from 'motion/react';

export const ScrollCountUp: React.FC<{
  to: number;
  from?: number;
  decimals?: number;
  useGrouping?: boolean;
  prefix?: string;
  suffix?: string;
  duration?: number;
  delay?: number;
  once?: boolean;
  className?: string;
}> = ({ to, from = 0, decimals = 0, useGrouping = true, prefix = '', suffix = '', duration = 1.9, delay = 0.18, once = false, className = '' }) => {
  const ref = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const isInView = useInView(ref, { once, amount: 0.45, margin: '-24px 0px -24px 0px' });
  const fmt = (n: number) =>
    (decimals > 0 ? Number(n.toFixed(decimals)) : Math.round(n)).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping,
    });
  const [val, setVal] = React.useState(() => fmt(reduced ? to : from));

  React.useEffect(() => {
    if (reduced) { setVal(fmt(to)); return; }
    if (!isInView) { if (!once) setVal(fmt(from)); return; }
    let controls: { stop: () => void } | null = null;
    const t = window.setTimeout(() => {
      controls = animate(from, to, {
        duration,
        ease: [0.33, 1, 0.68, 1],
        onUpdate: (latest) => setVal(fmt(latest)),
        onComplete: () => setVal(fmt(to)),
      });
    }, Math.max(0, Math.round(delay * 1000)));
    return () => { window.clearTimeout(t); controls?.stop(); };
  }, [isInView, from, to, decimals, useGrouping, duration, delay, once, reduced]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`} aria-label={`${prefix}${fmt(to)}${suffix}`}>
      <span aria-hidden="true">{prefix}{val}{suffix}</span>
    </span>
  );
};
```

### 9.5 `ContainerScroll` (3D Scroll-Tilt Showcase)
- Uses `perspective: '1000px'`, `useScroll({ target, offset })` smoothed with `useSpring({ stiffness: 200, damping: 30, restDelta: 0.001 })`.
- Maps `smoothProgress` `[0, 1]` to:
  - `rotateX`: `[20, 0]` (tilts flat as user scrolls into it)
  - `scale`: mobile `[0.9, 1]`, desktop `[1.04, 0.98]` (compact) or `[1.05, 1]` (full)
  - `translateY`: `[0, -24]` (compact) or `[0, -100]` (full)
- Layered studio elevation shadow: `0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003`.

### 9.6 `ScrollToTopButton`
- Fades/scales in when `window.scrollY > 520` (`fixed right-4 bottom-20 md:bottom-6 md:right-6 z-40 ios-glass-popover w-11 h-11 rounded-full`).
- Smooth scrolls back to `{ top: 0, behavior: 'smooth' }`.

---

## 10. Mobile Pull-to-Refresh Physics (In-Place, No Full Reload)

- **Physics Constants:** `PULL_TRIGGER_THRESHOLD = 72px`, `PULL_MAX_DISTANCE = 118px`, `PULL_DIRECTION_LOCK_PX = 8px`.
- **Exponential Damping:** `damped = maxPull * (1 - Math.exp(-rawDeltaY / (maxPull * 1.65)))`.
- **Direction Lock:** Locks to `'scroll'` if `dy <= 0 || Math.abs(dx) > dy * 0.85`; blocks inside `input, textarea, select, canvas, [contenteditable="true"], [role="slider"], [data-no-pull-refresh="true"]` or scrolled containers.
- **Visual Indicator:** Floating frosted pill (`rounded-full bg-white/92 border border-black/[0.08]`) with a 24px circular SVG progress ring (`strokeDasharray` filling smoothly as user pulls) + subtle 2.5px top `#007AFF -> #5AC8FA` indeterminate bar while refreshing + green checkmark `"Updated"` state for `500ms`.
- **Important UX Rule:** Always revalidate data in-place (SWR/React Query + custom event subscribers) — **never** call `window.location.reload()` on pull-to-refresh.

---

## 11. Complete Copy-Paste Stylesheet (`src/index.css`)

Paste this entire stylesheet into your global CSS file to immediately enable every token, glass surface, squircle icon, button, input, switch, ribbon, badge, skeleton, and animation primitive.

```css
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap');
@import "tailwindcss";

/* ==========================================================================
   Universal Apple iOS Classic Glass Design System
   SF Pro typography stack, semantic iOS system colors, glossy squircle tiles,
   frosted liquid-glass surfaces, hairline dividers, and motion primitives.
   ========================================================================== */
:root {
  --ios-blue: #007AFF;
  --ios-green: #34C759;
  --ios-purple: #AF52DE;
  --ios-indigo: #5856D6;
  --ios-orange: #FF9500;
  --ios-teal: #30B0C7;
  --ios-red: #FF3B30;
  --ios-gray: #8E8E93;
  --ios-ink: #1C1C1E;
  --ios-heading: #111827;
  --ios-body: #3C3C43;
  --ios-muted: #6B7280;
  --ios-chevron: #C7C7CC;
  --ios-background: #F2F2F7;
  --ios-card: #FFFFFF;
  --ios-divider: #E5E5EA;
  --ios-radius-card: 16px;
  --ios-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif;
  --unslop-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

@theme {
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
}

html, body, #root {
  min-height: 100%;
  font-family: var(--ios-font);
  background-color: var(--ios-background);
  color: var(--ios-ink);
}

body {
  margin: 0;
  font-family: var(--ios-font);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.45;
  color: var(--ios-body);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

button, input, textarea, select {
  font-family: var(--ios-font);
}

/* 5-Tier SF Pro Typography */
.ios-app { font-family: var(--ios-font); }
.ios-app h1 { font-family: var(--ios-font); font-weight: 700; letter-spacing: -0.02em; }
.ios-app h2, .ios-app h3 { font-family: var(--ios-font); font-weight: 600; letter-spacing: -0.01em; }

.ios-page-title {
  font-family: var(--ios-font);
  font-size: clamp(26px, 2.4vw, 30px);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.18;
  color: var(--ios-heading);
}

.ios-section-title {
  font-family: var(--ios-font);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--ios-ink);
}

.ios-card-title {
  font-family: var(--ios-font);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--ios-ink);
}

.ios-body {
  font-family: var(--ios-font);
  font-size: 14px;
  font-weight: 400;
  line-height: 1.45;
  color: var(--ios-body);
}

.ios-section-label {
  font-family: var(--ios-font);
  font-size: 12px;
  line-height: 1.25;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: var(--ios-muted);
  text-transform: uppercase;
}

/* Quiet shared chrome guardrails (semantic glass classes override cleanly) */
.ios-app [class*="bg-gradient"],
.ios-app [class*="gradient-to"] { background-image: none !important; }
.ios-app [class*="shadow-["],
.ios-app [class*="shadow-2xl"],
.ios-app [class*="shadow-xl"],
.ios-app [class*="shadow-lg"] { box-shadow: 0 1px 2px rgb(0 0 0 / 0.08) !important; }
.ios-app [class*="animate-pulse"],
.ios-app [class*="animate-ping"],
.ios-app [class*="animate-bounce"] { animation: none !important; }
.ios-app [class*="transition-all"] { transition-property: color, background-color, border-color, opacity, transform !important; }
.ios-app [class*="hover:scale"] { transform: none !important; }
.ios-app svg, .ios-app svg.lucide { stroke-linecap: round; stroke-linejoin: round; }

/* Dark surface scope */
@custom-variant dark (&:where(.app-dark, .app-dark *));
.app-dark {
  --surface-bg: #0B1120;
  --surface-card: #111B2E;
  --surface-text: #F1F5F9;
  --surface-sub: #94A3B8;
  --surface-border: rgba(255, 255, 255, 0.10);
}

/* ==========================================================================
   Glossy iOS Classic Glass Squircle Icon Tiles
   ========================================================================== */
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
  box-shadow: 0 4px 10px -3px rgba(0, 122, 255, 0.46), inset 0 1px 0.5px rgba(255, 255, 255, 0.52), inset 0 -1px 0.5px rgba(0, 48, 128, 0.22) !important;
}
.ios-icon-tile--green {
  background-color: #34C759;
  background-image: linear-gradient(180deg, #5EE37E 0%, #34C759 56%, #20A342 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(52, 199, 89, 0.44), inset 0 1px 0.5px rgba(255, 255, 255, 0.52), inset 0 -1px 0.5px rgba(16, 92, 36, 0.22) !important;
}
.ios-icon-tile--purple {
  background-color: #AF52DE;
  background-image: linear-gradient(180deg, #CF76FA 0%, #AF52DE 56%, #8C33BA 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(175, 82, 222, 0.44), inset 0 1px 0.5px rgba(255, 255, 255, 0.50), inset 0 -1px 0.5px rgba(84, 20, 118, 0.22) !important;
}
.ios-icon-tile--indigo {
  background-color: #5856D6;
  background-image: linear-gradient(180deg, #7D7BF7 0%, #5856D6 56%, #3E3CB5 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(88, 86, 214, 0.45), inset 0 1px 0.5px rgba(255, 255, 255, 0.50), inset 0 -1px 0.5px rgba(34, 32, 112, 0.24) !important;
}
.ios-icon-tile--orange {
  background-color: #FF9500;
  background-image: linear-gradient(180deg, #FFB845 0%, #FF9500 56%, #DE7900 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(255, 149, 0, 0.44), inset 0 1px 0.5px rgba(255, 255, 255, 0.54), inset 0 -1px 0.5px rgba(145, 72, 0, 0.22) !important;
}
.ios-icon-tile--teal {
  background-color: #30B0C7;
  background-image: linear-gradient(180deg, #64D2FF 0%, #30B0C7 56%, #1B8FA6 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(48, 176, 199, 0.44), inset 0 1px 0.5px rgba(255, 255, 255, 0.54), inset 0 -1px 0.5px rgba(14, 88, 104, 0.22) !important;
}
.ios-icon-tile--red {
  background-color: #FF3B30;
  background-image: linear-gradient(180deg, #FF6961 0%, #FF3B30 56%, #D62218 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(255, 59, 48, 0.44), inset 0 1px 0.5px rgba(255, 255, 255, 0.50), inset 0 -1px 0.5px rgba(128, 16, 12, 0.24) !important;
}
.ios-icon-tile--gray {
  background-color: #8E8E93;
  background-image: linear-gradient(180deg, #AEAEB2 0%, #8E8E93 56%, #68686E 100%) !important;
  box-shadow: 0 4px 10px -3px rgba(72, 72, 78, 0.36), inset 0 1px 0.5px rgba(255, 255, 255, 0.48), inset 0 -1px 0.5px rgba(36, 36, 42, 0.24) !important;
}

.ios-nav-item { min-height: 40px; border-radius: 10px; letter-spacing: 0; }
.ios-card { background: var(--ios-card); border: 1px solid var(--ios-divider); border-radius: var(--ios-radius-card); box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.ios-chevron { color: var(--ios-chevron); flex-shrink: 0; }

/* ==========================================================================
   Global Ambient Frosted Glass Wallpaper & Surfaces
   ========================================================================== */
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
    linear-gradient(180deg, rgba(241, 248, 255, 0.66) 0%, rgba(244, 249, 255, 0.72) 45%, rgba(238, 247, 246, 0.70) 80%, rgba(234, 245, 255, 0.76) 100%);
}

.ios-glass-global-orb { position: absolute; border-radius: 9999px; filter: blur(72px); opacity: 0.48; will-change: transform; }
.ios-glass-global-orb--sky { top: -120px; left: -80px; width: 460px; height: 460px; background: radial-gradient(circle, rgba(0, 122, 255, 0.34) 0%, transparent 72%); }
.ios-glass-global-orb--aqua { top: 26%; right: -120px; width: 520px; height: 520px; background: radial-gradient(circle, rgba(56, 189, 248, 0.32) 0%, transparent 72%); }
.ios-glass-global-orb--meadow { bottom: -140px; left: 28%; width: 540px; height: 420px; background: radial-gradient(circle, rgba(52, 199, 89, 0.24) 0%, transparent 72%); }

.ios-glass-nav {
  background: rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(22px) saturate(185%);
  -webkit-backdrop-filter: blur(22px) saturate(185%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.76);
  box-shadow: 0 1px 0 rgba(15, 23, 42, 0.06);
}

.ios-glass-card {
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(28px) saturate(185%);
  -webkit-backdrop-filter: blur(28px) saturate(185%);
  border: 1px solid rgba(255, 255, 255, 0.90);
  border-radius: 28px;
  box-shadow: 0 24px 56px -14px rgba(15, 23, 42, 0.20), 0 8px 20px -6px rgba(0, 122, 255, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.94);
}

.ios-glass-panel {
  background: rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(26px) saturate(185%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  border-color: rgba(255, 255, 255, 0.86);
  box-shadow: 0 20px 44px -16px rgba(15, 35, 66, 0.16), 0 4px 12px -4px rgba(0, 122, 255, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.94);
}

.ios-glass-popover {
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(28px) saturate(190%);
  -webkit-backdrop-filter: blur(28px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 24px 52px -14px rgba(15, 35, 66, 0.22), 0 6px 18px -6px rgba(0, 122, 255, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.96);
}

.ios-glass-dock {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.84) 0%, rgba(248, 250, 255, 0.72) 100%);
  backdrop-filter: blur(28px) saturate(210%);
  -webkit-backdrop-filter: blur(28px) saturate(210%);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 18px 40px -12px rgba(15, 23, 42, 0.22), 0 4px 14px -4px rgba(0, 122, 255, 0.12), inset 0 1.5px 0 rgba(255, 255, 255, 0.98), inset 0 -1px 0 rgba(15, 23, 42, 0.05);
}

.ios-glass-band {
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border-color: rgba(255, 255, 255, 0.78);
  box-shadow: 0 12px 32px -18px rgba(15, 35, 66, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.86);
}

.ios-glass-showcase {
  background: rgba(12, 24, 44, 0.36);
  backdrop-filter: blur(22px) saturate(165%);
  -webkit-backdrop-filter: blur(22px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 24px;
  box-shadow: 0 20px 44px -16px rgba(8, 18, 36, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.24);
}

.ios-glass-segmented {
  background: rgba(255, 255, 255, 0.42);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.68);
  border-radius: 14px;
  padding: 4px;
  box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.14), inset 0 1px 1px rgba(255, 255, 255, 0.55);
}

.ios-glass-thumb {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.98);
  border-radius: 11px;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.12), 0 1px 2px rgba(15, 23, 42, 0.06);
}

.ios-glass-input {
  height: 50px;
  border-radius: 14px;
  background: rgba(242, 242, 247, 0.75);
  border: 1px solid rgba(60, 60, 67, 0.10);
  color: #1C1C1E;
  transition: background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
}
.ios-glass-input::placeholder { color: #8E8E93; }
.ios-glass-input:hover:not(:focus):not(:focus-within) { background: rgba(242, 242, 247, 0.92); border-color: rgba(60, 60, 67, 0.16); }
.ios-glass-input:focus, .ios-glass-input:focus-within { outline: none; background: rgba(255, 255, 255, 0.94); border-color: #007AFF; box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.18); }

.ios-glass-cta {
  height: 52px;
  border-radius: 15px;
  background: linear-gradient(180deg, #1E8FFF 0%, #007AFF 58%, #006BE6 100%);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #FFFFFF;
  box-shadow: 0 12px 24px -8px rgba(0, 122, 255, 0.45), 0 3px 8px -2px rgba(0, 102, 204, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.36);
  transition: transform 140ms cubic-bezier(0.16, 1, 0.3, 1), filter 160ms ease, box-shadow 160ms ease, opacity 160ms ease;
}
.ios-glass-cta:hover:not(:disabled) { filter: brightness(1.04); box-shadow: 0 14px 28px -8px rgba(0, 122, 255, 0.52), 0 4px 10px -2px rgba(0, 102, 204, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.42); }
.ios-glass-cta:active:not(:disabled) { transform: scale(0.98); }
.ios-glass-cta:disabled { opacity: 0.52; cursor: not-allowed; }

.ios-glass-pill {
  height: 46px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.68);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.88);
  box-shadow: 0 4px 12px -4px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease, box-shadow 150ms ease;
}
.ios-glass-pill:hover { background: rgba(255, 255, 255, 0.88); transform: translateY(-1px); }
.ios-glass-pill:active { transform: scale(0.98); }

.ios-switch-track {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 51px;
  height: 31px;
  border-radius: 9999px;
  padding: 2px;
  transition: background-color 220ms cubic-bezier(0.16, 1, 0.3, 1);
}
.ios-switch-thumb {
  width: 27px;
  height: 27px;
  border-radius: 9999px;
  background: #FFFFFF;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.16), 0 1px 2px rgba(0, 0, 0, 0.10);
  transition: transform 240ms cubic-bezier(0.34, 1.4, 0.64, 1);
}

/* Auto-Glass Transformation Scope (.ios-glass-theme) */
.ios-glass-theme .min-h-screen.bg-\[\#F2F2F7\],
.ios-glass-theme .min-h-screen.bg-\[\#F7F7FA\] { background-color: transparent !important; }

.ios-glass-theme section.bg-white,
.ios-glass-theme div.bg-white.border-b {
  background-color: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-color: rgba(255, 255, 255, 0.78);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.84);
}

.ios-glass-theme .ios-card,
.ios-glass-theme .bg-white.rounded-2xl,
.ios-glass-theme .bg-white.rounded-3xl,
.ios-glass-theme .bg-white.rounded-\[20px\],
.ios-glass-theme .bg-white.rounded-\[24px\],
.ios-glass-theme .bg-white.rounded-\[28px\],
.ios-glass-theme .bg-white.rounded-xl.border {
  background-color: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(22px) saturate(185%);
  -webkit-backdrop-filter: blur(22px) saturate(185%);
  border-color: rgba(255, 255, 255, 0.86);
  box-shadow: 0 18px 40px -16px rgba(15, 35, 66, 0.14), 0 4px 12px -4px rgba(0, 122, 255, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.94) !important;
}

.ios-glass-theme .fixed.inset-0 .bg-white.rounded-2xl,
.ios-glass-theme .fixed.inset-0 .bg-white.rounded-3xl,
.ios-glass-theme .fixed.inset-0 .bg-white.rounded-t-3xl,
.ios-modal-solid {
  background-color: #ffffff !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  border-color: #e5e5ea !important;
}

.ios-glass-theme a.bg-white.rounded-2xl:hover,
.ios-glass-theme a.bg-white.rounded-3xl:hover,
.ios-glass-theme button.bg-white.rounded-2xl:hover,
.ios-glass-theme button.bg-white.rounded-xl.border:hover {
  background-color: rgba(255, 255, 255, 0.86);
  border-color: rgba(255, 255, 255, 0.96);
}

.ios-glass-theme input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not(.bg-transparent),
.ios-glass-theme textarea,
.ios-glass-theme select {
  background-color: rgba(255, 255, 255, 0.68);
  border-color: rgba(15, 35, 66, 0.10);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.75);
}

.ios-glass-theme input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not(.bg-transparent):focus,
.ios-glass-theme textarea:focus,
.ios-glass-theme select:focus {
  background-color: rgba(255, 255, 255, 0.94);
  border-color: #007AFF;
  box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.16);
}

.ios-glass-theme a.bg-\[\#007AFF\],
.ios-glass-theme button.bg-\[\#007AFF\] {
  background-image: linear-gradient(180deg, #1E8FFF 0%, #007AFF 58%, #006BE6 100%) !important;
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow: 0 10px 22px -8px rgba(0, 122, 255, 0.45), 0 3px 8px -2px rgba(0, 102, 204, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.36) !important;
}

.ios-glass-theme a.bg-\[\#007AFF\]:hover,
.ios-glass-theme button.bg-\[\#007AFF\]:hover {
  filter: brightness(1.04);
  box-shadow: 0 14px 26px -8px rgba(0, 122, 255, 0.52), 0 4px 10px -2px rgba(0, 102, 204, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.42) !important;
}

/* ==========================================================================
   Corner Ribbons, Badges, Tier Cards & CTA Variants
   ========================================================================== */
.ios-dock-create-btn {
  background-color: #007AFF !important;
  background-image: linear-gradient(180deg, #3399FF 0%, #007AFF 56%, #005CE6 100%) !important;
  color: #FFFFFF !important;
  border: 1px solid rgba(0, 92, 230, 0.32) !important;
  box-shadow: 0 10px 20px -6px rgba(0, 122, 255, 0.56), 0 3px 8px -2px rgba(0, 92, 230, 0.28), inset 0 1.5px 0 rgba(255, 255, 255, 0.48) !important;
}

.ios-pro-featured-card {
  background-color: #F7FBFF !important;
  background-image: linear-gradient(165deg, rgba(232, 244, 255, 0.96) 0%, rgba(255, 255, 255, 0.99) 36%, rgba(243, 248, 255, 0.98) 100%) !important;
  border: 1.5px solid rgba(0, 122, 255, 0.44) !important;
  box-shadow: 0 22px 44px -18px rgba(0, 122, 255, 0.24), 0 8px 18px -8px rgba(15, 35, 66, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.98) !important;
}
.ios-pro-top-bar { background-image: linear-gradient(90deg, #38BDF8 0%, #007AFF 52%, #5856D6 100%) !important; }
.ios-pro-cta-btn {
  background-image: linear-gradient(180deg, #2894FF 0%, #007AFF 55%, #0062D6 100%) !important;
  color: #FFFFFF !important;
  border: 1px solid rgba(0, 98, 214, 0.35);
  box-shadow: 0 12px 24px -8px rgba(0, 122, 255, 0.52), 0 4px 8px -2px rgba(0, 98, 214, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.4) !important;
}
.ios-free-cta-btn {
  background-image: linear-gradient(180deg, #FFFFFF 0%, #F4F6FA 100%) !important;
  color: #0F172A !important;
  border: 1px solid rgba(15, 23, 42, 0.14) !important;
  box-shadow: 0 6px 14px -6px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 1) !important;
}
.ios-starter-cta-btn {
  background-image: linear-gradient(180deg, #2A3548 0%, #151C28 56%, #0C111A 100%) !important;
  color: #FFFFFF !important;
  border: 1px solid rgba(15, 23, 42, 0.72) !important;
  box-shadow: 0 12px 22px -8px rgba(15, 23, 42, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.24) !important;
}
.ios-cancel-cta-btn {
  background-image: linear-gradient(180deg, #FF554A 0%, #FF3B30 56%, #D92D20 100%) !important;
  color: #FFFFFF !important;
  border: 1px solid rgba(217, 45, 32, 0.45) !important;
  box-shadow: 0 12px 22px -8px rgba(255, 59, 48, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.36) !important;
}

.ios-pro-corner-ribbon {
  background-image: linear-gradient(135deg, #FFB830 0%, #FF9500 50%, #D97706 100%) !important;
  color: #FFFFFF !important;
  box-shadow: 0 6px 14px -4px rgba(217, 119, 6, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.48) !important;
}
.ios-pro-corner-ribbon--locked {
  background-image: linear-gradient(135deg, #3A3A3C 0%, #1C1C1E 54%, #111827 100%) !important;
  color: #FDE68A !important;
}
.ios-discount-ribbon {
  background-image: linear-gradient(135deg, #FF5E57 0%, #FF2D55 52%, #E11D48 100%) !important;
  color: #FFFFFF !important;
}
.ios-discount-ribbon--yearly {
  background-image: linear-gradient(135deg, #3399FF 0%, #007AFF 52%, #0058CC 100%) !important;
  color: #FFFFFF !important;
}

.ios-promo-badge {
  backdrop-filter: blur(12px) saturate(160%);
  -webkit-backdrop-filter: blur(12px) saturate(160%);
  box-shadow: 0 6px 16px -6px rgba(15, 23, 42, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.34) !important;
  letter-spacing: 0.02em;
}
.ios-promo-badge--bestseller { background-image: linear-gradient(135deg, rgba(24,24,30,0.94), rgba(15,18,28,0.92)) !important; color: #FEF3C7 !important; border: 1px solid rgba(251,191,36,0.52) !important; }
.ios-promo-badge--new { background-image: linear-gradient(135deg, #38BDF8 0%, #007AFF 58%, #0058CC 100%) !important; color: #FFFFFF !important; }
.ios-promo-badge--hot { background-image: linear-gradient(135deg, #FF6B4A 0%, #FF2D55 55%, #E11D48 100%) !important; color: #FFFFFF !important; }
.ios-promo-badge--popular { background-image: linear-gradient(135deg, #818CF8 0%, #5856D6 52%, #4338CA 100%) !important; color: #FFFFFF !important; }
.ios-promo-badge--trending { background-image: linear-gradient(135deg, #34D399 0%, #10B981 52%, #047857 100%) !important; color: #FFFFFF !important; }

/* ==========================================================================
   Motion Primitives, Shimmer Skeletons & Upload Bars
   ========================================================================== */
@keyframes inspira-beam-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes inspira-shimmer-sweep { 0% { transform: translateX(-140%) skewX(-20deg); } 100% { transform: translateX(260%) skewX(-20deg); } }
@keyframes inspira-marquee-x { from { transform: translateX(0); } to { transform: translateX(calc(-100% - var(--inspira-gap, 1rem))); } }
@keyframes ios-skeleton-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@keyframes ios-upload-sheen { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }

.inspira-border-beam {
  pointer-events: none;
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  padding: 1.5px;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  overflow: hidden;
}
.inspira-border-beam::before {
  content: "";
  position: absolute;
  inset: -120%;
  background: conic-gradient(from 0deg, transparent 0deg, transparent 285deg, var(--beam-from, #007AFF) 325deg, var(--beam-to, #38BDF8) 352deg, transparent 360deg);
  animation: inspira-beam-spin var(--beam-duration, 7s) linear infinite;
}

.inspira-spotlight-overlay {
  pointer-events: none;
  position: absolute;
  inset: 0;
  border-radius: inherit;
  opacity: 0;
  transition: opacity 240ms cubic-bezier(0.16, 1, 0.3, 1);
  background: radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 50%), var(--spot-color, rgba(0, 122, 255, 0.09)), transparent 65%);
}
.inspira-spotlight-card:hover .inspira-spotlight-overlay { opacity: 1; }

.inspira-shimmer-btn { position: relative; overflow: hidden; isolation: isolate; }
.inspira-shimmer-btn::after {
  content: "";
  position: absolute;
  inset: 0;
  width: 45%;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.28) 50%, transparent 100%);
  transform: translateX(-140%) skewX(-20deg);
  animation: inspira-shimmer-sweep 3.8s cubic-bezier(0.16, 1, 0.3, 1) infinite;
  pointer-events: none;
}

.inspira-marquee-mask {
  -webkit-mask-image: linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%);
  mask-image: linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%);
}
.inspira-marquee-track { display: flex; flex-shrink: 0; gap: var(--inspira-gap, 1rem); animation: inspira-marquee-x var(--inspira-duration, 32s) linear infinite; }
.inspira-marquee-track--reverse { animation-direction: reverse; }
.inspira-marquee-group:hover .inspira-marquee-track { animation-play-state: paused; }

.ios-skeleton {
  background-color: #E8EBF0 !important;
  background-image: linear-gradient(90deg, #E8EBF0 0%, #F5F7FA 42%, #FFFFFF 50%, #F5F7FA 58%, #E8EBF0 100%) !important;
  background-size: 220% 100% !important;
  animation: ios-skeleton-shimmer 1.55s ease-in-out infinite !important;
}
.ios-skeleton--dark {
  background-color: rgba(255, 255, 255, 0.08) !important;
  background-image: linear-gradient(90deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.16) 50%, rgba(255, 255, 255, 0.06) 100%) !important;
  background-size: 220% 100% !important;
  animation: ios-skeleton-shimmer 1.55s ease-in-out infinite !important;
}

.ios-upload-bar-fill {
  background-color: #007AFF !important;
  background-image: linear-gradient(90deg, #007AFF 0%, #38A3FF 45%, #66BDFF 50%, #38A3FF 55%, #007AFF 100%) !important;
  background-size: 200% 100% !important;
  animation: ios-upload-sheen 1.25s linear infinite !important;
}
.ios-upload-bar-fill--done { background-image: linear-gradient(90deg, #28B84E 0%, #34C759 100%) !important; animation: none !important; }
.ios-upload-bar-fill--error { background-image: linear-gradient(90deg, #E03124 0%, #FF3B30 100%) !important; animation: none !important; }

@media (prefers-reduced-motion: reduce) {
  .inspira-border-beam::before,
  .inspira-shimmer-btn::after,
  .inspira-marquee-track,
  .ios-skeleton,
  .ios-skeleton--dark,
  .ios-upload-bar-fill,
  .ios-glass-global-orb {
    animation: none !important;
  }
}
```

---

## 12. Accessibility, Responsive & Quality Checklist

- **Reduced Motion:** Always wrap root in `<MotionConfig reducedMotion="user">` and honor `@media (prefers-reduced-motion: reduce)` for all CSS keyframes and `useReducedMotion()` hooks.
- **Safe Area & Mobile Dock Clearance:** Add `pb-24 md:pb-12` to page `<main>` containers so content never hides behind the floating mobile glass dock.
- **Contrast Discipline:** Keep body text `#3C3C43` and headings `#111827` over light frosted glass (`rgba(255,255,255,0.72–0.84)`), and solid `#FFFFFF` inside modal dialogs (`.ios-modal-solid`).
- **Focus States:** Interactive controls use `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40`; inputs use `box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.18)`.
- **No Blocking Entry Splashes:** Render live content immediately on initial load and use shimmering `.ios-skeleton` placeholders for async data sections.
