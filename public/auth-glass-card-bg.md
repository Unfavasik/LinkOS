# Frosted Glass Auth Card & Vivid Sky-Meadow Background Specification

> **Universal, brand-neutral design & implementation guide** for recreating the crisp, high-definition translucent frosted-glass Login / Sign Up card floating over a vivid azure sky and sunlit wildflower meadow motion background.
>
> Drop this file into any React, Next.js, Vue, or plain HTML/CSS project—or feed it directly to an AI coding assistant—to reproduce the exact optical glass refraction, directional background veil, specular borders, typography contrast, and spring interactions.

---

## 1. Optical Architecture — Why the Background Glows Through the Card

The signature visual quality comes from **four carefully calibrated optical layers** stacked along the Z-axis. If any single layer is skipped (for example, forgetting `saturate(185%)` or using a flat gray scrim), the glass looks muddy instead of luminous.

```text
Layer 4 (z-30) : Sticky Frosted Top Nav (.ios-glass-nav)
                 rgba(255,255,255,0.74) + blur(22px) saturate(185%)

Layer 3 (z-10) : Luminous Translucent Glass Form Card (.ios-glass-card)
                 rgba(255,255,255,0.78) + blur(28px) saturate(185%)
                 1px solid rgba(255,255,255,0.90) outer rim
                 inset 0 1px 0 rgba(255,255,255,0.94) specular top catchlight

Layer 2 (z-0+) : Directional Contrast Veil (.ios-glass-video-veil)
                 Subtle vertical scrim on mobile; left-weighted horizontal scrim on desktop
                 so white hero typography reads crisply while the sky & meadow behind
                 the glass card remain vivid and bright.

Layer 1 (z-0)  : Full-Bleed Fixed Background (.fixed.inset-0)
                 Sunlit azure sky (top 60%) + rolling green wildflower meadow (bottom 40%)
                 over a matching #2B8AE8 canvas base so there is zero white flash on load.
```

### Why It Looks Ultra-Crisp
1. **Horizon-Split Refraction**: The background places vibrant sky blue in the upper half and emerald sunlit grass with crimson poppies in the lower half. Because the glass card sits directly across that horizon line, the top of the card softly refracts **cool azure blue** while the bottom refracts **warm meadow green**.
2. **Color-Boosting Backdrop Filter (`blur(28px) saturate(185%)`)**: Standard `blur()` washes colors into pale gray. Pairing a generous `28px` Gaussian blur with **`saturate(185%)`** amplifies the refracted sky and grass hues right through the `78%` translucent white glass.
3. **Cut-Glass Rim Highlight**: A `1px solid rgba(255, 255, 255, 0.90)` outer border combined with an `inset 0 1px 0 rgba(255, 255, 255, 0.94)` top bevel catches ambient light like real chamfered glass.
4. **Directional Scrim (Never Uniform Darkening)**: On desktop (`>= 1024px`), `.ios-glass-video-veil` applies a left-to-right gradient (`0.58 → 0.38 → 0.14`) so the white headline on the left has strong WCAG contrast while the right half behind the frosted glass card stays bright, colorful, and crystal clear.
5. **Anti-Flash Sky Canvas (`#2B8AE8`)**: Setting `background-color: #2B8AE8` on `.ios-glass-canvas` matches the top sky color immediately on first paint before the poster or video finishes decoding.

---

## 2. Background Layer — 3 Ready-to-Use Setups

Choose **Option A** for the full live-motion experience, **Option B** for an instant zero-asset CSS version, or **Option C** to generate a matching 4K photo/video wallpaper.

### Option A: Full-Bleed Looping Motion Video + Instant WebP Poster (Recommended)

```tsx
<div
  className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
  aria-hidden="true"
>
  <video
    src="/assets/auth-sky-meadow.mp4"
    poster="/assets/auth-sky-meadow-poster.webp"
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

#### Video & Poster Optimization Recipe (FFmpeg)
Keep the loop smooth, instant-starting, and lightweight (`< 1.8 MB` for a 6–10s seamless loop):

```bash
# 1. Encode 720p H.264 with faststart so playback begins immediately
ffmpeg -i source-meadow.mp4 \
  -vf "scale=1280:-2,fps=30" \
  -c:v libx264 -profile:v high -crf 24 -preset slow \
  -movflags +faststart -an \
  public/assets/auth-sky-meadow.mp4

