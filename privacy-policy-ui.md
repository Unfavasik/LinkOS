# Legal, Privacy Policy & Terms UI/UX Blueprint (100% Exact Live Clone)

A 100% brand-agnostic, line-for-line copy-paste blueprint (**AI Prompt + Exact 3-Font Cascade + Measured Metrics + Ambient Glass Backdrop + All 13 Buttons + Complete Code**) measured directly from the live rendered page in Chromium on **both mobile (`390×844`) and desktop (`1280×800`)**.

Only change the 4 values in `BRAND` at the top of `LegalPage.tsx` (`name`, `lastUpdated`, `supportPath`, `deleteAccountPath`).

> **Why earlier clones looked different — especially `Jump to clause`:**
> 1. **Exact 3-Font Cascade (measured live in Chromium):**
>    - **`-apple-system` / SF Pro system stack** (`--ios-font`) renders **`body`, `h1`, `h2`, `h3`, `button`, `a`, `li`, and normal `span`** — including the **`Jump to clause` chip button text** (`01 Using ...`), `Copy link`, `Print`, mobile tabs, and sidebar labels.
>    - **`Figtree` (`400, 500, 600, 700`)** renders **`<p>` tags ONLY** — including the uppercase **`JUMP TO CLAUSE`** label, hero lead, intro copy, clause body paragraphs, `IN PLAIN ENGLISH — KEY TAKEAWAYS`, sidebar group labels, Prev/Next card text, and mobile support card text.
>    - **`IBM Plex Mono` (`400, 500, 600, 700`)** renders **`.font-mono` only** — version badge (`v2.4`), mobile counter (`01 / 09`), sidebar counts (`6`, `5`, `3`), `Jump to clause` chip index (`01`), and formal clause number badge (`01`).
>    - *Android note:* On iOS/macOS, `-apple-system` renders true **SF Pro**. On Android/Windows, it renders system **Roboto / Segoe UI**. If you want a **100% clone of the live CSS cascade**, keep Section 6 as-is. If you want **no Android Roboto fallback**, change the single `--ios-font` line in Section 6 to `'Figtree', -apple-system, ...`.
> 2. **Exact `.ios-glass-pill` height (`46px`):** The real page does **NOT** put `!h-auto` on `Copy link`, `Print`, `Clear search`, or **`Jump to clause` chips** — so every one of them renders at an exact **`height: 46px`**, `border-radius: 12px` (via `!rounded-xl`). Earlier docs had `!h-auto`, which shrunk the chips down.
> 3. **Exact unlayered `h1` / `h2` / `h3` overrides:** Unlayered CSS `.ios-app h1` (`weight: 700; letter-spacing: -0.02em`) and `.ios-app h2, .ios-app h3` (`weight: 600; letter-spacing: -0.01em`) override Tailwind's `font-bold` and `tracking-[-0.034em]` / `[-0.028em]` / `[-0.018em]`.
> 4. **Ambient backdrop & mobile overflow fix:** Keep `.ios-glass-global-backdrop` (sky-blue → aqua → meadow gradient + veil + 3 blurred orbs + optional blurred wallpaper image) AND keep `min-w-0 flex-1` on the mobile support card text wrapper + `grid-cols-1 sm:grid-cols-2` on Prev/Next cards so text never clips on `360px`–`430px` phones.

---

## 1. Ready-to-Paste AI Prompt

Paste this prompt into any AI coding assistant to recreate the **exact** same fonts, button heights, shadows, ambient glass backdrop, and mobile/desktop layout line-for-line:

```text
Build a Legal & Trust Center page (Terms of Service, Privacy Policy, Payments & Refunds, Community Guidelines, Acceptable Use Policy, Content Policy, DMCA & Copyright, Cookies Policy, and Data Deletion) using React 19, TypeScript, Tailwind CSS v4, lucide-react, motion/react, and react-router-dom.

EXACT 3-FONT CASCADE (100% LIVE CLONE — DO NOT FLATTEN):
1. Load Google Fonts in index.html <head> AND top of src/index.css:
   - Figtree (weights 400, 500, 600, 700)
   - IBM Plex Mono (weights 400, 500, 600, 700)
2. Set variables:
   --ios-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif;
   --font-family-body: 'Figtree', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
   --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
3. EXACT element-to-font mapping (must match this exact split):
   - html, body, #root, button, input, textarea, select, a, li, .ios-app, .ios-app h1, .ios-app h2, .ios-app h3 -> var(--ios-font)
   - Unlayered p -> var(--font-family-body) (Figtree!)
   - .font-mono -> var(--font-mono) (IBM Plex Mono!)
4. EXACT unlayered heading overrides (beat Tailwind utility classes):
   - .ios-app h1 { font-family: var(--ios-font); font-weight: 700; letter-spacing: -0.02em; }
   - .ios-app h2, .ios-app h3 { font-family: var(--ios-font); font-weight: 600; letter-spacing: -0.01em; }
   (So H1 renders 30px/42px w700 ls -0.6px/-0.84px, H2 renders 24px/28px w600 ls -0.24px/-0.28px, H3 renders 16.5px/18px w600 ls -0.165px/-0.18px.)
5. Enable -webkit-font-smoothing: antialiased, -moz-osx-font-smoothing: grayscale, text-rendering: optimizeLegibility.
(Optional Android override: ONLY if you want Figtree instead of Android Roboto on buttons/headings, swap --ios-font to 'Figtree', -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif.)

EXACT JUMP TO CLAUSE SPEC (CRITICAL):
- Heading label <p> "Jump to clause": Figtree, 11.5px, weight 600, line-height 16.4px, letter-spacing 0.69px (0.06em), uppercase, color #8E8E93.
- Chip button <button>: .ios-glass-pill WITHOUT !h-auto -> exact height 46px, padding 6px 12px (px-3 py-1.5), border-radius 12px (!rounded-xl), background rgba(255,255,255,0.68), backdrop-filter blur(14px) saturate(160%), border 1px solid rgba(255,255,255,0.88), shadow 0 4px 12px -4px rgba(15,23,42,0.08), 0 1px 2px rgba(15,23,42,0.04), inset 0 1px 0 rgba(255,255,255,0.92).
  - Chip number <span>: IBM Plex Mono, 11px, weight 600, line-height 15.7px, tabular-nums, color #007AFF.
  - Chip title <span>: var(--ios-font), 12.5px, weight 500, line-height 17.9px, color #3C3C43 (hover #007AFF).

AMBIENT GLASS BACKDROP (CRITICAL — DO NOT OMIT):
- Render a fixed full-viewport ambient wallpaper behind the page (.ios-glass-global-backdrop, position: fixed; inset: 0; z-index: 0; pointer-events: none):
  - Light mode: linear-gradient(180deg, #CFE8FF 0%, #E7F3FF 48%, #DFF4EC 100%) + radial/linear frosted veil + 3 soft blurred ambient orbs (sky top-left, aqua right, meadow bottom-center) + optional blurred background photo (.ios-glass-global-photo, blur(22px) saturate(132%) brightness(1.06), opacity 0.62).
  - Dark mode: linear-gradient(180deg, #070B14 0%, #0B1120 48%, #090D16 100%) + subtle blue/indigo radial glows.
- Keep the page content wrapper at relative z-10 with transparent background so the sky-blue/aqua/meadow tint shines behind every frosted glass card and between Prev/Next & Support cards.

ALL 13 BUTTONS (100% EXACT):
- Wrap root in .ios-app .ios-glass-theme.
- Glossy Blue Primary CTAs (a.bg-[#007AFF], button.bg-[#007AFF]): linear-gradient(180deg, #1E8FFF 0%, #007AFF 58%, #006BE6 100%), 1px rgba(255,255,255,0.24) border, blue drop shadow + inset top specular highlight, brightness(1.04) on hover.
- Frosted Glass Utility Pills (.ios-glass-pill !rounded-xl, NO !h-auto): height 46px, Copy link / Print (px-3.5 py-2, text-[12.5px] font-semibold, #1C1C1E), Clear search (px-3.5 py-2, text-[13px] font-semibold), Jump to clause chips (px-3 py-1.5, text-[12.5px] font-medium, #3C3C43).
- Active Mobile Policy Tab Pill (.ios-glass-active-pill): glossy blue gradient, white text & icon, rounded-xl px-3.5 py-2 text-[13px] font-semibold, height ~36.6px.
- Inactive Mobile Policy Tab Pill: text-[#3C3C43], micro glossy colored squircle icon, hover bg-white/55, height 36px.
- Mobile Rail Scroll Arrows: 28x28 circular white buttons (w-7 h-7 rounded-full bg-white border border-white text-[#007AFF] shadow-[0_4px_12px_-3px_rgba(0,122,255,0.28)] active:scale-95).
- Desktop Sidebar Tabs: shared Framer Motion layoutId="legal-desktop-active" floating highlight (.ios-glass-row-active, spring stiffness 420 damping 34). Core rows: py-2.5 (46px high), font-semibold. Standards rows: py-2 (42px high), font-medium (semibold active).
- Red Delete Account Button: rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] px-4 h-10 text-[13.5px] font-semibold text-white.
- Prev / Next Policy Cards: grid-cols-1 sm:grid-cols-2 gap-3, each button w-full min-w-0 ios-glass-card !rounded-2xl p-4 hover:border-[#007AFF]/45 active:scale-[0.99], with 32x32 rounded-xl bg-[#007AFF]/10 arrow box.
- Mobile Support Footer Card: ios-glass-card !rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3; text group MUST have min-w-0 flex-1 so nothing ever clips off the left edge on mobile; Contact button has shrink-0 whitespace-nowrap.
- Clause hover deep-link button, Search clear button, and Quick search underlined keyword links.

MOBILE-FIRST SAFETY:
- Root uses w-full max-w-full overflow-x-clip; box-sizing: border-box.
- Every flex row with text + icon/button MUST put min-w-0 flex-1 on the text wrapper so long titles never clip or trigger horizontal scrolling on 360px-430px viewports.

LAYOUT:
- Top Editorial Header (luminous frosted band): Breadcrumb, meta row, H1, lead copy, frosted instant search bar with quick keywords, 3-column Trust Pillars.
- Mobile sticky switcher dock (< lg): "Policies 01 / 09" + "Swipe left & right" cue row, frosted pill rail with fade-edge scroll arrows, and GPU-driven horizontal scroll progress track (requestAnimationFrame transform).
- Desktop sticky sidebar (lg+): grouped directory ("Core Agreements" & "Platform Standards") + "Legal & Privacy Desk" card.
- Main reading canvas (lg:col-span-8 xl:col-span-9): .ios-glass-stage-shell rounded-[28px].
  - Search results view with live clause count, "Open document" smooth-scroll, empty state with glossy blue "Ask Support Team" button.
  - Reading view (160ms cubic-bezier(0.16,1,0.3,1) swap): 8-color policy-tinted banner, intro copy (max-w-[68ch]), "In Plain English — Key Takeaways" spotlight card (3.5px left #007AFF border), "Jump to clause" 46px frosted chips, numbered clauses (01, 02...), Data Deletion red action card, verification stamp, and Prev/Next cards.
- URL sync (?policy=privacy or #privacy), ARIA tablist semantics, @media print rules, prefers-reduced-motion respected everywhere.
```

