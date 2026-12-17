# DESIGN.md — Learnloop (learnloop-web) · v2.0 "Archival Workbench"

> Audience: AI coding agent (Google Antigravity). Execute literally. Where a value is given, use it exactly.
> Replaces the previous DESIGN.md. Preserves: Warm Archival Paper (light) / Drafting Charcoal (dark) identity, Newsreader + IBM Plex type system, #FFD84D term highlights, blue citation chips, and ALL existing functional logic (data fetching, Supabase auth, BYOK settings, streaming, routing). This is a presentation-layer refactor only.

Stack: Next.js 15.3 App Router · React 19 · TS 5.8 · Tailwind v4 (`@tailwindcss/postcss`, tokens in `globals.css`) · shadcn/ui new-york · Framer Motion 12.6 · Lucide (strokeWidth 1.5) · react-markdown + remark-gfm/math + rehype-katex · Cloudflare Workers via Vinext/Vite.

---

## 1. Design Philosophy & Brand Tone

**Tone:** a quiet archive at a drafting desk. Confident, literate, unhurried. The content (notes, sources, citations) is the hero; the interface is the paper it sits on.

### Three core principles

1. **Paper, Not Glass.** Depth is expressed with warm layered shadows, 1px hairlines, and surface-tone steps (canvas → rail → card → popover). No glow, no blur-as-decoration, no gradients on controls. Backdrop blur is allowed ONLY on the sticky studio bar and mobile tab bar at ≤ 82% opacity canvas tint.
2. **Reading-First Hierarchy.** Chrome is thin (48px), the reading column is sovereign (68–72ch), and secondary information (model, version, focus topic, export) is reachable in one click but never persistent. One primary action per view.
3. **Colour Means Something.** Yellow `#FFD84D` = a defined term. Blue chip = a citation. Navy/bone = the single primary action. Semantic red/amber/green appear only for real state (error, warning, success). Nothing is coloured just to look "AI".

### Anti-patterns (strictly forbidden)

- No multi-hue gradients, aurora, rays, conic/rotating borders, glossy/radial-glow buttons, or glassmorphism cards.
- No decorative status pills. **Remove**: `Engine Ready`, `Strict Grounded`, `Citation Linked`. Rule: at most ONE status indicator visible per screen, and only `BackendStatusPill` (dot form) or an error/warning state.
- No raw model strings (`gemini/gemini-3.5-flash-lite · v1.0.0`) in reading headers. They live in the Info popover only.
- No dot-grid or mesh backgrounds. No 50/50 symmetric SaaS hero.
- No default Tailwind palette classes (`bg-blue-500`, `text-gray-400`, `indigo-*`, etc.). Use only `--ll-*` tokens via Tailwind theme aliases.
- No unstyled scrollbars (see Section 4). No layout shift: reserve space for toolbars, images, skeletons, and fonts (`font-display: swap` + `adjustFontFallback` via `next/font`).
- No pure `#000` / pure `#FFF` text. No Lucide stroke other than 1.5. No emojis as icons.
- No more than ONE sticky bar at the top of any screen.

### Removal & Replacement Map (do this first)

| Existing | Action | Replacement |
|---|---|---|
| `components/ui/aurora-hero.tsx` | Delete; remove all imports | `EditorialHero` (inline in `page.tsx`, see §5) |
| `components/ui/animated-rays.tsx` | Delete | none |
| `components/ui/glow-border-card.tsx` + `.glow-conic` CSS | Delete CSS; rename component to `PaperCard` | Paper card spec §5 |
| `components/ui/radial-glow-button.tsx` | Delete | shadcn `Button` restyled per §5 |
| `components/ui/generate-button.tsx` | Refactor | Primary `Button` with `loading` state (progress rule) |
| `components/ui/spotlight-navbar.tsx` | Refactor | `UnderlineTabs` (home sub-nav) / `SegmentedControl` (study mode switch) |
| `globals.css` aurora/glow keyframes (`aurora`, `glow-*`, `rays`) | Delete | Motion tokens §6 |
| Hex values `#60a5fa #e879f9 #5eead4 #4f46e5` | Grep to zero results | none |
| Pills: Engine Ready / Strict Grounded / Citation Linked | Delete elements | Content moves to Info popover (grounding note) |

**Acceptance gate:** `grep -rniE "aurora|glow-conic|radial-glow|animated-rays|e879f9|60a5fa|5eead4|4f46e5" src` returns nothing.

---

## 2. Color Tokens (Exact Hex & CSS Variables)