# 2. Extract crisp first-frame WebP poster (instant paint before video starts)
ffmpeg -i public/assets/auth-sky-meadow.mp4 \
  -vframes 1 -q:v 82 \
  public/assets/auth-sky-meadow-poster.webp
```

---

### Option B: Pure CSS Sky-to-Meadow Atmospheric Fallback (Zero Assets Needed)

If you want the exact same top-blue / bottom-meadow glass refraction **without any video or image files**, drop `.ios-glass-sky-meadow-css` inside the fixed background wrapper:

```html
<div class="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
  <div class="ios-glass-sky-meadow-css absolute inset-0"></div>
  <div class="ios-glass-video-veil absolute inset-0"></div>
</div>
```

```css
.ios-glass-sky-meadow-css {
  background-color: #2B8AE8;
  background-image:
    /* Soft sunlit white cumulus cloud blooms (left & right upper sky) */
    radial-gradient(ellipse 38% 24% at 8% 24%, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.45) 45%, transparent 72%),
    radial-gradient(ellipse 34% 22% at 92% 26%, rgba(255, 255, 255, 0.94) 0%, rgba(255, 255, 255, 0.42) 48%, transparent 74%),
    radial-gradient(ellipse 26% 14% at 22% 52%, rgba(255, 255, 255, 0.65) 0%, transparent 70%),
    radial-gradient(ellipse 28% 14% at 84% 54%, rgba(255, 255, 255, 0.62) 0%, transparent 70%),
    /* Subtle warm crimson-poppy bokeh accents along the meadow crest */
    radial-gradient(circle 18px at 18% 72%, rgba(229, 57, 46, 0.55) 0%, transparent 70%),
    radial-gradient(circle 14px at 44% 62%, rgba(229, 57, 46, 0.45) 0%, transparent 70%),
    radial-gradient(circle 16px at 78% 70%, rgba(229, 57, 46, 0.50) 0%, transparent 70%),
    /* Rolling sunlit emerald grassy hill arc across the bottom 44% */
    radial-gradient(ellipse 95% 46% at 50% 102%, #3E7E1E 0%, #5CA92C 44%, #82C33E 68%, transparent 70%),
    /* Vivid daytime azure sky zenith fading smoothly to luminous horizon */
    linear-gradient(
      180deg,
      #1F7EE0 0%,
      #3496F2 26%,
      #6BB8FF 52%,
      #B8E0FF 68%,
      #5CA92C 74%,
      #3B7A1E 100%
    );
}
```

---

### Option C: AI Wallpaper / Video Generation Prompt

Use this prompt with any high-resolution image or video generator to recreate the exact photographic backdrop:

> **Prompt:**
> *"Ultra-crisp, bright daytime landscape photograph of a gentle rolling emerald-green grassy meadow hill under a vivid azure blue sky. Top 60% is a clear radiant sky (#2B8AE8 to #7CC2FF) with soft sunlit white cumulus clouds framing the upper-left and upper-right edges, leaving the center sky open and clean. Bottom 40% is a lush sunlit green grass hill dotted with bright crimson-red wild poppies and tiny white daisies gently swaying in a light summer breeze. Natural daylight, high dynamic range, crisp clarity, clean horizon centered around 58% down the frame, serene optimistic atmosphere, 16:9 widescreen, no people, no buildings, no text."*

---

## 3. Complete Copy-Paste CSS (`auth-glass.css`)

Include this stylesheet alongside Tailwind CSS (or standalone). Every value below is exact and production-tuned.

```css
/* ==========================================================================
   Translucent Frosted Glass Auth System (Sky & Meadow Backdrop)
   ========================================================================== */

/* 1. Root Canvas — anti-flash sky blue fallback & clean SF/system typography */
.ios-glass-canvas {
  position: relative;
  min-height: 100vh;
  overflow-x: clip; /* Keeps position: sticky and backdrop-filter intact */
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif;
  background-color: #2B8AE8;
  color: #1C1C1E;
  -webkit-font-smoothing: antialiased;
}