---

## 2. Exact 3-Font System (Measured Live from Chromium)

### 2A. Load Both Google Fonts (`index.html` `<head>` AND/OR top of `src/index.css`)

**Recommended (`index.html` `<head>` — fastest on mobile):**
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap"
  rel="stylesheet"
/>
```

**CSS `@import` (already included at line 1 of Section 6 below):**
```css
@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap');
```

### 2B. Font Variables & Exact Cascade Rules

```css
:root {
  /* System UI stack: renders SF Pro on iOS/macOS, Roboto on Android, Segoe UI on Windows */
  --ios-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif;
  /* Applied ONLY to <p> tags (exact match to live rendered cascade) */
  --font-family-body: 'Figtree', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  /* Applied to .font-mono badges, version, counts, and clause indexes */
  --font-family-code: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
}

@theme {
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
}
```

### 2C. Exact Element-by-Element Measured Typography & Box Map (`390×844` Mobile / `1280×800` Desktop)

| Page Element | Tag | **Rendered Font** | Size (Mob / Desk) | Weight | Line Height | Letter Spacing | Height / Padding / Radius | Color (Light) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Document Body | `body` | **SF Pro** (`-apple-system`) | `15px` | `400` | `21.8px` (`1.45`) | `normal` | — | `#3C3C43` |
| Hero Eyebrow (`Legal & Trust Center · ...`) | `p` | **Figtree** | `12.5px` | `500` | `17.9px` | `normal` | — | `#6B7280` (`#007AFF` label) |
| **Page H1** (`Terms, Privacy & Platform Policies`) | `h1` | **SF Pro** (`-apple-system`) | `30px` / `42px` | **`700`** | `31.8px` / `44.5px` (`1.06`) | **`-0.6px` / `-0.84px`** (`-0.02em`) | — | `#111827` |
| Hero Lead Paragraph | `p` | **Figtree** | `15px` / `15.5px` | `400` | `23.7px` (`1.58`) | `normal` | — | `#3C3C43` |
| Trust Pillar Title | `p` | **Figtree** | `13.5px` | `600` | `19.3px` | `-0.162px` (`-0.012em`) | — | `#111827` |
| Trust Pillar Detail | `p` | **Figtree** | `12.5px` | `400` | `18.1px` (`1.45`) | `normal` | — | `#6B7280` |
| Mobile Counter (`01 / 09`) | `span` | **IBM Plex Mono** | `11.5px` | `600` | — | `normal` | — | `#007AFF` |
| Mobile Active Tab (`Terms`) | `button` | **SF Pro** (`-apple-system`) | `13px` | `600` | `18.6px` | `normal` | `36.6px` / `8px 14px` / `12px` | `#FFFFFF` on glossy `#007AFF` |
| Mobile Inactive Tab (`Privacy`) | `button` | **SF Pro** (`-apple-system`) | `13px` | `600` | `18.6px` | `normal` | `36.0px` / `8px 14px` / `12px` | `#3C3C43` |
| Sidebar Group Label (`CORE AGREEMENTS`, `PLATFORM STANDARDS`) | `p` | **Figtree** | `11px` | `600` | `15.7px` | `0.66px` (`0.06em`) | `6px 12px 8px` / `4px 12px 8px` | `#8E8E93` (`uppercase`) |
| Sidebar Core Row (`Terms of Service`) | `button` | **SF Pro** (`-apple-system`) | `13.5px` | `600` label | `19.3px` | `normal` | `46.0px` / `10px 12px` / `14px` | active `#007AFF`, idle `#1C1C1E` |
| Sidebar Standard Row (`Community...`) | `button` | **SF Pro** (`-apple-system`) | `13.5px` | `500` (`600` active) | `19.3px` | `normal` | `42.0px` / `8px 12px` / `14px` | active `#007AFF`, idle `#3C3C43` |
| **Sidebar Clause Count (`6`, `5`, `3`)** | `span` | **IBM Plex Mono** | `11px` | `400` | `15.7px` | `normal` | — | active `#007AFF/80`, idle `#AEAEB2` |
| Legal Desk Link (`Contact support`) | `a` | **SF Pro** (`-apple-system`) | `12.5px` | `600` | `17.9px` | `normal` | — | `#007AFF` |
| **Banner H2 Policy Title** (`Terms of Service`) | `h2` | **SF Pro** (`-apple-system`) | `24px` / `28px` | **`600`** | `30.0px` / `35.0px` (`1.25`) | **`-0.24px` / `-0.28px`** (`-0.01em`) | — | `#111827` |
| **Version Badge (`v2.4`)** | `span` | **IBM Plex Mono** | `12.5px` | `600` | `17.9px` | `normal` | — | `#007AFF` |
| Banner Utility (`Copy link`, `Print`) | `button` | **SF Pro** (`-apple-system`) | `12.5px` | `600` | `17.9px` | `normal` | **`46.0px`** / `8px 14px` / `12px` | `#1C1C1E` (`rgba(255,255,255,0.68)` bg) |
| Document Intro Paragraph | `p` | **Figtree** | `15.5px` / `16px` | `400` | `26.4px` / `27.2px` (`1.7`) | `normal` | `max-w-[68ch]` | `#1C1C1E` |
| Key Takeaways Eyebrow (`IN PLAIN ENGLISH — ...`) | `p` | **Figtree** | `12px` | `600` | `17.1px` | `0.6px` (`0.05em`) | — | `#007AFF` (`uppercase`) |
| Key Takeaways Bullet | `li` | **SF Pro** (`-apple-system`) | `14px` / `14.5px` | `400` | `22.1px` (`1.58`) | `normal` | — | `#1C1C1E` |
| **`JUMP TO CLAUSE` Label** | `p` | **Figtree** | **`11.5px`** | **`600`** | **`16.4px`** | **`0.69px`** (`0.06em`) | — | **`#8E8E93`** (`uppercase`) |
| **`Jump to clause` Chip Button** | `button` | **SF Pro** (`-apple-system`) | **`12.5px`** | **`500`** | **`17.9px`** | `normal` | **`46.0px`** / `6px 12px` / `12px` | `#3C3C43` (`rgba(255,255,255,0.68)` bg) |
| **`Jump to clause` Chip Number (`01`)** | `span` | **IBM Plex Mono** | **`11px`** | **`600`** | **`15.7px`** | `normal` | — | **`#007AFF`** |
| **`Jump to clause` Chip Title** | `span` | **SF Pro** (`-apple-system`) | **`12.5px`** | **`500`** | **`17.9px`** | `normal` | — | **`#3C3C43`** (hover `#007AFF`) |
| **Formal Clause Number Badge (`01`)** | `span` | **IBM Plex Mono** | **`12px`** | **`700`** | `17.1px` | `normal` | `28×28px` / `0 6px` / `8px` | `#007AFF` on `rgba(0,122,255,0.10)` |
| **Formal Clause H3 Heading** | `h3` | **SF Pro** (`-apple-system`) | `16.5px` / `18px` | **`600`** | `22.7px` / `24.8px` (`1.375`) | **`-0.165px` / `-0.18px`** (`-0.01em`) | — | `#111827` |
| Formal Clause Body Copy | `p` | **Figtree** | `14.5px` / `15px` | `400` | `24.9px` / `25.8px` (`1.72`) | `normal` | `sm:pl-10` (`40px`) | `#3C3C43` |
| Verification Stamp (`Published by...`) | `span` | **SF Pro** (`-apple-system`) | `12px` | `500` | `17.1px` | `normal` | — | `#3C3C43` |
| Prev / Next Label (`Previous/Next policy`) | `p` | **Figtree** | `11.5px` | `500` | `16.4px` | `normal` | — | `#6B7280` |
| Prev / Next Title (`Privacy Policy`) | `p` | **Figtree** | `14px` | `600` | `20.0px` | `normal` | — | `#111827` |
| Mobile Support Card Title | `p` | **Figtree** | `14.5px` | `600` | `20.7px` | `normal` | Card `24px` radius, `20px` pad | `#111827` |
| Mobile Support Card Body | `p` | **Figtree** | `12.5px` | `400` | `18.1px` (`1.45`) | `normal` | — | `#6B7280` |
| Mobile Support `Contact` Button | `a` | **SF Pro** (`-apple-system`) | `13px` | `600` | `18.6px` | `normal` | `40.6px` / `10px 16px` / `12px` | `#FFFFFF` on glossy `#007AFF` |

---

## 3. Complete Button System (All 13 Button Types)