Define in `src/app/globals.css`. Light is `:root`; dark is `.dark` (ThemeProvider toggles class on `<html>`).

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  /* Surfaces */
  --ll-canvas:        #FCFBF7;  /* page base */
  --ll-rail:          #F4F2EB;  /* sidebars, rails, toolbar strip */
  --ll-card:          #FFFFFF;  /* elevated cards, inputs */
  --ll-sunken:        #EFECE2;  /* wells, code blocks, inactive track */
  --ll-popover:       #FFFFFF;  /* modals, popovers, menus */
  --ll-overlay:       rgba(252, 251, 247, 0.82); /* sticky bars w/ blur(10px) */
  --ll-scrim:         rgba(17, 19, 24, 0.42);    /* modal backdrop */

  /* Borders & focus */
  --ll-border:        #DAD6C8;  /* default hairline */
  --ll-border-strong: #C4BFAE;  /* dividers needing weight */
  --ll-border-hover:  #B3AD99;
  --ll-focus:         #14213D;  /* ring colour */
  --ll-focus-offset:  #FCFBF7;

  /* Text */
  --ll-ink:           #111318;  /* primary  (~17:1 on canvas) */
  --ll-ink-2:         #43454D;  /* secondary (~9:1) */
  --ll-ink-muted:     #6B6A64;  /* muted, labels (≥4.5:1 on canvas, card, rail) */
  --ll-ink-disabled:  #9C9A91;  /* disabled only; never for readable content */
  --ll-ink-inverse:   #FCFBF7;

  /* Brand / action */
  --ll-primary:       #14213D;
  --ll-primary-hover: #1D2F57;
  --ll-primary-press: #0E182C;
  --ll-primary-ink:   #FCFBF7;  /* text on primary */

  /* Editorial accents */
  --ll-term:          #FFD84D;                  /* highlight solid */
  --ll-term-bg:       rgba(255, 216, 77, 0.45); /* inline <mark> */
  --ll-term-bg-hover: rgba(255, 216, 77, 0.70);
  --ll-cite:          #0B5FA5;                  /* chip text */
  --ll-cite-bg:       #E3EEF8;
  --ll-cite-border:   #B9D3EC;
  --ll-cite-bg-hover: #D3E4F4;

  /* Semantic (+ subtle tints for badges) */
  --ll-success:       #1E6B45;  --ll-success-bg: #E6F2EA;  --ll-success-border: #BCD9C7;
  --ll-warning:       #8A5A00;  --ll-warning-bg: #FBF0D2;  --ll-warning-border: #E8D29A;
  --ll-error:         #A32A2A;  --ll-error-bg:   #F8E3E1;  --ll-error-border:   #E4B5B0;
  --ll-info:          #0B5FA5;  --ll-info-bg:    #E3EEF8;

  /* Paper depth (warm-tinted shadows) */
  --ll-shadow-1: 0 1px 0 rgba(17,19,24,.04), 0 1px 2px rgba(74,58,20,.06);
  --ll-shadow-2: 0 1px 0 rgba(17,19,24,.04), 0 2px 4px rgba(74,58,20,.06), 0 8px 20px -6px rgba(74,58,20,.10);
  --ll-shadow-3: 0 2px 4px rgba(74,58,20,.08), 0 16px 40px -8px rgba(74,58,20,.20); /* modal/popover */
  --ll-inset-paper: inset 0 1px 0 rgba(255,255,255,.7);

  /* Radius */
  --ll-r-xs: 4px; --ll-r-sm: 6px; --ll-r-md: 8px; --ll-r-lg: 12px; --ll-r-xl: 16px;
}

.dark {
  --ll-canvas:        #141413;
  --ll-rail:          #1C1B19;
  --ll-card:          #22211E;
  --ll-sunken:        #181715;
  --ll-popover:       #2A2926;
  --ll-overlay:       rgba(20, 20, 19, 0.82);
  --ll-scrim:         rgba(0, 0, 0, 0.60);

  --ll-border:        #36332D;
  --ll-border-strong: #4A463E;
  --ll-border-hover:  #5A554B;
  --ll-focus:         #6EB3EB;
  --ll-focus-offset:  #141413;

  --ll-ink:           #F2EFE9;
  --ll-ink-2:         #CFCBC1;
  --ll-ink-muted:     #A39E93;  /* ≥6:1 on card/rail: fixes inactive tabs */
  --ll-ink-disabled:  #6E6A61;
  --ll-ink-inverse:   #141413;

  /* Navy cannot carry action on charcoal; primary inverts to bone */
  --ll-primary:       #F2EFE9;
  --ll-primary-hover: #FFFFFF;
  --ll-primary-press: #DDD9CE;
  --ll-primary-ink:   #141413;

  --ll-term:          #FFD84D;
  --ll-term-bg:       rgba(255, 216, 77, 0.22);
  --ll-term-bg-hover: rgba(255, 216, 77, 0.36);
  --ll-cite:          #6EB3EB;
  --ll-cite-bg:       rgba(110, 179, 235, 0.14);
  --ll-cite-border:   rgba(110, 179, 235, 0.35);
  --ll-cite-bg-hover: rgba(110, 179, 235, 0.24);

  --ll-success: #6FCF97; --ll-success-bg: rgba(111,207,151,.12); --ll-success-border: rgba(111,207,151,.32);
  --ll-warning: #F2C14E; --ll-warning-bg: rgba(242,193,78,.12);  --ll-warning-border: rgba(242,193,78,.32);
  --ll-error:   #F28B82; --ll-error-bg:   rgba(242,139,130,.12); --ll-error-border:   rgba(242,139,130,.32);
  --ll-info:    #6EB3EB; --ll-info-bg:    rgba(110,179,235,.12);

  --ll-shadow-1: 0 1px 0 rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.03);
  --ll-shadow-2: 0 2px 6px rgba(0,0,0,.35), 0 8px 20px -6px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.04);
  --ll-shadow-3: 0 2px 6px rgba(0,0,0,.5), 0 20px 48px -8px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.05);
  --ll-inset-paper: inset 0 1px 0 rgba(255,255,255,.04);
}