/* 2. Directional Video / Photo Contrast Veil
      Mobile: light upper sky + grounded lower meadow
      Desktop (>=1024px): left-weighted scrim for white hero text, bright right for glass card */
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

/* 3. White Hero Text & Footer Links Directly Over Sky/Meadow */
.ios-glass-hero-text {
  color: #FFFFFF;
  text-shadow: 0 2px 16px rgba(10, 30, 68, 0.45);
}

/* 4. Sticky Frosted Top Navigation Bar */
.ios-glass-nav {
  background: rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(22px) saturate(185%);
  -webkit-backdrop-filter: blur(22px) saturate(185%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.76);
  box-shadow: 0 1px 0 rgba(15, 23, 42, 0.06);
}

/* 5. Signature Luminous Translucent Auth Card
      Refracts sky blue through the upper half and meadow green through the lower half */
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

/* 6. Desktop Left-Column Dark Frosted Showcase Box */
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

/* 7. Glossy App Icon Squircles (Brand Blue & Success Green) */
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
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: linear-gradient(145deg, #3ED868 0%, #28B44B 100%);
  border: 1px solid rgba(255, 255, 255, 0.42);
  box-shadow:
    0 14px 28px -8px rgba(52, 199, 89, 0.46),
    0 4px 10px -2px rgba(40, 180, 75, 0.24),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.48);
}

/* 8. Frosted Segmented Mode Switcher (Login / Sign Up)
      Mobile: airy frosted pill floating over sky
      Desktop (>=1024px): subtle recessed track inside the white glass card */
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

@media (min-width: 1024px) {
  .ios-glass-segmented--inset {
    background: rgba(118, 118, 128, 0.12);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    border: 1px solid rgba(60, 60, 67, 0.06);
    box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.05);
  }
}

.ios-glass-thumb {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.98);
  border-radius: 11px;
  box-shadow:
    0 3px 10px rgba(15, 23, 42, 0.12),
    0 1px 2px rgba(15, 23, 42, 0.06);
}

/* 9. Translucent Recessed Form Inputs */
.ios-glass-input {
  height: 50px;
  border-radius: 14px;
  background: rgba(242, 242, 247, 0.75);
  border: 1px solid rgba(60, 60, 67, 0.10);
  color: #1C1C1E;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    box-shadow 160ms ease;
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

/* 10. Primary Glossy Blue CTA Button */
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
  transition:
    transform 140ms cubic-bezier(0.16, 1, 0.3, 1),
    filter 160ms ease,
    box-shadow 160ms ease,
    opacity 160ms ease;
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

/* 11. Frosted OAuth Social Pill Buttons */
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
  transition:
    transform 150ms cubic-bezier(0.16, 1, 0.3, 1),
    background-color 150ms ease,
    box-shadow 150ms ease;
}

.ios-glass-pill:hover {
  background: rgba(255, 255, 255, 0.88);
  transform: translateY(-1px);
  box-shadow:
    0 8px 18px -6px rgba(15, 23, 42, 0.12),
    0 2px 4px rgba(15, 23, 42, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}

.ios-glass-pill:active {
  transform: scale(0.98);
}

/* 12. Authentic 51x31px Spring Toggle Switch */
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
  box-shadow:
    0 3px 8px rgba(0, 0, 0, 0.16),
    0 1px 2px rgba(0, 0, 0, 0.10);
  transition: transform 240ms cubic-bezier(0.34, 1.4, 0.64, 1);
}

/* 13. Graceful Fallback for Browsers Without backdrop-filter */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .ios-glass-card,
  .ios-glass-nav {
    background: rgba(255, 255, 255, 0.94);
  }
  .ios-glass-showcase {
    background: rgba(12, 24, 44, 0.78);
  }
}