| # | Button / Action | Exact ClassName | Visual Style |
| --- | --- | --- | --- |
| 1 | **Primary Glossy Blue CTA** (`Ask Support Team`, mobile `Contact`) | `bg-[#007AFF] text-white shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold whitespace-nowrap active:scale-[0.98] transition-[filter,transform]` (inside `.ios-glass-theme`, gets gradient `#1E8FFF → #007AFF → #006BE6`, white/24 border, blue shadow, hover `brightness(1.04)`) | Glossy iOS Blue pill |
| 2 | **Frosted Glass Utility Pill** (`Copy link`, `Print`, `Clear search`) | `ios-glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 !rounded-xl text-[12.5px] font-semibold text-[#1C1C1E] hover:text-[#007AFF] active:scale-95 transition-transform` (**NO `!h-auto` — exact rendered height `46px`**) | Frosted glass pill (`rgba(255,255,255,0.68)` light, `white/12` dark) |
| 3 | **Clause Quick-Jump Chip** (`01 Using YourApp...`) | `ios-glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 !rounded-xl text-[12.5px] font-medium text-[#3C3C43] hover:text-[#007AFF] active:scale-95 transition-all` (**NO `!h-auto` — exact rendered height `46px`**; number: `font-mono text-[11px] font-semibold text-[#007AFF] tabular-nums`) | Frosted glass pill (`SF Pro` text + `IBM Plex Mono` blue index) |
| 4 | **Mobile Policy Tab — Active** | `ios-glass-active-pill text-white relative shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap active:scale-[0.97]` + white `w-3.5 h-3.5` icon | Glossy solid iOS Blue pill |
| 5 | **Mobile Policy Tab — Inactive** | `text-[#3C3C43] dark:text-[#F5F5F7] hover:text-[#111827] hover:bg-white/55 relative shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap active:scale-[0.97]` + `IosIcon size="micro"` | Ghost pill with colored squircle |
| 6 | **Mobile Rail Left/Right Scroll Arrows** | `pointer-events-auto inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-white text-[#007AFF] shadow-[0_4px_12px_-3px_rgba(0,122,255,0.28)] active:scale-95 transition-transform` | 28×28 white circular button over fade gradient |
| 7 | **Desktop Sidebar Row — Core** | `group relative flex w-full items-center justify-between rounded-[14px] px-3 py-2.5 text-[13.5px] transition-colors` (active: `<motion.span layoutId="legal-desktop-active" className="ios-glass-row-active absolute inset-0 rounded-[14px]" />`) | Floating white card row on spring animation |
| 8 | **Desktop Sidebar Row — Standards** | Same as #7 with `py-2` and inactive label `font-medium text-[#3C3C43]` (active `text-[#007AFF] font-semibold`) | Floating white card row on spring animation |
| 9 | **Destructive Red Action Button** (`Open Delete Account Page`) | `shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] px-4 h-10 text-[13.5px] font-semibold text-white whitespace-nowrap transition-colors` | Solid iOS System Red (`#FF3B30`) |
| 10 | **Previous / Next Policy Card Button** | `w-full min-w-0 ios-glass-card !rounded-2xl p-4 hover:border-[#007AFF]/45 transition-all active:scale-[0.99] flex items-center gap-3` + `w-8 h-8 rounded-xl bg-[#007AFF]/10 text-[#007AFF] shrink-0` arrow icon box | Large floating frosted glass card |
| 11 | **Clause Hover Deep-Link Button** | `inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#8E8E93] opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#007AFF] transition-all shrink-0 pt-1` (toggles to `#248A3D` Check + `Copied` for `1800ms`) | Subtle ghost link button |
| 12 | **Search Clear (`×`) Button** | `absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8E8E93] hover:text-[#111827] dark:hover:text-white transition-colors` | Circular icon clear button |
| 13 | **Quick Search Keyword & Inline Link Buttons** | Keyword: `font-medium text-[#1C1C1E] dark:text-white hover:text-[#007AFF] underline decoration-[#C7C7CC] underline-offset-2 transition-colors` · Inline: `font-semibold text-[#007AFF] hover:underline` | Editorial inline text action |

---

## 4. Design Tokens & Surface Radius Spec

| Token | Light Mode | Dark Mode |
| --- | --- | --- |
| `--ios-blue` | `#007AFF` | `#007AFF` |
| `--ios-green` | `#34C759` | `#34C759` |
| `--ios-purple` | `#AF52DE` | `#AF52DE` |
| `--ios-indigo` | `#5856D6` | `#5856D6` |
| `--ios-orange` | `#FF9500` | `#FF9500` |
| `--ios-teal` | `#30B0C7` | `#30B0C7` |
| `--ios-red` | `#FF3B30` | `#FF3B30` |
| `--ios-gray` | `#8E8E93` | `#8E8E93` |
| `--ios-ink` | `#1C1C1E` | `#F5F5F7` |
| `--ios-heading` | `#111827` | `#FFFFFF` |
| `--ios-body` | `#3C3C43` | `#E5E5EA` |
| `--ios-muted` | `#6B7280` | `#98989D` |
| `--ios-chevron` | `#C7C7CC` | `#636366` |
| `--ios-background` | `#F2F2F7` | `#0B0B0F` |
| `--ios-card` | `#FFFFFF` | `#1C1C1E` |
| `--ios-divider` | `#E5E5EA` | `#2C2C2E` |
| Ambient Backdrop (Light) | `linear-gradient(180deg, #CFE8FF 0%, #E7F3FF 48%, #DFF4EC 100%)` | `#070B14 → #0B1120 → #090D16` |
| Main Shell Radius | `28px` | `28px` |
| Sidebar / Mobile Footer Radius | `24px` | `24px` |
| Legal Desk Card Radius | `22px` | `22px` |
| Clause & Summary Card Radius | `20px` | `20px` |
| Trust Pillar Card Radius | `18px` | `18px` |
| Nav Row / Glass Pill Radius | `14px` | `14px` |
| Utility / CTA / Jump Chip Radius | `12px` (`rounded-xl`) | `12px` |
| Motion Curve | `[0.16, 1, 0.3, 1]` (160ms swap) | Spring `stiffness: 420, damping: 34` |

---

## 5. Dependencies

```bash
npm install lucide-react motion react-router-dom
```

---

## 6. Complete Standalone Stylesheet (replace or append to `src/index.css`)