/* Tailwind v4 aliases: use these utilities (bg-canvas, text-ink, border-line, …) */
@theme inline {
  --color-canvas: var(--ll-canvas);   --color-rail: var(--ll-rail);
  --color-card: var(--ll-card);       --color-sunken: var(--ll-sunken);
  --color-popover: var(--ll-popover);
  --color-line: var(--ll-border);     --color-line-strong: var(--ll-border-strong);
  --color-ink: var(--ll-ink);         --color-ink-2: var(--ll-ink-2);
  --color-ink-muted: var(--ll-ink-muted);
  --color-primary: var(--ll-primary); --color-primary-ink: var(--ll-primary-ink);
  --color-term: var(--ll-term);       --color-cite: var(--ll-cite);
  --color-success: var(--ll-success); --color-warning: var(--ll-warning); --color-error: var(--ll-error);
  --shadow-paper-1: var(--ll-shadow-1); --shadow-paper-2: var(--ll-shadow-2); --shadow-paper-3: var(--ll-shadow-3);
  --font-display: var(--font-newsreader), ui-serif, Georgia, serif;
  --font-sans: var(--font-plex-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-plex-mono), ui-monospace, "SF Mono", Menlo, monospace;
}
```

Map shadcn variables (`--background`, `--foreground`, `--card`, `--border`, `--ring`, `--primary`, `--muted-foreground`, `--destructive`, …) to the `--ll-*` tokens above so shadcn components inherit the palette. Do not leave shadcn's default neutral/zinc values.

**Contrast rules:** body text ≥ 7:1, secondary ≥ 4.5:1, muted/labels ≥ 4.5:1 on its own surface (canvas, rail, card). `--ll-ink-disabled` is only for disabled controls. Inactive tabs use `--ll-ink-muted` (never disabled, never opacity-reduced ink).

**Highlight & citation usage**
- Term highlight: `mark` → `background: var(--ll-term-bg); color: inherit; border-radius: 2px; padding: 0 2px; box-decoration-break: clone;` Hover → `--ll-term-bg-hover`.
- Citation chip: see §5 Citation Chip.

---

## 3. Typography & Scale

**Fonts** (load via `next/font/google` in `layout.tsx`, `display: "swap"`, expose CSS variables `--font-newsreader`, `--font-plex-sans`, `--font-plex-mono`):
- **Display & note prose:** Newsreader (variable; axes opsz, wght; italics loaded).
- **UI/Body:** IBM Plex Sans 400, 500, 600.
- **Mono/metrics/metadata:** IBM Plex Mono 400, 500.

Base: `html { font-size: 16px; } body { font: 400 1rem/1.5 var(--font-sans); color: var(--ll-ink); background: var(--ll-canvas); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }`

| Role | Font | Size (rem / px) | Weight | Line-height | Tracking |
|---|---|---|---|---|---|
| Hero (home H1) | Newsreader | clamp(2.5rem, 5.2vw, 4rem) / 40–64 | 400 (italic for 1 emphasized phrase) | 1.04 | -0.025em |
| H1 (page / note title) | Newsreader | 2rem / 32 (mobile 1.75rem / 28) | 500 | 1.15 | -0.015em |
| H2 (section / note heading) | Newsreader | 1.5rem / 24 | 500 | 1.25 | -0.01em |
| H3 | Newsreader | 1.25rem / 20 | 500 | 1.3 | -0.005em |
| Note prose body | Newsreader | 1.125rem / 18 (mobile 1.0625rem / 17) | 400 | 1.7 | 0 |
| UI Body | IBM Plex Sans | 0.9375rem / 15 | 400 | 1.5 | 0 |
| UI Strong / button label | IBM Plex Sans | 0.875rem / 14 | 500 | 1.25 | 0.005em |
| Small / helper | IBM Plex Sans | 0.8125rem / 13 | 400 | 1.45 | 0.005em |
| Label / eyebrow | IBM Plex Mono | 0.6875rem / 11 | 500 | 1.2 | 0.08em, UPPERCASE |
| Meta (model, version, timestamps) | IBM Plex Mono | 0.75rem / 12 | 400 | 1.4 | 0 |
| Tabular numbers (counts, SRS intervals, scores, timers) | IBM Plex Mono or Sans | inherit | 500 | inherit | 0 · `font-variant-numeric: tabular-nums slashed-zero` |

Rules:
- Note prose measure: `max-width: 68ch`. UI text blocks ≤ 60ch.
- Use `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs.
- Math (KaTeX) inherits `1.05em`; block math scrolls horizontally inside its own `overflow-x: auto` container, never the page.
- Code: Plex Mono 0.875rem, `--ll-sunken` bg, `1px --ll-border`, radius 8px, padding 12px 14px.
- Links in prose: `text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; text-decoration-color: var(--ll-border-strong)`; hover colour → `--ll-ink`.

---

## 4. Layout Grid & Spatial Rhythm