/* 14. Reduced Motion Support */
@media (prefers-reduced-motion: reduce) {
  .ios-glass-cta,
  .ios-glass-pill,
  .ios-glass-input,
  .ios-switch-track,
  .ios-switch-thumb {
    transition: none;
  }
}
```

---

## 4. Quick-Scan Token Reference

| Element | Background | Backdrop Filter | Border | Radius | Height |
|---|---|---|---|---|---|
| **Canvas Fallback** | `#2B8AE8` | — | — | — | `min-h-screen` |
| **Top Frosted Nav** | `rgba(255, 255, 255, 0.74)` | `blur(22px) saturate(185%)` | `1px solid rgba(255,255,255,0.76)` bottom | `0` | `56px` / `64px` |
| **Auth Glass Card** | `rgba(255, 255, 255, 0.78)` | `blur(28px) saturate(185%)` | `1px solid rgba(255,255,255,0.90)` | `28px` | auto |
| **Desktop Showcase** | `rgba(12, 24, 44, 0.36)` | `blur(22px) saturate(165%)` | `1px solid rgba(255,255,255,0.22)` | `24px` | auto |
| **Segmented Track (Mobile)** | `rgba(255, 255, 255, 0.42)` | `blur(20px) saturate(180%)` | `1px solid rgba(255,255,255,0.68)` | `14px` | `48px` |
| **Segmented Track (Desktop)** | `rgba(118, 118, 128, 0.12)` | none | `1px solid rgba(60,60,67,0.06)` | `14px` | `48px` |
| **Segmented Thumb** | `rgba(255, 255, 255, 0.96)` | — | `1px solid rgba(255,255,255,0.98)` | `11px` | `40px` |
| **Glass Input** | `rgba(242, 242, 247, 0.75)` | — | `1px solid rgba(60,60,67,0.10)` | `14px` | `50px` |
| **Glass Input (Focus)** | `rgba(255, 255, 255, 0.94)` | — | `1px solid #007AFF` + `4px` ring | `14px` | `50px` |
| **Primary Blue CTA** | `180deg, #1E8FFF → #007AFF → #006BE6` | — | `1px solid rgba(255,255,255,0.24)` | `15px` | `52px` |
| **OAuth Glass Pill** | `rgba(255, 255, 255, 0.68)` | `blur(14px) saturate(160%)` | `1px solid rgba(255,255,255,0.88)` | `14px` | `46px` |
| **Brand Squircle** | `145deg, #1A8CFF → #0066CC` | — | `1px solid rgba(255,255,255,0.38)` | `18px` | `64×64px` |

### Core Text & Accent Palette

```text
Primary Dark Ink (inside card):   #1C1C1E
Secondary Label Gray:             #6E6E73
Placeholder & Leading Icon Gray:  #8E8E93
Primary System Blue:              #007AFF
Success Green / Active Switch:    #34C759
Alert Red:                        #FF3B30
Trust Shield Accent (over sky):   #4ADE80
Hero White Text (over sky):       #FFFFFF + text-shadow: 0 2px 16px rgba(10, 30, 68, 0.45)
```

---

## 5. Complete Drop-In React + Tailwind + Motion Component

Install dependencies:

```bash
npm install lucide-react motion
```

Create `GlassAuthPage.tsx` (100% brand-neutral — swap `appName`, `videoSrc`, `posterSrc`, and `onSubmit` with your own):