```css
@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap');
@layer reset, theme, base, components, utilities;
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

/* ══════════════════════════════════════════════════════════════════════
   Exact Design Tokens & 3-Font Cascade (Live Clone)
   - --ios-font: SF Pro stack (body, h1-h3, button, a, li, span, chips)
   - --font-family-body: Figtree (<p> tags ONLY, incl. "JUMP TO CLAUSE")
   - --font-family-code: IBM Plex Mono (.font-mono badges/counts/indexes)
   NOTE: For Figtree on Android buttons/headings too, prepend 'Figtree',
   to --ios-font, --font-sans, and --font-display below.
   ══════════════════════════════════════════════════════════════════════ */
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
  --font-family-body: 'Figtree', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-family-code: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
}

html.dark {
  --ios-ink: #F5F5F7;
  --ios-heading: #FFFFFF;
  --ios-body: #E5E5EA;
  --ios-muted: #98989D;
  --ios-chevron: #636366;
  --ios-background: #0B0B0F;
  --ios-card: #1C1C1E;
  --ios-divider: #2C2C2E;
}

@theme {
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
}

*, *::before, *::after {
  box-sizing: border-box;
}

html, body, #root {
  min-height: 100%;
  width: 100%;
  overflow-x: clip;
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

/* Exact live cascade: <p> inherits Figtree; headings/controls stay SF Pro */
:where(p) {
  font-family: var(--font-family-body);
}

.ios-app {
  font-family: var(--ios-font);
}

.ios-app h1 {
  font-family: var(--ios-font);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.ios-app h2,
.ios-app h3 {
  font-family: var(--ios-font);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.font-mono {
  font-family: var(--font-family-code) !important;
}

.ios-app svg.lucide {
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* ══════════════════════════════════════════════════════════════════════
   Ambient Sky-Blue → Aqua → Meadow Frosted Glass Backdrop
   (Matches the luminous tinted glass bands behind cards on mobile/desktop)
   ══════════════════════════════════════════════════════════════════════ */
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

html.dark .ios-glass-global-backdrop {
  background: linear-gradient(180deg, #070B14 0%, #0B1120 48%, #090D16 100%);
}

html.dark .ios-glass-global-photo {
  opacity: 0.16;
  filter: blur(26px) saturate(110%) brightness(0.42);
}

html.dark .ios-glass-global-veil {
  background:
    radial-gradient(1100px 620px at 14% 8%, rgba(0, 122, 255, 0.12), transparent 68%),
    radial-gradient(920px 560px at 86% 18%, rgba(88, 86, 214, 0.10), transparent 66%),
    linear-gradient(180deg, rgba(11, 11, 15, 0.80) 0%, rgba(11, 11, 15, 0.90) 100%);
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

/* Luminous frosted editorial header band */
.ios-glass-theme section.bg-white {
  background-color: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-color: rgba(255, 255, 255, 0.78);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.84);
}

html.dark .ios-glass-theme section.bg-white {
  background-color: rgba(28, 28, 30, 0.72);
  border-color: rgba(255, 255, 255, 0.10);
  box-shadow: none;
}

/* ══════════════════════════════════════════════════════════════════════
   Glossy iOS Squircle Icon Tiles (4 sizes + 8 gradients)
   ══════════════════════════════════════════════════════════════════════ */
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

.ios-icon-tile--feature {
  width: 40px;
  height: 40px;
  border-radius: 11px;
}
.ios-icon-tile--feature svg {
  width: 21px;
  height: 21px;
  stroke-width: 2.1;
}

.ios-icon-tile--compact {
  width: 26px;
  height: 26px;
  border-radius: 7.5px;
}
.ios-icon-tile--compact svg {
  width: 14.5px;
  height: 14.5px;
  stroke-width: 2.15;
}

.ios-icon-tile--micro {
  width: 20px;
  height: 20px;
  border-radius: 6px;
}
.ios-icon-tile--micro svg {
  width: 11.5px;
  height: 11.5px;
  stroke-width: 2.25;
}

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

/* ══════════════════════════════════════════════════════════════════════
   Frosted Glass Surfaces
   ══════════════════════════════════════════════════════════════════════ */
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

.ios-glass-popover {
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(32px) saturate(190%);
  -webkit-backdrop-filter: blur(32px) saturate(190%);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow:
    0 24px 56px -14px rgba(15, 35, 66, 0.24),
    0 8px 20px -6px rgba(0, 122, 255, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.98);
}

.ios-glass-stage-shell {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(26px) saturate(190%);
  -webkit-backdrop-filter: blur(26px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow:
    0 26px 56px -20px rgba(15, 35, 66, 0.18),
    0 8px 20px -8px rgba(0, 122, 255, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.98) !important;
}

.ios-glass-row-active {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.98);
  box-shadow:
    0 10px 22px -12px rgba(0, 122, 255, 0.26),
    0 2px 6px -2px rgba(15, 35, 66, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 1) !important;
}

/* ══════════════════════════════════════════════════════════════════════
   Exact Button System
   ══════════════════════════════════════════════════════════════════════ */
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
  box-shadow:
    0 8px 18px -6px rgba(15, 23, 42, 0.12),
    0 2px 4px rgba(15, 23, 42, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}

.ios-glass-pill:active {
  transform: scale(0.98);
}

.ios-glass-active-pill {
  background-image: linear-gradient(180deg, #1E8FFF 0%, #007AFF 58%, #006BE6 100%) !important;
  border: 1px solid rgba(255, 255, 255, 0.28);
  box-shadow:
    0 10px 20px -8px rgba(0, 122, 255, 0.48),
    0 3px 8px -2px rgba(0, 102, 204, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.38) !important;
}

.ios-glass-theme a.bg-\[\#007AFF\],
.ios-glass-theme button.bg-\[\#007AFF\] {
  background-image: linear-gradient(180deg, #1E8FFF 0%, #007AFF 58%, #006BE6 100%) !important;
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow:
    0 10px 22px -8px rgba(0, 122, 255, 0.45),
    0 3px 8px -2px rgba(0, 102, 204, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.36) !important;
}

.ios-glass-theme a.bg-\[\#007AFF\]:hover,
.ios-glass-theme button.bg-\[\#007AFF\]:hover {
  filter: brightness(1.04);
  box-shadow:
    0 14px 26px -8px rgba(0, 122, 255, 0.52),
    0 4px 10px -2px rgba(0, 102, 204, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.42) !important;
}

.ios-glass-theme input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not(.bg-transparent):focus {
  background-color: rgba(255, 255, 255, 0.94);
  border-color: #007AFF;
  box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.16);
}

/* ══════════════════════════════════════════════════════════════════════
   Policy-Tinted Frosted Keynote Banners (8 Color Variants)
   ══════════════════════════════════════════════════════════════════════ */
.ios-legal-banner--blue {
  background-image: linear-gradient(135deg, rgba(219, 237, 255, 0.72) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(235, 245, 255, 0.78) 100%) !important;
}
.ios-legal-banner--green {
  background-image: linear-gradient(135deg, rgba(218, 247, 230, 0.72) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(234, 252, 242, 0.78) 100%) !important;
}
.ios-legal-banner--teal {
  background-image: linear-gradient(135deg, rgba(214, 244, 252, 0.72) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(232, 249, 255, 0.78) 100%) !important;
}
.ios-legal-banner--red {
  background-image: linear-gradient(135deg, rgba(255, 228, 230, 0.68) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(255, 241, 242, 0.76) 100%) !important;
}
.ios-legal-banner--purple {
  background-image: linear-gradient(135deg, rgba(237, 229, 255, 0.72) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(244, 239, 255, 0.78) 100%) !important;
}
.ios-legal-banner--indigo {
  background-image: linear-gradient(135deg, rgba(226, 232, 255, 0.72) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(238, 242, 255, 0.78) 100%) !important;
}
.ios-legal-banner--orange {
  background-image: linear-gradient(135deg, rgba(255, 238, 214, 0.72) 0%, rgba(255, 255, 255, 0.88) 62%, rgba(255, 247, 234, 0.78) 100%) !important;
}
.ios-legal-banner--gray {
  background-image: linear-gradient(135deg, rgba(229, 233, 240, 0.72) 0%, rgba(255, 255, 255, 0.90) 62%, rgba(241, 245, 249, 0.78) 100%) !important;
}

/* ══════════════════════════════════════════════════════════════════════
   Dark Mode Overrides
   ══════════════════════════════════════════════════════════════════════ */
html.dark .ios-glass-card,
html.dark .ios-glass-stage-shell {
  background: rgba(28, 28, 30, 0.86) !important;
  border-color: rgba(255, 255, 255, 0.14) !important;
  box-shadow:
    0 20px 48px -14px rgba(0, 0, 0, 0.52),
    0 4px 12px -4px rgba(0, 0, 0, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
}

html.dark .ios-glass-popover {
  background: rgba(26, 26, 30, 0.94) !important;
  border-color: rgba(255, 255, 255, 0.14) !important;
}

html.dark .ios-glass-pill {
  background-color: rgba(255, 255, 255, 0.12) !important;
  border-color: rgba(255, 255, 255, 0.18) !important;
  color: #F5F5F7 !important;
  box-shadow:
    0 4px 12px -4px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.12) !important;
}

html.dark .ios-glass-pill:hover {
  background-color: rgba(255, 255, 255, 0.20) !important;
  border-color: rgba(255, 255, 255, 0.26) !important;
}

html.dark .ios-glass-row-active {
  background: rgba(255, 255, 255, 0.12) !important;
  border-color: rgba(255, 255, 255, 0.18) !important;
  box-shadow: none !important;
}

html.dark .ios-legal-banner--blue {
  background-image: linear-gradient(135deg, rgba(0, 122, 255, 0.22) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(0, 122, 255, 0.14) 100%) !important;
}
html.dark .ios-legal-banner--green {
  background-image: linear-gradient(135deg, rgba(52, 199, 89, 0.20) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(52, 199, 89, 0.12) 100%) !important;
}
html.dark .ios-legal-banner--teal {
  background-image: linear-gradient(135deg, rgba(48, 176, 199, 0.22) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(48, 176, 199, 0.12) 100%) !important;
}
html.dark .ios-legal-banner--red {
  background-image: linear-gradient(135deg, rgba(255, 59, 48, 0.22) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(255, 59, 48, 0.12) 100%) !important;
}
html.dark .ios-legal-banner--purple {
  background-image: linear-gradient(135deg, rgba(175, 82, 222, 0.22) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(175, 82, 222, 0.12) 100%) !important;
}
html.dark .ios-legal-banner--indigo {
  background-image: linear-gradient(135deg, rgba(88, 86, 214, 0.22) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(88, 86, 214, 0.12) 100%) !important;
}
html.dark .ios-legal-banner--orange {
  background-image: linear-gradient(135deg, rgba(255, 149, 0, 0.20) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(255, 149, 0, 0.10) 100%) !important;
}
html.dark .ios-legal-banner--gray {
  background-image: linear-gradient(135deg, rgba(142, 142, 147, 0.20) 0%, rgba(28, 28, 30, 0.92) 68%, rgba(142, 142, 147, 0.12) 100%) !important;
}

/* ══════════════════════════════════════════════════════════════════════
   Print Styles (clean document print via Print button)
   ══════════════════════════════════════════════════════════════════════ */
@media print {
  .ios-glass-global-backdrop,
  aside,
  nav,
  button,
  .lg\:hidden {
    display: none !important;
  }
  .ios-glass-card,
  .ios-glass-stage-shell {
    box-shadow: none !important;
    border: 1px solid #E5E5EA !important;
    background: #FFFFFF !important;
  }
}
```

---

## 7. Icon Component (`src/components/IosIcon.tsx`)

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

## 8. Complete Page Component (`src/pages/LegalPage.tsx`)

```tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cookie,
  Copy,
  Copyright,
  CreditCard,
  FileText,
  Image,
  Link2,
  Lock,
  Mail,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../components/IosIcon';

/* ── Customize these 4 values for your project ── */
const BRAND = {
  name: 'YourApp',
  lastUpdated: 'Sep 24, 2026',
  supportPath: '/contact',
  deleteAccountPath: '/delete-account',
};

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 34 };

type PolicyGroup = 'core' | 'standards';

interface PolicySection {
  id: string;
  number: string;
  title: string;
  body: string;
}

interface Policy {
  id: string;
  group: PolicyGroup;
  label: string;
  shortLabel: string;
  version: string;
  updatedAt: string;
  readTime: string;
  icon: React.ElementType;
  color: IosIconColor;
  intro: string;
  summaryPoints: string[];
  sections: PolicySection[];
}

const POLICIES: Policy[] = [
  {
    id: 'terms',
    group: 'core',
    label: 'Terms of Service',
    shortLabel: 'Terms',
    version: 'v2.4',
    updatedAt: BRAND.lastUpdated,
    readTime: '3 min read',
    icon: FileText,
    color: 'blue',
    intro: `These Terms of Service ("Terms") govern your access to and use of ${BRAND.name}, including our web platform, tools, and related services. By creating an account or using the service, you agree to these Terms.`,
    summaryPoints: [
      'You keep full ownership of all content, photos, and assets you publish.',
      `Use ${BRAND.name} legitimately—no impersonation, spam, or unlawful goods.`,
      'We provide advance notice for material updates and clear appeal paths.',
    ],
    sections: [
      {
        id: 'eligibility',
        number: '01',
        title: `Using ${BRAND.name} & Account Eligibility`,
        body: `You must be at least 13 years old (or the minimum legal age in your region) to create a ${BRAND.name} account. Provide accurate contact details, keep your login credentials secure, and notify us promptly if you suspect unauthorized access.`,
      },
      {
        id: 'your-content',
        number: '02',
        title: 'Your Content & Ownership',
        body: `You retain 100% ownership of the content, uploads, media, and brand assets you publish on ${BRAND.name}. You grant us a limited, worldwide license strictly to host, display, optimize, and deliver your content to your visitors.`,
      },
      {
        id: 'fulfillment',
        number: '03',
        title: 'Customer Transactions & Responsibility',
        body: `${BRAND.name} facilitates direct communication and workflows with your users. You are responsible for fulfilling your promises, honoring listed terms or prices, and providing customer support for your offerings.`,
      },
      {
        id: 'acceptable-use',
        number: '04',
        title: 'Acceptable Use & Platform Integrity',
        body: `You agree not to use ${BRAND.name} for illegal, fraudulent, harmful, or abusive activities—including spam, phishing, malware distribution, deceptive pricing, hate speech, or intellectual property infringement.`,
      },
      {
        id: 'suspension',
        number: '05',
        title: 'Account Suspension & Appeals',
        body: 'We may pause, unpublish, or suspend accounts that violate these Terms or put users at risk. Whenever legally permitted, we notify the account owner by email with a clear appeal path through Support.',
      },
      {
        id: 'changes',
        number: '06',
        title: 'Updates to These Terms',
        body: `As ${BRAND.name} grows, we may revise these Terms. Material updates will be reflected in the revision date above and communicated via email or in-app notice. Continued use constitutes acceptance of the revised Terms.`,
      },
    ],
  },
  {
    id: 'privacy',
    group: 'core',
    label: 'Privacy Policy',
    shortLabel: 'Privacy',
    version: 'v2.4',
    updatedAt: BRAND.lastUpdated,
    readTime: '3 min read',
    icon: ShieldCheck,
    color: 'green',
    intro: `Your trust is foundational to ${BRAND.name}. This Privacy Policy explains clearly what information we collect, how we protect it, and the direct controls you have over your data.`,
    summaryPoints: [
      'We never sell your personal information or user lists to advertisers or brokers.',
      'Analytics measure essential usage without invasive cross-site ad trackers.',
      'Export a copy of your data or permanently delete your account at any time.',
    ],
    sections: [
      {
        id: 'information-collected',
        number: '01',
        title: 'Information We Collect',
        body: 'We collect information you actively provide—such as your name, email address, account details, and uploaded media—alongside privacy-friendly aggregate metrics such as page views and feature interactions.',
      },
      {
        id: 'how-we-use',
        number: '02',
        title: 'How We Use Your Information',
        body: 'We use your data strictly to operate and deliver the service, display account analytics, process billing, prevent abuse, and send essential account or security notifications.',
      },
      {
        id: 'data-sharing',
        number: '03',
        title: 'Zero Data Selling & Trusted Sub-Processors',
        body: `${BRAND.name} does not sell, rent, or trade your personal information. Data is shared only with vetted infrastructure partners strictly required to operate the service under binding confidentiality agreements.`,
      },
      {
        id: 'security-storage',
        number: '04',
        title: 'Security & Isolated Workspaces',
        body: 'All traffic is encrypted in transit via HTTPS/TLS. Accounts and workspaces are logically isolated with strict access controls so your records and media remain private.',
      },
      {
        id: 'your-rights',
        number: '05',
        title: 'Your Privacy Controls & Rights',
        body: 'You may update your details at any time from your settings, request a portable copy of your account data, or permanently delete your account and associated records by contacting support or visiting Account Deletion.',
      },
    ],
  },
  {
    id: 'payments',
    group: 'core',
    label: 'Payments & Refunds',
    shortLabel: 'Billing',
    version: 'v2.1',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: CreditCard,
    color: 'green',
    intro: `${BRAND.name} keeps billing simple and transparent. This policy explains subscriptions, renewals, cancellations, and refunds.`,
    summaryPoints: [
      'Clear pricing with no hidden lock-in fees or surprise charges.',
      'Cancel any paid plan anytime directly from Account Settings.',
      'Request a refund review within 14 days of any renewal or first-time paid charge.',
    ],
    sections: [
      {
        id: 'billing-cycles',
        number: '01',
        title: 'Subscriptions & Automatic Renewal',
        body: 'Paid plans renew automatically at the end of each billing cycle until cancelled. Paid features remain active through the end of the current paid period.',
      },
      {
        id: 'refund-window',
        number: '02',
        title: '14-Day Fair Refund Policy',
        body: 'If a paid upgrade does not meet expectations or you were billed unexpectedly, contact support within 14 days of the charge for a prompt refund review.',
      },
      {
        id: 'failed-payments',
        number: '03',
        title: 'Failed Payments & Grace Window',
        body: 'If a renewal charge fails, we notify you by email with a grace window to update your payment method before smoothly transitioning your account without erasing saved data.',
      },
    ],
  },
  {
    id: 'community',
    group: 'standards',
    label: 'Community Guidelines',
    shortLabel: 'Community',
    version: 'v2.0',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: Users,
    color: 'teal',
    intro: `Our community guidelines keep ${BRAND.name} trustworthy and welcoming for everyone using the platform.`,
    summaryPoints: [
      'Represent yourself, your brand, and your offerings honestly.',
      'Treat other users and staff with respect—zero harassment tolerated.',
      'Share only legal content, products, and services.',
    ],
    sections: [
      {
        id: 'be-honest',
        number: '01',
        title: 'Authentic Representation',
        body: 'Represent your identity and details accurately. Do not impersonate other individuals, organizations, or trademarks you are not authorized to use.',
      },
      {
        id: 'be-respectful',
        number: '02',
        title: 'Respectful Interactions',
        body: 'Harassment, hate speech, threats, doxxing, or abusive behavior is strictly prohibited across all platform workflows.',
      },
      {
        id: 'keep-it-legal',
        number: '03',
        title: 'Lawful Goods & Services',
        body: 'Promoting illegal products, regulated contraband, or deceptive schemes is prohibited and may result in immediate removal.',
      },
    ],
  },
  {
    id: 'acceptable-use',
    group: 'standards',
    label: 'Acceptable Use Policy',
    shortLabel: 'Acceptable Use',
    version: 'v2.0',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: Ban,
    color: 'red',
    intro: `This policy outlines technical and behavioral activities strictly prohibited on ${BRAND.name} to protect uptime and safety.`,
    summaryPoints: [
      'Zero tolerance for phishing, fake payment links, malware, or credential harvesting.',
      'No automated scraping, denial-of-service attempts, or unauthorized API probing.',
      'Severe violations lead to immediate suspension and required reporting.',
    ],
    sections: [
      {
        id: 'prohibited-activities',
        number: '01',
        title: 'Prohibited Security & Fraud Activities',
        body: 'Do not host phishing pages, distribute malware, send unsolicited bulk spam, or attempt unauthorized access to other users’ accounts or systems.',
      },
      {
        id: 'fair-resource-use',
        number: '02',
        title: 'Fair Infrastructure Use',
        body: 'Do not place abusive load on infrastructure—including bulk scraping, hotlinking unrelated assets, or bypassing rate limits.',
      },
      {
        id: 'enforcement',
        number: '03',
        title: 'Enforcement & Protection',
        body: 'Violations may result in immediate content removal, account suspension, or reporting to relevant authorities.',
      },
    ],
  },
  {
    id: 'content',
    group: 'standards',
    label: 'Content Policy',
    shortLabel: 'Content',
    version: 'v1.9',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: Image,
    color: 'purple',
    intro: `Clear guidelines for images, media, and text published on ${BRAND.name}.`,
    summaryPoints: [
      'Upload only media and text you own or have licensed permission to publish.',
      'Explicit adult material, graphic violence, and exploitative content are banned.',
      'Keep published descriptions and details accurate and non-misleading.',
    ],
    sections: [
      {
        id: 'media-ownership',
        number: '01',
        title: 'Media Ownership & Licensing',
        body: `You must hold valid rights to every photograph, logo, and text description published on ${BRAND.name}.`,
      },
      {
        id: 'restricted-content',
        number: '02',
        title: 'Restricted & Prohibited Media',
        body: 'Sexually explicit material, graphic violence, self-harm promotion, and exploitative content are strictly prohibited.',
      },
      {
        id: 'listing-accuracy',
        number: '03',
        title: 'Accuracy of Published Info',
        body: 'Descriptions, pricing, and public notices must be kept reasonably accurate and non-misleading.',
      },
    ],
  },
  {
    id: 'dmca',
    group: 'standards',
    label: 'DMCA & Copyright',
    shortLabel: 'DMCA',
    version: 'v1.8',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: Copyright,
    color: 'indigo',
    intro: `${BRAND.name} respects intellectual property rights. Here is how to submit a copyright takedown notice or counter-notice.`,
    summaryPoints: [
      'Report unauthorized use with the exact page URL and proof of ownership.',
      'Valid notices are reviewed promptly and infringing content is removed.',
      'Owners may file a good-faith counter-notice if content was removed in error.',
    ],
    sections: [
      {
        id: 'filing-report',
        number: '01',
        title: 'Filing a Copyright Notice',
        body: 'Contact support with the exact URL, a description of the copyrighted work, proof of ownership, and your contact details.',
      },
      {
        id: 'our-response',
        number: '02',
        title: 'Review & Removal Process',
        body: 'We review complete notices promptly, disable confirmed infringing material, and notify the affected owner.',
      },
      {
        id: 'counter-notice',
        number: '03',
        title: 'Submitting a Counter-Notice',
        body: 'If material was removed due to mistake or misidentification, submit a formal counter-notice explaining your rights.',
      },
    ],
  },
  {
    id: 'cookies',
    group: 'standards',
    label: 'Cookies Policy',
    shortLabel: 'Cookies',
    version: 'v2.0',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: Cookie,
    color: 'orange',
    intro: `How ${BRAND.name} uses essential cookies and local storage to keep your experience fast and ad-tracker free.`,
    summaryPoints: [
      'Essential cookies keep you securely signed in and preserve preferences.',
      'Zero third-party advertising pixels or cross-site tracking cookies.',
      'Manage or clear cookies anytime from your browser settings.',
    ],
    sections: [
      {
        id: 'essential-cookies',
        number: '01',
        title: 'Essential Session & Preference Storage',
        body: 'Strictly necessary cookies and local storage keep you authenticated, protect forms against CSRF, and remember theme or UI preferences.',
      },
      {
        id: 'privacy-analytics',
        number: '02',
        title: 'Privacy-First Analytics',
        body: 'We measure essential usage using aggregate, privacy-respecting metrics without dropping third-party ad network trackers.',
      },
      {
        id: 'managing-cookies',
        number: '03',
        title: 'Managing Browser Cookies',
        body: 'You can clear or restrict cookies anytime in browser settings. Disabling essential cookies will prevent signing into your account.',
      },
    ],
  },
  {
    id: 'data-deletion',
    group: 'standards',
    label: 'Data Deletion',
    shortLabel: 'Deletion',
    version: 'v2.0',
    updatedAt: BRAND.lastUpdated,
    readTime: '2 min read',
    icon: Trash2,
    color: 'gray',
    intro: `Clear steps for permanently deleting your ${BRAND.name} account, uploaded media, and personal records.`,
    summaryPoints: [
      'Deleting your account immediately takes your public content offline.',
      'All account records and uploaded data are permanently erased within 7 days.',
      'You can cancel your request anytime during the 7-day grace window.',
    ],
    sections: [
      {
        id: 'deleting-account',
        number: '01',
        title: 'Requesting Permanent Account Deletion',
        body: 'Submit a deletion request from the Delete Account page or Account Settings. Your profile and stored records are scheduled for removal within 7 days.',
      },
      {
        id: 'immediate-unpublish',
        number: '02',
        title: 'Immediate Unpublishing & 7-Day Grace Period',
        body: 'Once submitted, public links go offline immediately. If you change your mind within 7 days, cancel the request to restore your account.',
      },
      {
        id: 'legal-retention',
        number: '03',
        title: 'Permanent Deletion & Legal Retention',
        body: 'After 7 days, all account data is permanently deleted and cannot be recovered. Minimal invoices or security audit logs may be retained as required by law.',
      },
    ],
  },
];

const CORE_POLICIES = POLICIES.filter((p) => p.group === 'core');
const STANDARD_POLICIES = POLICIES.filter((p) => p.group === 'standards');
const QUICK_SEARCH_TERMS = ['refund', 'delete', 'cookies', 'copyright', 'privacy'];

const TRUST_PILLARS: {
  icon: React.ElementType;
  color: IosIconColor;
  title: string;
  detail: string;
}[] = [
  {
    icon: Lock,
    color: 'blue',
    title: '100% content ownership',
    detail: 'Every photo, file, and asset you publish remains exclusively yours.',
  },
  {
    icon: ShieldCheck,
    color: 'green',
    title: 'Zero personal data sold',
    detail: 'No ad trackers, no data brokers, and isolated per-account workspaces.',
  },
  {
    icon: RefreshCw,
    color: 'teal',
    title: '14-day fair refund window',
    detail: 'Transparent subscriptions with one-click cancellation anytime.',
  },
];

const BANNER_CLASS_BY_COLOR: Partial<Record<IosIconColor, string>> = {
  blue: 'ios-legal-banner--blue',
  green: 'ios-legal-banner--green',
  teal: 'ios-legal-banner--teal',
  red: 'ios-legal-banner--red',
  purple: 'ios-legal-banner--purple',
  indigo: 'ios-legal-banner--indigo',
  orange: 'ios-legal-banner--orange',
  gray: 'ios-legal-banner--gray',
};

export const LegalPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const shouldReduceMotion = useReducedMotion();

  const resolvePolicyParam = useCallback(() => {
    const param = searchParams.get('policy') || searchParams.get('tab');
    if (param && POLICIES.some((p) => p.id === param)) return param;
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashId = window.location.hash.replace('#', '');
      if (POLICIES.some((p) => p.id === hashId)) return hashId;
    }
    return POLICIES[0].id;
  }, [searchParams]);

  const [activeId, setActiveId] = useState<string>(() => resolvePolicyParam());
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const mobileRailRef = useRef<HTMLDivElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const railThumbRef = useRef<HTMLDivElement>(null);
  const railRafRef = useRef<number | null>(null);
  const mobileTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [railEdges, setRailEdges] = useState({ canLeft: false, canRight: true });

  const syncMobileRailScroll = useCallback(() => {
    if (railRafRef.current !== null) return;
    railRafRef.current = window.requestAnimationFrame(() => {
      railRafRef.current = null;
      const el = mobileRailRef.current;
      if (!el) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const left = el.scrollLeft;
      const nextCanLeft = left > 6;
      const nextCanRight = maxScroll - left > 6;

      setRailEdges((prev) =>
        prev.canLeft === nextCanLeft && prev.canRight === nextCanRight
          ? prev
          : { canLeft: nextCanLeft, canRight: nextCanRight },
      );

      const thumb = railThumbRef.current;
      const track = railTrackRef.current;
      if (thumb && track) {
        const ratio =
          el.scrollWidth > 0 ? Math.max(0.22, Math.min(1, el.clientWidth / el.scrollWidth)) : 1;
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, left / maxScroll)) : 0;
        const trackWidth = track.clientWidth;
        const thumbWidth = Math.max(24, trackWidth * ratio);
        const travel = Math.max(0, trackWidth - thumbWidth);
        thumb.style.width = `${thumbWidth}px`;
        thumb.style.transform = `translate3d(${progress * travel}px, 0, 0)`;
      }
    });
  }, []);

  useEffect(() => {
    syncMobileRailScroll();
    window.addEventListener('resize', syncMobileRailScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', syncMobileRailScroll);
      if (railRafRef.current !== null) window.cancelAnimationFrame(railRafRef.current);
    };
  }, [syncMobileRailScroll]);

  useEffect(() => {
    const rail = mobileRailRef.current;
    const btn = mobileTabRefs.current[activeId];
    if (rail && btn) {
      const targetLeft = Math.max(
        0,
        Math.min(
          rail.scrollWidth - rail.clientWidth,
          btn.offsetLeft - (rail.clientWidth - btn.offsetWidth) / 2,
        ),
      );
      rail.scrollTo({
        left: targetLeft,
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
      });
    }
  }, [activeId, shouldReduceMotion]);

  const scrollMobileRailBy = (delta: number) => {
    mobileRailRef.current?.scrollBy({
      left: delta,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    const param = searchParams.get('policy') || searchParams.get('tab');
    if (param && POLICIES.some((p) => p.id === param)) {
      setActiveId(param);
      setSearchQuery('');
    }
  }, [searchParams]);

  const activeIndex = Math.max(
    0,
    POLICIES.findIndex((p) => p.id === activeId),
  );
  const active = POLICIES[activeIndex] ?? POLICIES[0];
  const prevPolicy = activeIndex > 0 ? POLICIES[activeIndex - 1] : null;
  const nextPolicy = activeIndex < POLICIES.length - 1 ? POLICIES[activeIndex + 1] : null;

  const handleSelectPolicy = useCallback(
    (id: string) => {
      setActiveId(id);
      setSearchQuery('');
      setSearchParams({ policy: id }, { replace: true });
    },
    [setSearchParams],
  );

  const handleCopyUrl = (sectionId?: string) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('policy', active.id);
    url.hash = sectionId ?? '';
    const key = sectionId ?? 'doc';
    navigator.clipboard?.writeText(url.toString()).catch(() => undefined);
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const scrollToClause = (clauseId: string) => {
    document.getElementById(`clause-${clauseId}`)?.scrollIntoView({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return POLICIES.flatMap((policy) => {
      const matches: { policy: Policy; section?: PolicySection; snippet: string }[] = [];
      if (
        policy.label.toLowerCase().includes(q) ||
        policy.intro.toLowerCase().includes(q)
      ) {
        matches.push({ policy, snippet: policy.intro });
      }
      policy.sections.forEach((sec) => {
        if (
          sec.title.toLowerCase().includes(q) ||
          sec.body.toLowerCase().includes(q)
        ) {
          matches.push({ policy, section: sec, snippet: sec.body });
        }
      });
      return matches;
    });
  }, [searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const activeBannerClass = BANNER_CLASS_BY_COLOR[active.color] ?? 'ios-legal-banner--blue';

  return (
    <div className="ios-app ios-glass-theme relative min-h-screen w-full max-w-full overflow-x-clip text-[#1C1C1E] dark:text-[#F5F5F7]">
      {/* Fixed Sky-Blue → Aqua → Meadow Ambient Glass Wallpaper */}
      <div className="ios-glass-global-backdrop" aria-hidden="true">
        <div className="ios-glass-global-veil" />
        <div className="ios-glass-global-orb ios-glass-global-orb--sky" />
        <div className="ios-glass-global-orb ios-glass-global-orb--aqua" />
        <div className="ios-glass-global-orb ios-glass-global-orb--meadow" />
      </div>

      {/* Foreground Content Layer */}
      <div className="relative z-10 min-h-screen pb-20 md:pb-12">
        {/* ── Top Editorial Legal & Trust Header ── */}
        <section className="bg-white border-b border-[#E5E5EA] dark:border-white/10">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-10 lg:pt-9 lg:pb-12">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[13px] text-[#6B7280]"
            >
              <Link to="/" className="text-[#007AFF] hover:underline font-medium">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#C7C7CC]" />
              <span className="text-[#1C1C1E] dark:text-white font-medium">
                Legal &amp; Trust Center
              </span>
            </nav>

            <div className="mt-5 grid lg:grid-cols-12 gap-6 lg:gap-10 items-end">
              <div className="lg:col-span-7 min-w-0">
                <p className="text-[12.5px] font-medium text-[#6B7280] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[#007AFF] font-semibold">Legal &amp; Trust Center</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{POLICIES.length} published policies</span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {BRAND.lastUpdated}</span>
                </p>
                <h1 className="mt-2.5 text-[30px] sm:text-[42px] font-bold tracking-[-0.034em] leading-[1.06] text-[#111827] dark:text-white text-balance">
                  Terms, Privacy &amp; Platform Policies
                </h1>
                <p className="mt-3 max-w-xl text-[15px] sm:text-[15.5px] leading-[1.58] text-[#3C3C43] dark:text-[#AEAEB2] text-pretty">
                  Written to be understood, not hidden in fine print. Review our agreements, plain-English summaries, and data protection standards in one place.
                </p>
              </div>

              {/* Instant Search + One-Tap Quick Keyword Suggestions */}
              <div className="lg:col-span-5 min-w-0">
                <label htmlFor="legal-search" className="sr-only">
                  Search across all legal policies
                </label>
                <div className="ios-glass-card !rounded-2xl p-1.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#007AFF]" />
                    <input
                      id="legal-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search terms, privacy, refund, cookies..."
                      className="w-full h-11 rounded-xl border border-transparent bg-white/80 dark:bg-white/10 pl-10 pr-9 text-[14px] text-[#111827] dark:text-white placeholder:text-[#8E8E93] focus:outline-none"
                    />
                    {isSearching && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear policy search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8E8E93] hover:text-[#111827] dark:hover:text-white transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#6B7280]">
                  {isSearching ? (
                    <span className="font-medium text-[#007AFF] tabular-nums">
                      {searchResults.length} matching clause{searchResults.length === 1 ? '' : 's'} found
                    </span>
                  ) : (
                    <>
                      <span>Quick search:</span>
                      {QUICK_SEARCH_TERMS.map((term, idx) => (
                        <React.Fragment key={term}>
                          <button
                            type="button"
                            onClick={() => setSearchQuery(term)}
                            className="font-medium text-[#1C1C1E] dark:text-white hover:text-[#007AFF] underline decoration-[#C7C7CC] underline-offset-2 transition-colors"
                          >
                            {term}
                          </button>
                          {idx < QUICK_SEARCH_TERMS.length - 1 && (
                            <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                          )}
                        </React.Fragment>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 3-Column Trust Pillars */}
            <div className="mt-8 grid sm:grid-cols-3 gap-3.5 lg:gap-4">
              {TRUST_PILLARS.map(({ icon, color, title, detail }) => (
                <div
                  key={title}
                  className="ios-glass-card !rounded-[18px] px-4 py-3.5 flex items-start gap-3 min-w-0"
                >
                  <div className="shrink-0 mt-0.5">
                    <IosIcon icon={icon} color={color} size="compact" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold tracking-[-0.012em] text-[#111827] dark:text-white">
                      {title}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#6B7280] dark:text-[#AEAEB2] leading-[1.45]">
                      {detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Main Reading Workspace ── */}
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-7 lg:py-12">
          {/* Sticky Mobile Policy Switcher Dock (use top-[66px] if your app has a fixed 66px navbar) */}
          <div className="lg:hidden sticky top-4 z-30 -mx-4 px-4 py-2.5 mb-5">
            <div className="mb-1.5 px-1 flex items-center justify-between gap-2 text-[11.5px]">
              <span className="font-semibold text-[#3C3C43] dark:text-[#AEAEB2] tabular-nums">
                Policies{' '}
                <span className="font-mono text-[#007AFF]">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(POLICIES.length).padStart(2, '0')}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#007AFF]">
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Swipe left &amp; right</span>
              </span>
            </div>

            <div className="ios-glass-popover relative rounded-2xl p-1.5 overflow-hidden">
              {railEdges.canLeft && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 z-20 flex items-center pl-1.5 pr-7"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(246, 250, 255, 0.98) 0%, rgba(246, 250, 255, 0.84) 55%, transparent 100%)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => scrollMobileRailBy(-180)}
                    aria-label="Scroll policies left"
                    className="pointer-events-auto inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-white text-[#007AFF] shadow-[0_4px_12px_-3px_rgba(0,122,255,0.28)] active:scale-95 transition-transform"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div
                ref={mobileRailRef}
                onScroll={syncMobileRailScroll}
                role="tablist"
                aria-label="Select policy document"
                className="flex items-center gap-1 overflow-x-auto px-0.5 touch-pan-x [-webkit-overflow-scrolling:touch] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {POLICIES.map((p) => {
                  const isSelected = p.id === active.id && !isSearching;
                  return (
                    <button
                      key={p.id}
                      ref={(el) => {
                        mobileTabRefs.current[p.id] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => handleSelectPolicy(p.id)}
                      className={`relative shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-200 ease-out active:scale-[0.97] ${
                        isSelected
                          ? 'ios-glass-active-pill text-white'
                          : 'text-[#3C3C43] dark:text-[#F5F5F7] hover:text-[#111827] hover:bg-white/55'
                      }`}
                    >
                      {isSelected ? (
                        <p.icon className="w-3.5 h-3.5 text-white shrink-0" strokeWidth={2.2} />
                      ) : (
                        <IosIcon icon={p.icon} color={p.color} size="micro" />
                      )}
                      <span>{p.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {railEdges.canRight && (
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 z-20 flex items-center pl-7 pr-1.5"
                  style={{
                    background:
                      'linear-gradient(270deg, rgba(246, 250, 255, 0.98) 0%, rgba(246, 250, 255, 0.84) 55%, transparent 100%)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => scrollMobileRailBy(180)}
                    aria-label="Scroll policies right"
                    className="pointer-events-auto inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-white text-[#007AFF] shadow-[0_4px_12px_-3px_rgba(0,122,255,0.28)] active:scale-95 transition-transform"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="mt-2 px-3" aria-hidden="true">
              <div
                ref={railTrackRef}
                className="relative h-1 w-full rounded-full bg-[#1C1C1E]/10 dark:bg-white/15 overflow-hidden"
              >
                <div
                  ref={railThumbRef}
                  className="absolute top-0 bottom-0 left-0 rounded-full bg-[#007AFF] will-change-transform"
                  style={{ width: '35%', transform: 'translate3d(0px, 0, 0)' }}
                />
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-7 items-start">
            {/* Desktop Sticky Directory */}
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 space-y-4">
              <div
                className="ios-glass-card !rounded-[24px] p-2.5"
                role="tablist"
                aria-label="Legal policy directory"
              >
                <p className="px-3 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                  Core Agreements
                </p>
                <div className="space-y-0.5">
                  {CORE_POLICIES.map((p) => {
                    const isSelected = p.id === active.id && !isSearching;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleSelectPolicy(p.id)}
                        className="group relative flex w-full items-center justify-between rounded-[14px] px-3 py-2.5 text-[13.5px] transition-colors"
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="legal-desktop-active"
                            transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
                            className="ios-glass-row-active absolute inset-0 rounded-[14px]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                          <IosIcon icon={p.icon} color={p.color} size="compact" />
                          <span
                            className={`truncate font-semibold ${
                              isSelected
                                ? 'text-[#007AFF]'
                                : 'text-[#1C1C1E] dark:text-[#F5F5F7] group-hover:text-[#111827] dark:group-hover:text-white'
                            }`}
                          >
                            {p.label}
                          </span>
                        </span>
                        <span className="relative z-10 inline-flex items-center gap-1 shrink-0">
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isSelected ? 'text-[#007AFF]/80' : 'text-[#AEAEB2]'
                            }`}
                          >
                            {p.sections.length}
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${
                              isSelected
                                ? 'text-[#007AFF] translate-x-0.5'
                                : 'text-[#C7C7CC] group-hover:text-[#8E8E93]'
                            }`}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="my-2.5 border-t border-[#1C1C1E]/8 dark:border-white/10" />

                <p className="px-3 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                  Platform Standards
                </p>
                <div className="space-y-0.5">
                  {STANDARD_POLICIES.map((p) => {
                    const isSelected = p.id === active.id && !isSearching;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleSelectPolicy(p.id)}
                        className="group relative flex w-full items-center justify-between rounded-[14px] px-3 py-2 text-[13.5px] transition-colors"
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="legal-desktop-active"
                            transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
                            className="ios-glass-row-active absolute inset-0 rounded-[14px]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                          <IosIcon icon={p.icon} color={p.color} size="compact" />
                          <span
                            className={`truncate font-medium ${
                              isSelected
                                ? 'text-[#007AFF] font-semibold'
                                : 'text-[#3C3C43] dark:text-[#F5F5F7] group-hover:text-[#111827] dark:group-hover:text-white'
                            }`}
                          >
                            {p.label}
                          </span>
                        </span>
                        <span className="relative z-10 inline-flex items-center gap-1 shrink-0">
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isSelected ? 'text-[#007AFF]/80' : 'text-[#AEAEB2]'
                            }`}
                          >
                            {p.sections.length}
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${
                              isSelected
                                ? 'text-[#007AFF] translate-x-0.5'
                                : 'text-[#C7C7CC] group-hover:text-[#8E8E93]'
                            }`}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ios-glass-card !rounded-[22px] p-4">
                <div className="flex items-start gap-3">
                  <IosIcon icon={Mail} color="blue" size="compact" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-[#111827] dark:text-white">
                      Legal &amp; Privacy Desk
                    </p>
                    <p className="mt-1 text-[12.5px] text-[#6B7280] dark:text-[#AEAEB2] leading-[1.5]">
                      Request a data export, report copyright issues, or ask our team about terms.
                    </p>
                    <Link
                      to={BRAND.supportPath}
                      className="mt-2.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007AFF] hover:underline"
                    >
                      Contact support
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Reading Canvas */}
            <div className="lg:col-span-8 xl:col-span-9 min-w-0">
              <div className="ios-glass-stage-shell rounded-[28px] overflow-hidden">
                {isSearching ? (
                  <motion.div
                    key="search-results"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                    className="p-5 sm:p-8"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#1C1C1E]/8 dark:border-white/10">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[#007AFF]">Search Results</p>
                        <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#111827] dark:text-white">
                          Matches for “{searchQuery.trim()}”
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="ios-glass-pill px-3.5 py-2 !rounded-xl text-[13px] font-semibold text-[#1C1C1E] hover:text-[#007AFF]"
                      >
                        Clear search
                      </button>
                    </div>

                    {searchResults.length === 0 ? (
                      <div className="py-12 text-center">
                        <p className="text-[16px] font-semibold text-[#111827] dark:text-white">
                          No clauses matched “{searchQuery.trim()}”
                        </p>
                        <p className="mt-1.5 text-[14px] text-[#6B7280] dark:text-[#AEAEB2] max-w-md mx-auto">
                          Try broader keywords like “refund”, “delete”, “cookies”, or “copyright”, or contact support.
                        </p>
                        <Link
                          to={BRAND.supportPath}
                          className="mt-5 bg-[#007AFF] text-white inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-semibold"
                        >
                          Ask Support Team
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    ) : (
                      <div className="mt-5 divide-y divide-[#1C1C1E]/8 dark:divide-white/10">
                        {searchResults.map((match, idx) => (
                          <div
                            key={`${match.policy.id}-${match.section?.id ?? 'intro'}-${idx}`}
                            className="py-4 first:pt-1 last:pb-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[12px] font-semibold text-[#007AFF]">
                                {match.policy.label}
                                {match.section ? ` · Clause ${match.section.number}` : ' · Overview'}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectPolicy(match.policy.id);
                                  if (match.section) {
                                    window.setTimeout(() => scrollToClause(match.section!.id), 280);
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007AFF] hover:underline"
                              >
                                Open document
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {match.section && (
                              <h3 className="mt-1 text-[15.5px] font-bold text-[#111827] dark:text-white">
                                {match.section.title}
                              </h3>
                            )}
                            <p className="mt-1 text-[14px] leading-[1.6] text-[#3C3C43] dark:text-[#AEAEB2]">
                              {match.snippet}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.article
                    key={active.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                    className="will-change-[opacity,transform]"
                  >
                    {/* Policy-Tinted Frosted Keynote Banner */}
                    <div className={`${activeBannerClass} px-5 py-6 sm:px-8 sm:py-7 border-b border-white/85 dark:border-white/10`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <IosIcon icon={active.icon} color={active.color} size="feature" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#007AFF]">
                              {active.group === 'core' ? 'Core Agreement' : 'Platform Standard'}
                            </p>
                            <h2 className="mt-0.5 text-[24px] sm:text-[28px] font-bold tracking-[-0.028em] text-[#111827] dark:text-white leading-tight">
                              {active.label}
                            </h2>
                            <p className="mt-1.5 text-[12.5px] font-medium text-[#6B7280] dark:text-[#AEAEB2] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                              <span className="font-mono text-[#007AFF] font-semibold">
                                {active.version}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Updated {active.updatedAt}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-[#8E8E93]" />
                                {active.readTime}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl()}
                            className="ios-glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 !rounded-xl text-[12.5px] font-semibold text-[#1C1C1E] hover:text-[#007AFF] active:scale-95 transition-transform"
                          >
                            {copiedId === 'doc' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#248A3D]" />
                                <span className="text-[#248A3D]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy link</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="ios-glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 !rounded-xl text-[12.5px] font-semibold text-[#1C1C1E] hover:text-[#007AFF] active:scale-95 transition-transform"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Document Body */}
                    <div className="px-5 py-6 sm:px-8 sm:py-8 bg-white/60 dark:bg-[#1C1C1E]/60">
                      <p className="text-[15.5px] sm:text-[16px] leading-[1.7] text-[#1C1C1E] dark:text-[#F5F5F7] max-w-[68ch] text-pretty">
                        {active.intro}
                      </p>

                      {/* Plain-English Executive Summary Spotlight Card */}
                      <div className="mt-6 rounded-[20px] border border-[#007AFF]/20 border-l-[3.5px] border-l-[#007AFF] bg-white/85 dark:bg-white/5 p-5 sm:p-6 shadow-[0_12px_28px_-16px_rgba(0,122,255,0.18)]">
                        <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-[#007AFF]">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>In Plain English — Key Takeaways</span>
                        </p>
                        <ul className="mt-3.5 space-y-3">
                          {active.summaryPoints.map((point) => (
                            <li
                              key={point}
                              className="flex items-start gap-3 text-[14px] sm:text-[14.5px] leading-[1.58] text-[#1C1C1E] dark:text-[#F5F5F7]"
                            >
                              <span className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#007AFF]/12 text-[#007AFF] shrink-0">
                                <Check className="w-3 h-3 stroke-[2.6]" />
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Quick Jump Clause Chips */}
                      <div className="mt-7 pb-6 border-b border-[#1C1C1E]/8 dark:border-white/10">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                          Jump to clause
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {active.sections.map((sec) => (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => scrollToClause(sec.id)}
                              className="ios-glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 !rounded-xl text-[12.5px] font-medium text-[#3C3C43] hover:text-[#007AFF] active:scale-95 transition-all"
                            >
                              <span className="font-mono text-[11px] font-semibold text-[#007AFF] tabular-nums">
                                {sec.number}
                              </span>
                              <span>{sec.title}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Numbered Formal Legal Clauses */}
                      <div className="mt-6 space-y-3.5">
                        {active.sections.map((sec) => (
                          <section
                            key={sec.id}
                            id={`clause-${sec.id}`}
                            className="group scroll-mt-36 rounded-[20px] border border-white/85 dark:border-white/10 bg-white/75 dark:bg-white/5 px-5 py-5 sm:px-6 sm:py-5 transition-colors hover:bg-white/95 dark:hover:bg-white/10 hover:border-[#007AFF]/22"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <span className="mt-0.5 inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-lg bg-[#007AFF]/10 font-mono text-[12px] font-bold text-[#007AFF] tabular-nums shrink-0">
                                  {sec.number}
                                </span>
                                <h3 className="text-[16.5px] sm:text-[18px] font-bold tracking-[-0.018em] text-[#111827] dark:text-white leading-snug">
                                  {sec.title}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyUrl(sec.id)}
                                aria-label={`Copy link to ${sec.title}`}
                                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#8E8E93] opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#007AFF] transition-all shrink-0 pt-1"
                              >
                                {copiedId === sec.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#248A3D]" />
                                    <span className="text-[#248A3D]">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Link2 className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Copy link</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="mt-2.5 sm:pl-10 text-[14.5px] sm:text-[15px] leading-[1.72] text-[#3C3C43] dark:text-[#AEAEB2] max-w-[68ch] text-pretty">
                              {sec.body}
                            </p>
                          </section>
                        ))}
                      </div>

                      {/* Data Deletion Direct Action Card */}
                      {active.id === 'data-deletion' && (
                        <div className="mt-6 rounded-[20px] border border-[#FF3B30]/30 bg-white dark:bg-[#1C1C1E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <IosIcon icon={Trash2} color="red" size="row" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[15px] font-semibold text-[#111827] dark:text-white">
                                Ready to delete your account?
                              </p>
                              <p className="mt-0.5 text-[13px] text-[#6B7280] dark:text-[#AEAEB2] leading-[1.45]">
                                Submit a deletion request online — all of your data will be permanently erased within 7 days.
                              </p>
                            </div>
                          </div>
                          <Link
                            to={BRAND.deleteAccountPath}
                            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] px-4 h-10 text-[13.5px] font-semibold text-white whitespace-nowrap transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-white" />
                            <span>Open Delete Account Page</span>
                          </Link>
                        </div>
                      )}

                      {/* Verification Stamp & Prev / Next Pagination */}
                      <div className="mt-8 pt-6 border-t border-[#1C1C1E]/8 dark:border-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6B7280] mb-5">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#3C3C43] dark:text-[#AEAEB2]">
                            <ShieldCheck className="w-4 h-4 text-[#248A3D] shrink-0" />
                            <span>
                              Published by {BRAND.name} Trust &amp; Compliance · Effective {active.updatedAt}
                            </span>
                          </span>
                          <Link
                            to={BRAND.supportPath}
                            className="font-semibold text-[#007AFF] hover:underline"
                          >
                            Have a question about this policy?
                          </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {prevPolicy ? (
                            <button
                              type="button"
                              onClick={() => handleSelectPolicy(prevPolicy.id)}
                              className="w-full min-w-0 ios-glass-card !rounded-2xl p-4 text-left hover:border-[#007AFF]/45 transition-all active:scale-[0.99] flex items-center gap-3"
                            >
                              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#007AFF]/10 text-[#007AFF] shrink-0">
                                <ArrowLeft className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-[11.5px] font-medium text-[#6B7280] dark:text-[#AEAEB2]">
                                  Previous policy
                                </p>
                                <p className="text-[14px] font-semibold text-[#111827] dark:text-white truncate">
                                  {prevPolicy.label}
                                </p>
                              </div>
                            </button>
                          ) : (
                            <div className="hidden sm:block" />
                          )}

                          {nextPolicy && (
                            <button
                              type="button"
                              onClick={() => handleSelectPolicy(nextPolicy.id)}
                              className="w-full min-w-0 ios-glass-card !rounded-2xl p-4 text-right hover:border-[#007AFF]/45 transition-all active:scale-[0.99] flex items-center justify-end gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-[11.5px] font-medium text-[#6B7280] dark:text-[#AEAEB2]">
                                  Next policy
                                </p>
                                <p className="text-[14px] font-semibold text-[#111827] dark:text-white truncate">
                                  {nextPolicy.label}
                                </p>
                              </div>
                              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#007AFF]/10 text-[#007AFF] shrink-0">
                                <ArrowRight className="w-4 h-4" />
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.article>
                )}
              </div>

              {/* Mobile Support Footer Card (fixed min-w-0 flex-1 so text never clips on mobile) */}
              <div className="mt-6 lg:hidden ios-glass-card !rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3 w-full min-w-0">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <IosIcon icon={Mail} color="blue" size="compact" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14.5px] font-semibold text-[#111827] dark:text-white leading-snug">
                      Need legal or privacy help?
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#6B7280] dark:text-[#AEAEB2] leading-[1.45]">
                      Data exports, refunds, or policy questions answered promptly.
                    </p>
                  </div>
                </div>
                <Link
                  to={BRAND.supportPath}
                  className="bg-[#007AFF] text-white shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold whitespace-nowrap active:scale-[0.98] transition-[filter,transform]"
                >
                  <span>Contact</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
```