**Base unit:** 4px. Allowed spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96. Do not use arbitrary values outside it.

**Breakpoints:** Mobile ≥ 375 (design at 390) · Tablet ≥ 768 · Laptop ≥ 1024 · Desktop ≥ 1440 (design at 1440). Tailwind: `sm 640 / md 768 / lg 1024 / xl 1280 / 2xl 1440`.

### Global dimensions
| Element | Value |
|---|---|
| Home container | `max-width: 1200px`, side padding 24 (mobile 16, desktop ≥1440: 32) |
| Home hero grid | 12 col, gap 32; headline/intake 7 cols, specimen 5 cols at ≥1024; stacked below |
| Library grid | 3 cols ≥1280, 2 cols ≥768, 1 col <768; gap 16; card min-height 148 |
| Home top bar | height 56 (not sticky-blurred; static), border-bottom 1px |
| **Study studio bar** | **height 48 desktop · 48 mobile (single row, sticky, z-30)** |
| Study mobile bottom tab bar | 56 + `env(safe-area-inset-bottom)` |
| Sources rail | 280 wide (≥1280), 56 collapsed icon rail, off-canvas sheet below 1024 |
| Reading column | `max-width: 72ch` (≈760px) centered; padding 32 desktop / 20 mobile |
| Tutor drawer | 400 docked at ≥1280 (pane 3); overlay sheet (min(420px, 100vw)) below; full-screen tab on mobile |
| Card padding | 20 (compact 16, hero blotter 24–28) |
| Modal widths | 480 (auth/settings), 560 (settings with BYOK table); mobile: bottom sheet, radius 16 top |

### Study workspace (`/study/[id]`) layout
```
┌ StudioBar 48 ─────────────────────────────────────────────────────────────┐
│ ◧ Learnloop · Title…   [ Notes | Flashcards | Quiz ]   Format▾ Focus ⟳ ⤓ ⓘ 💬 ◐ ● │
├ Sources 280 ┬──────── Reading/Study column (flex-1) ────────┬ Tutor 400 ───┤
│ rail bg     │  canvas; independent scroll                    │ rail bg      │
└─────────────┴────────────────────────────────────────────────┴──────────────┘
```
- Total fixed chrome = **48px** (previously ≈ 1/3 of viewport). Panes use `height: calc(100dvh - 48px)`; each pane scrolls independently (`overflow-y: auto; overscroll-behavior: contain`).
- No second toolbar row. No sticky sub-header. Note title + source meta scroll with content.
- Mobile (<1024): StudioBar shows logo mark, truncated title, overflow menu. Bottom tab bar has 5 tabs: **Sources · Notes · Cards · Quiz · Tutor** (icons + 11px label). Format/Focus/Regenerate/Export live in a bottom sheet opened from the overflow (⋯) button.

### Home (`/`) layout
- Top bar 56: BrandLogo left; right cluster: `BackendStatusPill`, theme toggle, `AuthAccountButton`.
- **Backend status:** ≥1024 → dot (8px) + mono label (`ONLINE` / `OFFLINE` / `CONNECTING`); **<1024 → dot only (10px hit area 32×32) with tooltip/`aria-label`.** Never hidden at any width.
- Hero block padding-top 64 (mobile 40), bottom 48.
- Section rhythm: hero → library separated by 1px `--ll-border` rule with a mono eyebrow label centered on the rule ("YOUR STUDY NOTEBOOKS").

### Surface & scrollbar rules
- Page background is `--ll-canvas` always; rails `--ll-rail`; cards `--ll-card`.
- Optional paper grain: a single static SVG noise overlay on `body::before` at `opacity: .035` (light) / `.05` (dark), `pointer-events: none`, `mix-blend-mode: multiply` (light) / `screen` (dark). No animation.
- Scrollbars (global):
```css
* { scrollbar-width: thin; scrollbar-color: var(--ll-border-strong) transparent; }
*::-webkit-scrollbar { width: 10px; height: 10px; }
*::-webkit-scrollbar-thumb { background: var(--ll-border-strong); border-radius: 999px; border: 3px solid transparent; background-clip: content-box; }
*::-webkit-scrollbar-thumb:hover { background: var(--ll-border-hover); background-clip: content-box; }
*::-webkit-scrollbar-track { background: transparent; }
html { scrollbar-gutter: stable; }
```

---

## 5. Component Blueprints & States

Global interaction rules:
- **Focus-visible (all interactive):** `outline: 2px solid var(--ll-focus); outline-offset: 2px;` (never remove outline without replacement). On dark, ring = `#6EB3EB`.
- Min hit target 36×36 desktop, **44×44 touch** (<1024 via padding or `::after`).
- Disabled: `opacity: 1; color: var(--ll-ink-disabled); background: var(--ll-sunken); cursor: not-allowed;` (no blanket opacity-50 on text).
- Icons: Lucide `strokeWidth={1.5}`, 16px in controls, 18px in nav, 20px in empty states.

### Buttons
Common: font Plex Sans 500 14px, radius 8, height 36 (sm 30, lg 44), padding 0 14px (icon gap 8), `transition: background-color, border-color, color, box-shadow, transform 150ms var(--ease-out)`.