```tsx
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';

type AuthMode = 'login' | 'signup';

interface GlassAuthPageProps {
  appName?: string;
  initialMode?: AuthMode;
  videoSrc?: string;
  posterSrc?: string;
  onLogin?: (data: { email: string; password: string; remember: boolean }) => Promise<void> | void;
  onSignup?: (data: { fullName: string; email: string; password: string }) => Promise<void> | void;
  onSocialAuth?: (provider: 'google' | 'github' | 'discord') => void;
  onBackHome?: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Zap,
    title: 'Instant workspace setup',
    desc: 'Launch and publish in minutes with zero configuration.',
  },
  {
    icon: Layers,
    title: 'Refined design out of the box',
    desc: 'Responsive layouts crafted for every mobile and desktop screen.',
  },
  {
    icon: ShieldCheck,
    title: 'Protected by default',
    desc: 'End-to-end encrypted sessions and reliable cloud backups.',
  },
];

const SpringSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label?: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className="inline-flex min-h-[44px] items-center gap-2.5 text-left"
  >
    <span
      className="ios-switch-track shrink-0"
      style={{ backgroundColor: checked ? '#34C759' : 'rgba(120, 120, 128, 0.28)' }}
    >
      <span
        className="ios-switch-thumb"
        style={{ transform: checked ? 'translateX(20px)' : 'translateX(0px)' }}
      />
    </span>
    {label && <span className="text-[14px] font-medium text-[#1C1C1E]">{label}</span>}
  </button>
);

export const GlassAuthPage: React.FC<GlassAuthPageProps> = ({
  appName = 'YourApp',
  initialMode = 'login',
  videoSrc,
  posterSrc,
  onLogin,
  onSignup,
  onSocialAuth,
  onBackHome,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [agreed, setAgreed] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin?.({ email, password, remember });
    } else {
      await onSignup?.({ fullName, email, password });
    }
  };

  return (
    <div className="ios-glass-canvas flex flex-col overflow-x-clip">
      {/* LAYER 1 & 2: Full-bleed Sky & Meadow Background + Directional Contrast Veil */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {videoSrc ? (
          <video
            src={videoSrc}
            poster={posterSrc}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            className="h-full w-full object-cover"
          />
        ) : posterSrc ? (
          <img src={posterSrc} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="ios-glass-sky-meadow-css absolute inset-0" />
        )}
        <div className="ios-glass-video-veil absolute inset-0" />
      </div>

      {/* LAYER 4: Sticky Frosted Top Navigation */}
      <header className="ios-glass-nav sticky top-0 z-30">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:h-16 lg:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-medium text-[#007AFF] transition-opacity hover:opacity-75"
          >
            <ChevronLeft className="h-5 w-5 -ml-1.5" strokeWidth={2.2} aria-hidden="true" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 text-[15px] font-semibold text-[#007AFF] transition-opacity hover:opacity-75 lg:hidden"
          >
            {mode === 'login' ? 'Sign Up' : 'Login'}
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="ios-glass-cta hidden !h-10 items-center justify-center !rounded-xl px-4 text-[14px] font-semibold text-white lg:inline-flex"
          >
            {mode === 'login' ? 'Sign Up' : 'Login'}
          </button>
        </div>
      </header>

      {/* LAYER 3: Centered Mobile Glass Sheet / Wide 2-Column Desktop Split */}
      <main className="relative z-10 mx-auto flex w-full max-w-[464px] flex-1 flex-col justify-center px-4 pt-8 pb-12 sm:px-6 sm:pt-10 sm:pb-14 lg:max-w-6xl lg:px-8 lg:py-10">
        <div className="w-full lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,520px)] lg:items-center lg:gap-12 xl:gap-16">
          {/* Desktop Left Showcase Column */}
          <aside className="hidden lg:flex lg:flex-col lg:justify-center lg:pr-4">
            <div className="ios-glass-squircle flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-white" strokeWidth={2.1} aria-hidden="true" />
            </div>

            <h1 className="ios-glass-hero-text mt-6 max-w-lg text-[40px] xl:text-[46px] font-bold leading-[1.08] tracking-[-0.03em] text-white">
              {mode === 'login' ? `Sign in to ${appName}` : `Create your ${appName} account`}
            </h1>

            <p className="ios-glass-hero-text mt-3.5 max-w-md text-[16px] leading-[1.55] text-white/90">
              {mode === 'login'
                ? 'Pick up right where you left off with all your projects synced and ready.'
                : 'Get started in minutes with a fast, focused workspace built for clarity.'}
            </p>

            {/* Dark Frosted Glass Feature Box */}
            <div className="ios-glass-showcase mt-8 max-w-lg divide-y divide-white/12 px-5 py-1.5">
              {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3.5 py-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-white/15 text-white">
                    <Icon className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold tracking-[-0.01em] text-white">{title}</p>
                    <p className="mt-0.5 text-[13.5px] leading-[1.45] text-white/80">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="ios-glass-hero-text mt-7 flex items-center gap-1.5 text-[12.5px] font-medium text-white/85">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <span>Your data is protected with industry-standard encryption.</span>
            </p>
          </aside>

          {/* Auth Card Column */}
          <section className="w-full" aria-label={mode === 'login' ? 'Login' : 'Sign Up'}>
            {/* Mobile Hero Header */}
            <div className="text-center lg:hidden">
              <div className="ios-glass-squircle mx-auto flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-white" strokeWidth={2.1} aria-hidden="true" />
              </div>
              <h1 className="ios-glass-hero-text mt-5 text-[28px] font-bold leading-[1.16] tracking-[-0.025em] text-white">
                {mode === 'login' ? `Sign in to ${appName}` : `Create your ${appName} account`}
              </h1>
              <p className="ios-glass-hero-text mt-2 text-[15px] leading-[1.45] text-white/95">
                {mode === 'login'
                  ? 'Welcome back. Sign in to continue.'
                  : 'Create your account and get started in minutes.'}
              </p>
            </div>

            {/* Mobile Floating Frosted Segmented Switch */}
            <div className="ios-glass-segmented relative mt-6 grid grid-cols-2 lg:hidden" role="tablist">
              {(['login', 'signup'] as const).map((tab) => {
                const active = mode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(tab)}
                    className={`relative z-10 flex min-h-[40px] items-center justify-center rounded-[11px] text-[14px] font-semibold transition-colors ${
                      active ? 'text-[#1C1C1E]' : 'text-[#1C1C1E]/75 hover:text-[#1C1C1E]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="authSegmentedThumbMobile"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="ios-glass-thumb absolute inset-0 -z-10"
                        aria-hidden="true"
                      />
                    )}
                    <span>{tab === 'login' ? 'Login' : 'Sign Up'}</span>
                  </button>
                );
              })}
            </div>

            {/* SIGNATURE TRANSLUCENT FROSTED GLASS CARD */}
            <div className="ios-glass-card mt-5 p-6 sm:p-8 lg:mt-0 lg:p-9">
              {/* Desktop Card Heading + Inset Segmented Control */}
              <div className="mb-6 hidden lg:block">
                <h2 className="text-[22px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1C1C1E]">
                  {mode === 'login' ? 'Welcome back' : 'Get started free'}
                </h2>
                <p className="mt-1 text-[13.5px] text-[#6E6E73]">
                  {mode === 'login'
                    ? 'Enter your credentials to access your account.'
                    : 'Fill in your details below to create your account.'}
                </p>

                <div
                  className="ios-glass-segmented ios-glass-segmented--inset relative mt-5 grid grid-cols-2"
                  role="tablist"
                >
                  {(['login', 'signup'] as const).map((tab) => {
                    const active = mode === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMode(tab)}
                        className={`relative z-10 flex min-h-[40px] items-center justify-center rounded-[11px] text-[14px] transition-colors ${
                          active ? 'font-semibold text-[#1C1C1E]' : 'font-medium text-[#6E6E73] hover:text-[#1C1C1E]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="authSegmentedThumbDesktop"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="ios-glass-thumb absolute inset-0 -z-10"
                            aria-hidden="true"
                          />
                        )}
                        <span>{tab === 'login' ? 'Login' : 'Sign Up'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.form
                  key={mode}
                  onSubmit={handleSubmit}
                  initial={{ opacity: 0, x: mode === 'login' ? -10 : 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: mode === 'login' ? 10 : -10 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your full name"
                          className="ios-glass-input w-full pl-11 pr-4 text-[15px]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]" />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="ios-glass-input w-full pl-11 pr-4 text-[15px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-password" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8E8E93]" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'login' ? 'Enter your password' : 'Create a password'}
                        className="ios-glass-input w-full pl-11 pr-12 text-[15px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E93] hover:text-[#1C1C1E]"
                      >
                        {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    </div>
                  </div>

                  {mode === 'login' ? (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <SpringSwitch checked={remember} onChange={() => setRemember((v) => !v)} label="Remember me" />
                      <a href="#forgot" className="text-[14px] font-medium text-[#007AFF] hover:opacity-75">
                        Forgot password?
                      </a>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 pt-0.5">
                      <SpringSwitch checked={agreed} onChange={() => setAgreed((v) => !v)} />
                      <p className="text-[13px] leading-[1.4] text-[#6E6E73]">
                        I agree to the{' '}
                        <a href="#terms" className="font-medium text-[#007AFF] hover:underline">
                          Terms
                        </a>{' '}
                        and{' '}
                        <a href="#privacy" className="font-medium text-[#007AFF] hover:underline">
                          Privacy Policy
                        </a>
                        .
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={mode === 'signup' && !agreed}
                    className="ios-glass-cta mt-1 flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                  >
                    <span>{mode === 'login' ? `Sign In to ${appName}` : `Create ${appName} Account`}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </motion.form>
              </AnimatePresence>

              {/* Divider */}
              <div className="my-6 flex items-center gap-3" aria-hidden="true">
                <div className="h-px flex-1 bg-black/[0.08]" />
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6E6E73]">
                  Or continue with
                </span>
                <div className="h-px flex-1 bg-black/[0.08]" />
              </div>

              {/* Frosted Glass Social Pills */}
              <div className="grid grid-cols-3 gap-2.5">
                {(['google', 'github', 'discord'] as const).map((provider) => (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => onSocialAuth?.(provider)}
                    className="ios-glass-pill flex items-center justify-center px-2 text-[14px] font-medium capitalize text-[#1C1C1E]"
                  >
                    {provider}
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Switch Prompt & Security Note */}
            <p className="ios-glass-hero-text mt-5 text-center text-[14px] text-white/95">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                className="font-semibold text-white underline underline-offset-4 hover:opacity-80"
              >
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};
```

---

## 6. Pure HTML + CSS Minimal Starter (No Framework Needed)

Copy-paste into any `.html` file (with `auth-glass.css` from Section 3) to see the translucent frosted glass card refracting the sky-and-meadow background immediately:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sign In</title>
    <link rel="stylesheet" href="./auth-glass.css" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      .bg-layer { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
      .bg-media { width: 100%; height: 100%; object-fit: cover; }
      .bg-veil  { position: absolute; inset: 0; }
      .auth-wrap {
        position: relative; z-index: 10; min-height: 100vh;
        display: flex; align-items: center; justify-content: center; padding: 32px 16px;
      }
      .auth-card { width: 100%; max-width: 440px; padding: 32px; }
      .field { margin-top: 16px; }
      .field label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 600; color: #1C1C1E; }
      .field input { width: 100%; padding: 0 16px; font-size: 15px; }
      .submit-btn { width: 100%; margin-top: 22px; font-size: 15px; font-weight: 600; cursor: pointer; }
    </style>
  </head>
  <body class="ios-glass-canvas">
    <div class="bg-layer" aria-hidden="true">
      <!-- Swap with <video class="bg-media" src="..." poster="..." autoplay muted loop playsinline></video> -->
      <div class="ios-glass-sky-meadow-css bg-veil"></div>
      <div class="ios-glass-video-veil bg-veil"></div>
    </div>

    <main class="auth-wrap">
      <section class="ios-glass-card auth-card" aria-label="Sign in">
        <h1 style="font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: #1C1C1E;">
          Welcome back
        </h1>
        <p style="margin-top: 4px; font-size: 14px; color: #6E6E73;">
          Sign in to continue to your workspace.
        </p>

        <form>
          <div class="field">
            <label for="email">Email Address</label>
            <input id="email" type="email" required placeholder="you@example.com" class="ios-glass-input" />
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input id="password" type="password" required placeholder="Enter your password" class="ios-glass-input" />
          </div>
          <button type="submit" class="ios-glass-cta submit-btn">Sign In</button>
        </form>
      </section>
    </main>
  </body>
</html>
```

---

## 7. Visual Quality Checklist

When applying this design on any new website, verify these 6 details so the glass quality stays razor-sharp:

1. **Always keep `saturate(185%)` alongside `blur(28px)`** — without `saturate`, white translucency turns the sky and meadow into dull beige/gray.
2. **Never use `overflow: hidden` on `.ios-glass-canvas`** — always use `overflow-x: clip`, otherwise sticky frosted navigation bars break and `backdrop-filter` can flicker on Safari/iOS.
3. **Keep card opacity strictly between `0.74` and `0.80`** — lower than `0.70` harms form input readability over bright clouds; higher than `0.86` kills the colorful blue-to-green refraction glow.
4. **Always include `-webkit-backdrop-filter`** right below `backdrop-filter` for Safari and iOS WebKit browsers.
5. **Preserve the top inner specular rim (`inset 0 1px 0 rgba(255, 255, 255, 0.94)`)** — this 1px highlight is what separates premium frosted liquid glass from a plain semi-transparent white box.
6. **Match the canvas base (`#2B8AE8`) to the sky zenith** and supply a WebP `poster` on `<video>` so the screen looks finished from millisecond zero with zero black or white flicker.