| Variant | Default | Hover | Active/Pressed | Notes |
|---|---|---|---|---|
| **Primary** | bg `--ll-primary`, text `--ll-primary-ink`, border 1px `--ll-primary`, shadow `--ll-shadow-1` | bg `--ll-primary-hover` | bg `--ll-primary-press`, `translateY(1px)`, shadow none | **Flat. No gradient, no glow, no conic border.** One per view. |
| **Secondary** | bg `--ll-card`, text `--ll-ink`, border 1px `--ll-border`, shadow `--ll-shadow-1` | border `--ll-border-hover`, bg `--ll-rail` | bg `--ll-sunken`, `translateY(1px)` | |
| **Ghost** | transparent, text `--ll-ink-2` | bg `--ll-sunken`, text `--ll-ink` | bg `--ll-border` | Used for toolbar icon buttons (32×32, radius 6) |
| **Destructive** | like Secondary, text `--ll-error` | bg `--ll-error-bg`, border `--ll-error-border` | | Only in confirm dialogs |

**Loading (replaces `GenerateButton`/`RadialGlowButton` shimmer):** keep width fixed; label swaps to "Generating…"; a 2px progress rule animates along the bottom edge inside the button (`--ll-primary-ink` @ 60%, indeterminate translateX loop 1.2s linear); `aria-busy="true"`; pointer-events none. No spinner icon larger than 14px.

### Inputs / Forms
- Height 40 (textarea min 96), bg `--ll-card`, border 1px `--ll-border`, radius 8, padding 0 12, text 15px, placeholder `--ll-ink-muted`.
- Hover: border `--ll-border-hover`. Focus-visible: border `--ll-focus` + `box-shadow: 0 0 0 3px color-mix(in srgb, var(--ll-focus) 18%, transparent)`.
- Error: border `--ll-error`, helper text `--ll-error` 13px with icon; success hint uses `--ll-success`.
- Labels: mono eyebrow style (11px, uppercase, tracking .08em, `--ll-ink-muted`) above field, 8px gap.
- URL/intake textarea uses Plex Mono 14px.
- Dropzone: 1px **dashed** `--ll-border-strong`, bg `--ll-sunken`, radius 12; dragover → border `--ll-focus` solid + bg `--ll-card`, inner label "Release to add". Accepted types shown as mono caption: `PDF · PPTX · DOCX · TXT · MD · SRT · VTT`.

### Underline Tabs (home intake: Paste Link / Upload File / Paste Notes) — contrast fix
- Container: bottom border 1px `--ll-border`; tab height 40; gap 24; padding-x 0.
- **Inactive:** text `--ll-ink-muted` (dark: `#A39E93` on `#22211E` ≈ 6:1), weight 500. **Hover:** text `--ll-ink`. **Active:** text `--ll-ink`, 2px underline `--ll-ink` (shared-layout `layoutId` slide, 240ms expo-out), no pill background.
- Focus-visible: 2px focus ring around tab label with radius 4.
- Never use `opacity` to dim inactive tabs.

### Segmented Control (study mode: Notes | Flashcards | Quiz)
- Track: height 32, bg `--ll-sunken`, border 1px `--ll-border`, radius 8, padding 2.
- Item: padding 0 12, 13px/500, text `--ll-ink-muted`, radius 6. Hover: text `--ll-ink`. **Active:** bg `--ll-card`, text `--ll-ink`, shadow `--ll-shadow-1`, border 1px `--ll-border` (sliding thumb via `layoutId`, 200ms expo-out). Keyboard: `←/→` moves, `1/2/3` shortcuts shown in tooltip.
- Counts (e.g., due cards) render as tabular mono 11px muted text, not as pills.

### **Studio Bar** (`study/[id]` — replaces top bar + mode switcher + 2-row toolbar)
Single sticky row, height **48**, bg `--ll-overlay` + `backdrop-filter: blur(10px) saturate(1.1)`, bottom border 1px `--ll-border`, padding 0 16, z-30. Left → right:

1. **Identity (left):** `BrandLogo` mark (20px) → `/` ghost back link; then Title (Plex Sans 500 14px, `max-width: 28ch`, truncate, `title` attr). Hairline 1px × 20px separator.
2. **Mode (center-left):** Segmented Control (Notes | Flashcards | Quiz). Desktop only (≥1024).
3. **Tools (right cluster, gap 4):**
   - **Format** — Secondary-small `Select` showing current format label (e.g., "Study Guide ▾"); ≥1280 renders inline; <1280 collapses into overflow menu. Options = existing 4 note formats (do not rename values).
   - **Focus** — Ghost button (`Crosshair` icon + "Focus"). Opens popover (width 320, shadow-3): single input "Focus on a topic (optional)", helper text, `Apply` primary-small. When set, button becomes a removable chip: `Focus: {topic} ×` (max 18ch truncated, bg `--ll-sunken`, border 1px `--ll-border`, radius 6, 12px).
   - **Regenerate** — Ghost icon button (`RefreshCw`), tooltip "Regenerate notes". Loading: icon rotates 1s linear; button disabled; announce via `aria-live="polite"`. If a focus topic or format changed since last generation, show a 6px `--ll-term` dot at top-right of the icon (unsaved-change cue).
   - **Export** — Ghost icon button (`Download`) → menu: "Export as Markdown (.md)" (keep existing handler).
   - **Info** — Ghost icon button (`Info`) → popover (see Info Popover).
   - **Tutor toggle** — Ghost icon button (`MessageSquareText`), `aria-pressed`; docks/undocks `TutorChatDrawer`.
   - **Theme toggle**, `AuthAccountButton` (avatar 24px), `BackendStatusPill` in **dot-only** form.
4. Overflow (<1280 for Format/Export/Regenerate; <1024 for everything except title, status dot, overflow): `MoreHorizontal` ghost button → menu/bottom sheet containing those controls.

**Info Popover (model metadata)** — width 320, popover surface, shadow-3, radius 12, padding 16:
- Eyebrow "ABOUT THIS NOTEBOOK".
- Mono key/value rows (12px, `--ll-ink-muted` key / `--ll-ink` value): `Model` → `gemini/gemini-3.5-flash-lite`, `Version` → `v1.0.0`, `Generated` → relative+absolute time, `Sources` → count, `Citations` → count (tabular).
- One-line plain-language grounding note (13px): "Every claim links to a numbered source. Hover a [1] to preview it." This replaces `Strict Grounded` and `Citation Linked` pills.
- Opens on click/Enter and on hover with 250ms intent delay; closes on Esc/outside click. Never shown inline in the reading header.

**Note header (inside reading column, replaces model strings):** H1 title; beneath it ONE mono meta line: `{source type} · {duration or pages} · {n} citations · updated {relative}` in `--ll-ink-muted` 12px. No pills, no model name.

### Cards (`PaperCard`, formerly GlowBorderCard)
- bg `--ll-card`, border 1px `--ll-border`, radius 12, padding 20, shadow `--ll-shadow-1` + `--ll-inset-paper`.
- Hover (interactive cards only): border `--ll-border-hover`, shadow `--ll-shadow-2`, `translateY(-2px)` over 200ms expo-out. No glow, no gradient, no conic.
- Focus-visible: standard ring. Pressed: `translateY(0)`, shadow-1.
- **Library card ("index card")**: 3px top rule (`--ll-ink` at 80%, radius top 12) acting as a folder tab; content: mono eyebrow (source type · date), Newsreader 20px title (2 lines clamp), 13px muted summary (2 lines), footer with tabular counts (`12 cards · 8 questions`) and overflow ⋯ menu. Delete uses confirm dialog (Destructive button).
- Skeleton: same dimensions; `--ll-sunken` blocks, radius 6; shimmer = 1.6s linear horizontal highlight at 6% opacity (disabled under reduced motion; becomes static).

### Citation Chip `[1]`
- Inline, `font: 500 0.75em/1 var(--font-mono)`, padding 2px 6px, margin 0 2px, radius 6, color `--ll-cite`, bg `--ll-cite-bg`, border 1px `--ll-cite-border`, vertical-align `0.1em`, no underline.
- Hover/focus: bg `--ll-cite-bg-hover`; opens **Citation Peek** popover (width 320, popover surface, shadow-3, radius 12, padding 14): mono eyebrow (source title · timestamp or page), 14px serif excerpt (3 lines max), `Open in sources →` ghost-small. Click scrolls `SourcesRail` to the passage and flashes the target with a `--ll-term-bg` sweep (600ms).
- Keyboard: chip is a `button`; Enter activates; Esc closes peek.

### Navigation
- **Home top bar:** static, height 56, bg `--ll-canvas`, bottom hairline. No spotlight/hover-glow nav. Links (if any) are ghost buttons with `--ll-ink-2`; current page `--ll-ink` + 2px underline.
- **SourcesRail:** bg `--ll-rail`, right border 1px; header (mono eyebrow "SOURCES" + count), source rows height 56 (icon 16 + title 14px/500 + mono meta 12px), hover bg `--ll-sunken`, active row bg `--ll-card` + 2px left bar `--ll-ink`. Add-source button = Secondary-small at bottom.
- **Mobile bottom tab bar:** bg `--ll-overlay` + blur, top hairline; 5 equal items; icon 20 + label 11px; inactive `--ll-ink-muted`, active `--ll-ink` with 2px top indicator; label always visible.

### Tables / Lists
- Row height 44; header row mono eyebrow style on `--ll-rail`; row border-bottom 1px `--ll-border`; hover bg `--ll-sunken`; selected bg `--ll-card` + 2px left `--ll-ink` bar. Numeric columns right-aligned, tabular-nums. Zebra striping not used.
- Markdown tables (remark-gfm): same style, wrapped in `overflow-x: auto` container with 1px border and radius 8.

### Modals (`AuthModal`, `SettingsModal`) & Popovers
- Surface `--ll-popover`, border 1px `--ll-border`, radius 16, shadow-3, padding 24; scrim `--ll-scrim` (blur none). Header: Newsreader 22px title + 14px muted description; close = ghost icon button top-right.
- Enter: opacity 0→1 + `scale(.98)→1` + `translateY(8px)→0`, 240ms expo-out. Exit 160ms. Mobile: bottom sheet slides up 320ms, drag handle 36×4 `--ll-border-strong`.
- Focus trap, Esc to close, return focus to trigger.
- **SettingsModal (BYOK):** fields stacked; provider = Segmented/Select; API key = password input with show/hide ghost icon button and a mono helper "Stored on this device only" (preserve existing storage logic); Save = Primary; inline validation per Inputs spec.
- **AuthModal / `/signin` / `AuthPanel`:** Google OAuth = Secondary full-width button with official G mark; divider "or" (mono eyebrow centered on hairline); email magic link input + Primary "Send magic link"; success state: success tint banner with `MailCheck` icon; **Guest migration** card: `--ll-rail` bg, 1px border, radius 12, mono eyebrow "GUEST NOTEBOOKS", copy "{n} notebooks on this device will move to your account.", checkbox default checked, Primary "Sign in & move". `/signin` page: centered 440px PaperCard on canvas; no decorative background.

### Flashcards (`FlashcardsStudio`)
- Card: PaperCard at 16:10 (max 640 wide), 40px padding, Newsreader 24px centered text; mono eyebrow "QUESTION"/"ANSWER" top-left; progress "7 / 24" tabular mono top-right; 3px bottom ruled lines pattern at 6% ink (index-card feel) via `repeating-linear-gradient`.
- Flip: Y-axis 180° (`perspective: 1200px`), 320ms expo-out, backface hidden; Space/Enter flips.
- After flip: rating row appears (fade+rise 180ms) as four Secondary buttons: `Again · Hard · Good · Easy` with mono interval hint underneath (`<1m · 6m · 1d · 4d`, tabular). Keys `1–4`. No colour-coded rainbow; only `Again` text uses `--ll-error`, `Easy` uses `--ll-success`.
- Empty state: Lucide `Layers` 20px, Newsreader 20px "No cards due", muted line, Secondary "Review all".

### Quiz (`QuizStudio`)
- Question in Newsreader 22px; options = full-width Secondary rows (min-height 52, radius 10, left mono key `A–D`). Selected: border `--ll-ink`, bg `--ll-card`. Correct: border `--ll-success`, bg `--ll-success-bg`, `Check` icon. Incorrect: border `--ll-error`, bg `--ll-error-bg`, `X` icon (never colour alone). Explanation block appears below with 180ms height+opacity reveal and includes citation chips.
- Progress: 2px top rule filling `--ll-ink`; score summary uses tabular mono large numeral (Newsreader 48 for percent).

### Tutor (`TutorChatDrawer`)
- Rail bg, header 48 (aligned with StudioBar bottom edge), messages 15px sans; user bubble = `--ll-card` + border + radius 12; tutor message = no bubble, Newsreader 16px prose with citation chips. Composer: sticky bottom, input 40–120px autosize, Primary icon send button (32×32). Streaming cursor: 2px × 1em `--ll-ink` blinking 1s steps. Typing/loading = three 4px dots fading sequentially (no bounce).

### Backend Status (`BackendStatusPill`)
- States: `online` dot `--ll-success`; `connecting` dot `--ll-warning` (pulse 1.6s, opacity .4→1); `offline` dot `--ll-error`.
- ≥1024px: 8px dot + mono 11px label in a ghost-style container (no fill, no border; hover bg `--ll-sunken`). **<1024px: dot only**, 32×32 hit area, `aria-label="Backend {state}"`, tooltip on tap/long-press. In the `online` state, desktop label may fade to dot-only after 6s to reduce noise; `offline`/`connecting` labels stay visible.

### Home Page (`page.tsx`) — Editorial Workbench
Structure (top → bottom):
1. **Top bar** (above).
2. **EditorialHero** (12-col grid):
   - **Left (7 cols):** mono eyebrow `THE WORKBENCH · NO. 01`; Hero H1 Newsreader: "Turn any lecture into a *study notebook*." (italic only on "study notebook"; the `<mark>` term highlight sits under "study notebook" at 45% yellow as the page's single flourish); 18px/1.6 sans subhead max 52ch: "Paste a link, drop a file, or add your notes. Every answer cites its source." (No status pills.)
   - **Intake Blotter** (below subhead, full width of left column): PaperCard, padding 24, radius 16, shadow-2. Underline tabs (**Paste Link · Upload File · Paste Notes**), input area per tab, footer row: left = mono caption of accepted formats; right = Primary lg button **"Create notebook"** (with kbd hint `⌘↵` in mono 11px at 70% opacity on desktop). One primary per card. Error/validation inline below input.
   - **Right (5 cols):** **Specimen** — a rotated-0 (no tilt) PaperCard styled as a note excerpt: mono eyebrow "SPECIMEN · LECTURE 04", Newsreader H3 title, 3 lines of note prose containing one `<mark>` term and two live `[1] [2]` chips that open Citation Peek on hover (static sample data, no network). Beneath: a small `--ll-rail` "source slip" card showing the matching excerpt with a mono timestamp (`12:41`). A faint 2-layer paper stack behind it (two offset pseudo-cards, `translate(6px, 6px)` and `(12px, 12px)`, bg `--ll-rail`, border 1px) implies a notebook. Hover on specimen: top card lifts 2px; chip peek preview is the interaction.
   - Below 1024: specimen moves under the blotter; below 768 the paper stack offsets reduce to 4/8px; specimen height capped with fade-out mask at bottom.
3. **Library** — section rule with centered mono eyebrow "YOUR STUDY NOTEBOOKS" + tabular count; toolbar row: search input (ghost-style input, 36 high) left, sort Select right; grid of library index cards (§Cards). Guest-with-notebooks banner (if applicable): `--ll-rail` strip, 1px border, radius 12, text + Secondary-small "Sign in to sync" (no pills).
   - Empty: centered PaperCard-less block, Lucide `BookOpen` 20, Newsreader 22 "Your shelf is empty", muted line, ghost button "Try the specimen" scrolls to hero.
4. **Footer:** minimal, mono 12px muted; theme and links only.

Dark mode specifics for home: blotter on `--ll-card #22211E` over canvas `#141413` (border `#36332D`); tab inactive text `#A39E93` (≥ 6:1), active `#F2EFE9` with `#F2EFE9` underline; Primary button bone `#F2EFE9` with `#141413` text.

---

## 6. Motion & Micro-Interactions

**Tokens**
```css
:root {
  --ease-out:    cubic-bezier(0.16, 1, 0.3, 1);   /* expo-out: default for entrances/hover */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);  /* flips, layout shifts */
  --ease-in:     cubic-bezier(0.7, 0, 0.84, 0);   /* exits */
  --dur-fast: 150ms; --dur-base: 200ms; --dur-slow: 240ms; --dur-flip: 320ms;
}
```
Framer Motion equivalents: `transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}`; layout/tab thumbs: `type: "spring", stiffness: 520, damping: 40, mass: 0.7`.

**Rules**
- Only animate `transform`, `opacity`, `background-color`, `border-color`, `box-shadow`, `color`. Never animate width/height/top/left except height-reveals via Framer `layout`/`AnimatePresence` with `overflow: hidden`.
- Durations 150–320ms. Nothing loops except: loading progress rule, streaming caret, connecting-dot pulse, skeleton shimmer.
- Hover transitions on surfaces: 150ms. Entrances: 240ms. Exits: 160ms (`--ease-in`).
- `@media (prefers-reduced-motion: reduce)`: disable translate/scale/flip and shimmer/pulse (keep opacity fades ≤ 100ms, flip becomes cross-fade, tab thumb snaps), set `scroll-behavior: auto`.

**Specific interactions**
| Interaction | Spec |
|---|---|
| Page/route load (home) | Hero eyebrow → H1 → subhead → blotter → specimen staggered: each `opacity 0→1`, `translateY(8px→0)`, 240ms, stagger 60ms; total < 500ms. Runs once; no scroll-triggered replays. |
| Library cards entrance | Fade + `translateY(6px→0)` 200ms, stagger 30ms, max 9 items animated, rest instant. |
| Tab underline / segmented thumb | Shared `layoutId`, spring above. |
| Card hover | `translateY(-2px)` + shadow-1→shadow-2, 200ms expo-out. |
| Button press | `translateY(1px)`, 80ms; release 150ms. |
| Citation Peek | Opens after 120ms hover-intent: `opacity 0→1`, `translateY(4px→0)`, `scale(.98→1)`, 180ms; closes 120ms. Origin = chip. |
| Source jump flash | Target passage background `--ll-term-bg` sweeps left→right (`background-size 0%→100%`) 600ms, then fades 400ms. |
| Flashcard flip | `rotateY(0→180deg)` 320ms `--ease-in-out`, shadow offset shifts 2px during flip; rating row fades in 180ms after flip completes. |
| Quiz answer reveal | Selected option border/bg 150ms; explanation height+opacity 180ms; correct/incorrect icon scales `.6→1` 160ms. |
| Regenerate | Icon rotates 360° / 1s linear (loop while loading); notes region cross-fades (opacity .5 → 1, 200ms) on new content; no layout shift (min-height reserved, skeleton lines for the first 8 lines). |
| Studio bar blur | Appears on scroll > 8px: border-bottom hairline fades in 150ms (opacity), no height change. |
| Drawer / sheets | Tutor drawer: `translateX(16px→0)` + opacity 240ms; bottom sheets: `translateY(100%→0)` 320ms expo-out with drag-to-dismiss. |
| Theme switch | `color-scheme` + `transition: background-color, border-color, color 200ms` on `html, body, [data-surface]` only (avoid on `*`). |
| Toasts | Bottom-center (desktop right), popover surface, 240ms rise, auto-dismiss 4s; no coloured gradient bars. |

**Performance & quality gates**
- Zero cumulative layout shift from fonts/toolbars/skeletons (target CLS < 0.02).
- No `will-change` outside actively animating elements.
- Verify: (a) `/study/[id]` fixed chrome measures 48px at 1440×800 and 390×844; (b) Dark-mode inactive tab contrast ≥ 4.5:1; (c) BackendStatusPill visible at 375, 768, 1023, 1024px; (d) grep gate in §1 passes; (e) all interactive elements show visible focus ring; (f) Lighthouse a11y ≥ 95 on `/`, `/study/[id]`, `/signin`.