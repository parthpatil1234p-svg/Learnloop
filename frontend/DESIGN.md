## Archetype & UX Strategy

**1. Detected archetype and layout rules**
**EdTech Study & Knowledge Workspace**, with an editorial reading flavor. The user workflow is: bring material → read cited notes → flip cards → quiz → ask the tutor. The non-negotiable rules:
- Reading first. Notes stay at a 72-character line width. No widget or banner enters the reading column.
- Evidence is one gesture away. Every `[N]` citation opens the exact source passage.
- First run needs no login. The **Open sample notebook** action works in one click.
- One primary action per screen. Home: **Generate notebook**.
- Loading uses skeletons shaped like the content, not spinners.

**2. Core UX diagnosis (redesign)**

| Hotspot | What to remove or fix |
|---|---|
| StudioBar truncation | Title stops at `28ch` while the bar has empty space. Inline actions hide below `1280px`. |
| Rail filename clipping | Long filenames like `Lecture_08_Transformer_Slides.pptx` cut at the right edge. |
| Dark highlight mud | A gold wash under light serif text turns olive-brown. |
| Citation popover | Fixed left alignment overflows the screen on narrow panes. |
| Home first fold | Hero spacing pushes notebooks to about 80px at 1440×900. |
| Client-only shells | Routes show spinners instead of server-rendered frames with shaped skeletons. |

**3. Aesthetic direction and key interactions**
The paper-and-ink palette fits a study tool. Warm paper lowers eye strain in long reading. Navy ink gives buttons strong contrast. Gold marks only key terms, and blue marks only citations, so each color keeps one meaning. Newsreader carries the reading voice, IBM Plex Sans carries the tool controls, and IBM Plex Mono carries evidence and numbers.

Three signature interactions:
1. **Citation Peek → Source Flash.** Hover opens a popover that flips away from screen edges. **Open source** then flashes the passage in the rail.
2. **Index card flip and recall rating.** A 420ms 3D flip, then keys `1–4` slide the next card in.
3. **Blotter → specimen → notebook.** A writing skeleton appears in the specimen card, then the notebook enters the grid.


# DESIGN.md — Learnloop

> **Status:** Redesign spec v1.0 · **Archetype:** EdTech Study & Knowledge Workspace (editorial reading hybrid)
> **Stack:** Next.js 15 App Router · React 19 · Tailwind CSS v4 · shadcn/ui `new-york` · Framer Motion 12 · Lucide React
> **Rule:** If a value is in this file, use it. If it is not in this file, do not invent it. Ask first.

---

## 1. Archetype Identity, Brand Tone & Anti-Patterns

### 1.1 Identity

Learnloop is a **study workbench on warm archival paper**. The user brings raw material (a lecture link, a slide deck, a PDF, rough notes). Learnloop returns a grounded notebook: cited notes, index-card flashcards, diagnostic quizzes, and a tutor that shows its sources.

- **Primary archetype:** EdTech Study Workspace.
- **Secondary flavor:** Editorial publication. The notes pane is a reading surface, not a dashboard.
- **Brand tone:** Calm, exact, study-desk quiet. A librarian who knows the syllabus, not a coach who shouts.
- **#1 action in <10s:** Put material into the Intake Blotter and start a notebook. One click on **Open sample notebook** must work with no login.

### 1.2 Non-negotiable UX rules for this archetype

1. **Reading first.** The notes column is measured to `72ch`. No widget, banner, or badge may sit inside the reading column.
2. **Evidence is always one gesture away.** Every generated claim keeps its `[N]` citation. A citation opens the exact source passage.
3. **Zero-login first run.** Guests can ingest, read, flip, quiz, and chat. Login appears only when data must persist (migration, sync, export to account).
4. **One primary action per screen.** Home: **Generate notebook**. Study: the current tab's main action. Everything else is secondary or ghost.
5. **State survives navigation.** Switching tabs, opening the tutor, or collapsing the rail never reloads the notebook or resets card position.
6. **Chrome serves content.** Bars and rails are 1px-bordered, quiet, and factual. They never compete with the page title or the prose.
7. **Desktop holds the work; mobile holds recall.** Desktop (`1280–1440px+`) is a 3-pane workbench. Mobile (`390px`) is a single column with a 5-tab bottom bar for notes, cards, quiz, tutor, and sources.
8. **Loading is shaped like the content.** Skeletons match the final block (prose lines, card rectangle, rail rows). No full-page spinner.

### 1.3 Banned template clichés (hard ban)

| Ban | Why |
|---|---|
| Purple / indigo / violet gradients, gradient text, aurora blobs | Generic AI template. Fights the paper metaphor and breaks on paper surfaces. |
| Glassmorphism, blurred translucent cards | Low contrast, muddy on warm canvas, unreadable over prose. |
| Neon glow rings, colored multi-layer shadows | Noise on a reading surface. Only `--ll-shadow-1` and `--ll-shadow-2` exist. |
| Pill-shaped primary buttons (`9999px` radius) | Reads as consumer social app, not study tool. Radius is `6px`. |
| Massive marketing hero ("Supercharge your learning with AI") | Delays intake. The blotter must be in the first fold. |
| Three-column feature-card grid with icons | Home has exactly two jobs: Intake, then Notebooks. |
| Floating rounded-full navbar | Use the flat 56px top bar with a 1px bottom border. |
| Emoji as UI icons, stock illustrations, mascots | Lucide only, `strokeWidth={1.5}`. |
| Confetti, streak flames, "You're on fire!", gamified badges | We do evidence and recall, not hype. |
| Full-page loading spinners on route shells | Server-render shell + shaped skeletons. |
| Centered text inside the workspace or note prose | Prose is left-aligned, ragged right. |
| More than 3 typefaces, or all-caps body text | Newsreader + IBM Plex Sans + IBM Plex Mono only. Uppercase is reserved for 12px labels. |
| Hiding desktop actions inside an overflow menu | Inline actions from `lg` (`1024px`) up. Overflow only below `1024px`. |
| Toasts for every click | Toasts only for async outcomes: saved, exported, copied, failed. |

### 1.4 Content and copy rules

- Sentence case everywhere, including buttons and labels.
- Buttons are verbs: **Generate notebook**, **Open sample notebook**, **Flip card**, **Save notes**, **Export .md**.
- No hype words: supercharge, unlock, unleash, magical, revolution, next-level, effortless.
- Errors say what happened and what to do next: "Could not read this PDF. It may be scanned. Paste the text instead."
- Empty states say the next action. Never "No data".

---

## 2. Color Tokens (Exact Hex & CSS Variables)

Two themes only. **Warm Archival Paper** (light, default) and **Drafting Charcoal** (dark). All values are defined once in `app/globals.css` as `--ll-*` variables. Tailwind maps to them; components never use raw hex.

### 2.1 Light — Warm Archival Paper

| Token | Hex | Use |
|---|---|---|
| `--ll-canvas` | `#FCFBF7` | Page background |
| `--ll-rail` | `#F4F2EB` | Top bar, side rails, tab strips, inputs on canvas, skeleton base |
| `--ll-surface` | `#FFFFFF` | Cards, dialogs, popovers, inputs on rails, active segments |
| `--ll-surface-2` | `#F8F6F0` | Hover rows, disabled fields, quiet wells |
| `--ll-border` | `#DAD6C8` | 1px structural borders (default) |
| `--ll-border-strong` | `#B9B4A3` | Hover borders, dividers on emphasis |
| `--ll-ink` | `#111318` | Headings, prose, primary text |
| `--ll-ink-2` | `#3F4450` | Secondary text, labels, inactive nav text |
| `--ll-ink-3` | `#6A6E78` | Meta, placeholders, timestamps (4.9:1 on canvas) |
| `--ll-ink-inverse` | `#FCFBF7` | Text on dark fills |
| `--ll-primary` | `#14213D` | Primary button, active tab underline, focus anchor |
| `--ll-primary-hover` | `#1E3057` | Primary hover |
| `--ll-primary-active` | `#0D172B` | Primary pressed |
| `--ll-on-primary` | `#FCFBF7` | Text/icon on primary |
| `--ll-primary-soft` | `#E9ECF3` | Ghost hover, selected row tint, active segment tint |
| `--ll-term-bg` | `#FFD84D` | Key-term highlight fill (light) |
| `--ll-term-ink` | `#111318` | Text inside key-term highlight |
| `--ll-term-rule` | `#C9A62E` | Underline fallback where fills are not wanted |
| `--ll-link` | `#0B5FA5` | Citation chips, inline links (6.0:1 on canvas) |
| `--ll-link-hover` | `#084A82` | Link hover |
| `--ll-link-visited` | `#5B3A8A` | Visited source links (optional) |
| `--ll-focus` | `#0B5FA5` | Focus-visible ring |
| `--ll-success` / `--ll-success-bg` / `--ll-success-border` | `#1F6B4A` / `#E7F3EC` / `#A9D3BC` | Correct answer, "Easy" rating, synced |
| `--ll-warning` / `--ll-warning-bg` / `--ll-warning-border` | `#8A5A00` / `#FFF3D6` / `#E8CC8A` | Offline pill, guest-sync banner, "Hard" rating |
| `--ll-danger` / `--ll-danger-bg` / `--ll-danger-border` | `#B42318` / `#FDECEA` / `#F0B5AE` | Errors, delete, "Again" rating, wrong answer |
| `--ll-overlay` | `rgba(17, 19, 24, 0.44)` | Dialog backdrop |
| `--ll-shadow-1` | `0 1px 2px rgba(17, 19, 24, 0.06)` | Cards (rest), active segment |
| `--ll-shadow-2` | `0 8px 24px rgba(17, 19, 24, 0.10)` | Popovers, dialogs, dropdowns only |

### 2.2 Dark — Drafting Charcoal

| Token | Hex | Use |
|---|---|---|
| `--ll-canvas` | `#141413` | Page background |
| `--ll-rail` | `#1C1B19` | Top bar, side rails, tab strips, skeleton base |
| `--ll-surface` | `#22211E` | Cards, dialogs, popovers, inputs on rails, active segments |
| `--ll-surface-2` | `#2A2824` | Hover rows, disabled fields, quiet wells |
| `--ll-border` | `#36332D` | 1px structural borders (default) |
| `--ll-border-strong` | `#4D4940` | Hover borders |
| `--ll-ink` | `#F2EFE9` | Headings, prose, primary text |
| `--ll-ink-2` | `#C9C5BC` | Secondary text, labels |
| `--ll-ink-3` | `#9C978C` | Meta, placeholders (5.3:1 on surface) |
| `--ll-ink-inverse` | `#141413` | Text on bone fills |
| `--ll-primary` | `#F2EFE9` | Primary button (bone fill) |
| `--ll-primary-hover` | `#FFFFFF` | Primary hover |
| `--ll-primary-active` | `#DAD5CB` | Primary pressed |
| `--ll-on-primary` | `#141413` | Text/icon on primary |
| `--ll-primary-soft` | `#2E2C27` | Ghost hover, selected row tint, active segment tint |
| `--ll-term-bg` | `rgba(255, 216, 77, 0.14)` | Soft gold wash only (never behind large serif display type) |
| `--ll-term-ink` | `#FFE58A` | Key-term text color (12.4:1 on surface) |
| `--ll-term-rule` | `rgba(255, 216, 77, 0.6)` | 1.5px underline under key terms |
| `--ll-link` | `#6EB3EB` | Citation chips, inline links (8.6:1 on canvas) |
| `--ll-link-hover` | `#93C7F2` | Link hover |
| `--ll-link-visited` | `#C3A6F0` | Visited source links (optional) |
| `--ll-focus` | `#6EB3EB` | Focus-visible ring |
| `--ll-success` / `--ll-success-bg` / `--ll-success-border` | `#7DD3A0` / `#1C2E24` / `#2F5A43` | Correct answer, "Easy" |
| `--ll-warning` / `--ll-warning-bg` / `--ll-warning-border` | `#FFD166` / `#33290F` / `#5C4A1C` | Offline pill, guest-sync banner, "Hard" |
| `--ll-danger` / `--ll-danger-bg` / `--ll-danger-border` | `#FF8A80` / `#351B18` / `#6B2E27` | Errors, delete, "Again", wrong answer |
| `--ll-overlay` | `rgba(0, 0, 0, 0.62)` | Dialog backdrop |
| `--ll-shadow-1` | `0 1px 2px rgba(0, 0, 0, 0.40)` | Cards (rest) |
| `--ll-shadow-2` | `0 12px 32px rgba(0, 0, 0, 0.55)` | Popovers, dialogs, dropdowns only |

### 2.3 CSS variables (paste into `app/globals.css`)

```css
:root {
  color-scheme: light;
  --ll-canvas: #FCFBF7;
  --ll-rail: #F4F2EB;
  --ll-surface: #FFFFFF;
  --ll-surface-2: #F8F6F0;
  --ll-border: #DAD6C8;
  --ll-border-strong: #B9B4A3;
  --ll-ink: #111318;
  --ll-ink-2: #3F4450;
  --ll-ink-3: #6A6E78;
  --ll-ink-inverse: #FCFBF7;
  --ll-primary: #14213D;
  --ll-primary-hover: #1E3057;
  --ll-primary-active: #0D172B;
  --ll-on-primary: #FCFBF7;
  --ll-primary-soft: #E9ECF3;
  --ll-term-bg: #FFD84D;
  --ll-term-ink: #111318;
  --ll-term-rule: #C9A62E;
  --ll-link: #0B5FA5;
  --ll-link-hover: #084A82;
  --ll-link-visited: #5B3A8A;
  --ll-focus: #0B5FA5;
  --ll-success: #1F6B4A;
  --ll-success-bg: #E7F3EC;
  --ll-success-border: #A9D3BC;
  --ll-warning: #8A5A00;
  --ll-warning-bg: #FFF3D6;
  --ll-warning-border: #E8CC8A;
  --ll-danger: #B42318;
  --ll-danger-bg: #FDECEA;
  --ll-danger-border: #F0B5AE;
  --ll-overlay: rgba(17, 19, 24, 0.44);
  --ll-shadow-1: 0 1px 2px rgba(17, 19, 24, 0.06);
  --ll-shadow-2: 0 8px 24px rgba(17, 19, 24, 0.10);
}

.dark {
  color-scheme: dark;
  --ll-canvas: #141413;
  --ll-rail: #1C1B19;
  --ll-surface: #22211E;
  --ll-surface-2: #2A2824;
  --ll-border: #36332D;
  --ll-border-strong: #4D4940;
  --ll-ink: #F2EFE9;
  --ll-ink-2: #C9C5BC;
  --ll-ink-3: #9C978C;
  --ll-ink-inverse: #141413;
  --ll-primary: #F2EFE9;
  --ll-primary-hover: #FFFFFF;
  --ll-primary-active: #DAD5CB;
  --ll-on-primary: #141413;
  --ll-primary-soft: #2E2C27;
  --ll-term-bg: rgba(255, 216, 77, 0.14);
  --ll-term-ink: #FFE58A;
  --ll-term-rule: rgba(255, 216, 77, 0.6);
  --ll-link: #6EB3EB;
  --ll-link-hover: #93C7F2;
  --ll-link-visited: #C3A6F0;
  --ll-focus: #6EB3EB;
  --ll-success: #7DD3A0;
  --ll-success-bg: #1C2E24;
  --ll-success-border: #2F5A43;
  --ll-warning: #FFD166;
  --ll-warning-bg: #33290F;
  --ll-warning-border: #5C4A1C;
  --ll-danger: #FF8A80;
  --ll-danger-bg: #351B18;
  --ll-danger-border: #6B2E27;
  --ll-overlay: rgba(0, 0, 0, 0.62);
  --ll-shadow-1: 0 1px 2px rgba(0, 0, 0, 0.40);
  --ll-shadow-2: 0 12px 32px rgba(0, 0, 0, 0.55);
}
```

### 2.4 Key-term highlight rules (fixes dark-mode mud)

- **Light:** `<mark class="ll-mark">` uses `background: var(--ll-term-bg); color: var(--ll-term-ink);` with `padding: 0 0.12em; border-radius: 2px;`.
- **Dark:** never fill large serif display text with gold. In dark mode:
  - Body prose and UI labels: `background: var(--ll-term-bg); color: var(--ll-term-ink); text-decoration: underline; text-decoration-color: var(--ll-term-rule); text-decoration-thickness: 1.5px; text-underline-offset: 3px;`. **The text color must change to `--ll-term-ink`.**
  - Display headings (`text-hero`, `text-h1`, `text-h2`): fill is removed. Use `background: transparent; color: var(--ll-term-ink);` only.
- Highlight never covers more than 3 words. More than that is a subtitle, not a key term.

### 2.5 Contrast contract

- Body and UI text: ≥ 4.5:1. Large text (≥ 24px, or ≥ 19px bold): ≥ 3:1.
- `--ll-ink-3` is the floor for meaningful text. Never use it for body copy.
- Never use color alone to show state. Pair with an icon, label, or shape.
- Borders are decorative structure; do not rely on border contrast to meet text contrast.

---

## 3. Typography & Scale

### 3.1 Font pairing

| Role | Family | Weights loaded | Notes |
|---|---|---|---|
| Display & note prose | **Newsreader** (`--font-display`) | 400, 500, 600 + italic 400 | Variable, optical sizing on. Long-form reading voice. |
| Interface | **IBM Plex Sans** (`--font-ui`) | 400, 500, 600 | All chrome: buttons, tabs, labels, nav, forms. |
| Data & citations | **IBM Plex Mono** (`--font-mono`) | 400, 500 | `[N]` chips, source timestamps, file meta, quiz option keys, math fallback, code. |

Load via `next/font/google` in `layout.tsx` with `display: "swap"`. KaTeX keeps its own fonts.

```css
--font-display: "Newsreader", Georgia, "Times New Roman", serif;
--font-ui: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
--font-mono: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, monospace;
```

### 3.2 Scale

| Token | Family | Desktop (rem / px) | Mobile <768 (rem / px) | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|---|---|
| `text-hero` | Newsreader | `3.5rem` / 56 | `2.25rem` / 36 | 500 | 1.04 | `-0.02em` | Home headline only |
| `text-h1` | Newsreader | `2.5rem` / 40 | `2rem` / 32 | 500 | 1.08 | `-0.018em` | Notebook title on overview, signin title |
| `text-h2` | Newsreader | `1.75rem` / 28 | `1.5rem` / 24 | 500 | 1.15 | `-0.012em` | Section headings ("Your study notebooks") |
| `text-h3` | Newsreader | `1.25rem` / 20 | `1.1875rem` / 19 | 500 | 1.30 | `-0.005em` | Note subheads, card titles, dialog titles |
| `text-h4` | IBM Plex Sans | `0.9375rem` / 15 | `0.9375rem` / 15 | 600 | 1.35 | `0` | Widget headers, list group titles |
| `text-prose` | Newsreader | `1.1875rem` / 19 | `1.0625rem` / 17 | 400 | 1.65 | `0` | Notes body, long source excerpts |
| `text-ui` | IBM Plex Sans | `0.875rem` / 14 | `0.875rem` / 14 | 400 / 500 | 1.50 | `0` | Buttons, tabs, inputs, body UI |
| `text-ui-sm` | IBM Plex Sans | `0.8125rem` / 13 | `0.8125rem` / 13 | 400 / 500 | 1.45 | `0` | Helper text, rail rows, meta rows |
| `text-label` | IBM Plex Mono | `0.75rem` / 12 | `0.75rem` / 12 | 500 | 1.30 | `0.06em` | Uppercase section labels, badge text |
| `text-mono` | IBM Plex Mono | `0.8125rem` / 13 | `0.8125rem` / 13 | 400 / 500 | 1.50 | `0` | Citations, timestamps, code, counters |
| `text-caption` | IBM Plex Sans | `0.75rem` / 12 | `0.75rem` / 12 | 400 | 1.40 | `0.01em` | Footnotes, legal, file size |

Rules:

- Uppercase only for `text-label`. Add `text-transform: uppercase`.
- Max two weights per screen region. Titles 500, emphasis 600, never 700+.
- Email, URLs, code, and file names wrap with `overflow-wrap: anywhere`; never `word-break: break-all` on prose.
- `text-wrap: balance` on hero, h1, h2. `text-wrap: pretty` on prose paragraphs. No orphans of one word in headings.

### 3.3 `tabular-nums` rules

Set `font-variant-numeric: tabular-nums` on every number that changes in place or lines up in a column:

- Flashcard counter (`07 / 24`), SRS rating buttons, quiz score, quiz timer, progress percentages.
- Source timestamps and durations, file sizes, question counts, notebook counts.
- Any `text-mono` data cell, table column, or stat.
- Inputs of type `number`.

Do **not** apply tabular figures to Newsreader display headings or prose.

### 3.4 Note prose rules (`NotesStudio`)

- Column max-width `72ch` (~684px at 19px). Left-aligned, ragged right. `hyphens: manual`.
- Paragraph spacing `0.9em`. No first-line indent.
- Headings inside notes: `text-h3` Newsreader 500, top margin `1.8em`, bottom `0.5em`.
- Lists: `padding-left: 1.25em`; markers in `--ll-ink-3`.
- Blockquotes: 2px left border `--ll-border-strong`, padding-left `16px`, italic Newsreader, color `--ll-ink-2`.
- Inline code: IBM Plex Mono 0.875em, `--ll-surface-2` fill, 1px `--ll-border`, radius 4, padding `0.1em 0.35em`.
- KaTeX display math: centered block, horizontal scroll if wider than column, never clipped.
- Tables inside notes: `text-ui-sm`, header row `--ll-rail`, 1px borders, cells align numeric columns right with tabular-nums.
- Links in prose: `--ll-link`, underline with `text-underline-offset: 3px`; hover `--ll-link-hover`.

---

## 4. Layout Grid & Spatial Rhythm

### 4.1 Breakpoints

| Name | Min width | Layout |
|---|---|---|
| base | `375px` | Single column, bottom tab bar |
| `sm` | `640px` | Single column, wider gutters |
| `md` | `768px` | Single column, notebook grid 2-up |
| `lg` | `1024px` | **Desktop workbench unlocks.** StudioBar inline actions visible. Rail as collapsible column. Notebook grid 3-up. |
| `xl` | `1280px` | Rail 280px docked + tutor 400px docked |
| `2xl` | `1440px` | Home container centers at 1280px |

### 4.2 Spacing scale (4px base)

`4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64`. No arbitrary values outside this list. Gutter tokens: `--gutter-desktop: 24px`, `--gutter-mobile: 16px`.

### 4.3 Radius and elevation

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | `4px` | Chips, badges, inline code, small inputs |
| `--radius-md` | `6px` | Buttons, inputs, segmented control, select |
| `--radius-lg` | `8px` | Cards, popovers, quiz options |
| `--radius-xl` | `12px` | Flashcard, dialogs, tutor drawer edge (left side only) |
| `--radius-full` | `9999px` | Avatars, status dot only |

Elevation: `--ll-shadow-1` on cards and active segments. `--ll-shadow-2` on popovers, dropdowns, dialogs only. Never stack both on one element.

### 4.4 Z-index scale

| Layer | z |
|---|---|
| Content | 0 |
| Sidebar / rail | 20 |
| StudioBar / top bar | 30 |
| Tutor drawer | 40 |
| Popovers, menus, citation peek | 60 |
| Native `<dialog>` (top layer) | 70+ |
| Toasts | 80 |

### 4.5 Home — `/` (desktop `1440×900`)

- **Top bar:** `56px` fixed sticky, background `--ll-canvas` (solid, no blur), 1px bottom border `--ll-border`. Inner container 1280px, 24px side padding. Left: `BrandLogo` (24px mark + 15px/label wordmark). Right: `BackendStatusPill` when offline, theme toggle (36px icon button), `AuthAccountButton` (40px pill-less button, radius 6).
- **Container:** max-width `1280px`, side padding `24px` (`16px` mobile), 12-column grid, gap `24px` (`16px` mobile).
- **Hero section:** top padding `40px` (mobile `24px`), bottom padding `32px` (mobile `24px`).
  - Left block, columns 1–5: label `THE STUDY WORKBENCH`, `text-hero` headline, one `text-ui` dek (max 2 lines, `--ll-ink-2`), then quiet trust row: "No login needed · Works with YouTube, PDF, PPTX, DOCX, pasted notes".
  - Right block, columns 6–12: **Intake Blotter** `PaperCard` (max width 640px), with 3-tab `UnderlineTabs`: **Paste link**, **Upload file**, **Paste notes**. The active panel holds the input and the primary button **Generate notebook**. Below the tabs, a quiet secondary link: **Open sample notebook →** (one click, no login). Under the blotter, the stacked **Specimen** excerpt card (max width 640px, height ≤ 120px) shows a small highlighted source excerpt. It must not push the notebooks below the fold.
  - **Stack order below `1024px`:** headline → blotter → specimen → notebooks.
- **Fold budget at `1440×900`:** top bar 56 + hero ≤ 640 = notebooks heading top ≤ 712px. At least 140px of the first notebook card row must be visible without scrolling.
- **Your study notebooks:** section top margin `32px`. Header row: `text-h2` left; search input (240px) + sort select + count (`text-mono`, tabular-nums) right. Grid: `repeat(auto-fill, minmax(280px, 1fr))`, gap `16px`, max 3 columns in 1280px. Card: `PaperCard`, title `text-h3`, source meta `text-mono`, last-opened date, overflow `⋯` menu with **Delete** (opens confirm `<dialog>`). Empty state: one sentence + **Open sample notebook** button.
- **Guest-sync banner:** `--ll-warning-bg` card under the top bar, 1px `--ll-warning-border`, 13px, one action **Sign in to save**. Dismissible. Max height 44px.

### 4.6 Study workspace — `/study/[id]`

- **StudioBar:** `48px` sticky top 0, full width, background `--ll-surface` (solid), 1px bottom border, z 30. Padding inline `12px`. Left to right:
  1. Back icon button (36px) → home.
  2. Notebook title, `text-ui` 600, **truncation rule:** `max-width: clamp(12ch, 30vw, 44ch)`; `flex: 0 1 auto; min-width: 0;`; single line ellipsis. Never truncate below ~16 visible characters when free space exists, never wider than 44ch. Full title in `title` attribute and notebook details popover.
  3. `SegmentedControl` with 3 tabs: Notes · Flashcards · Quiz (writes `?tab=`).
  4. Spacer (`flex: 1`).
  5. Inline actions — **visible from `lg` (1024px) up, never hidden in overflow between 1024–1279px**: Format select (120px), Focus topic button (chip when active), Regenerate notes icon button with tooltip, Export menu button, Notebook details icon button, Tutor toggle button (pressed state when drawer open), theme toggle.
  6. Below `1024px`: keep title + a single overflow `⋯` icon button. All actions move into the overflow sheet. The tab switch stays visible.
- **Docked rail (`SourcesRail`):** width `280px` at `xl+` (`1280px`). Left, below StudioBar, height `calc(100dvh - 48px)`, sticky. Background `--ll-rail`, 1px right border. Collapsible to `0px` via a 32px toggle tab on the workspace edge; state saved in `localStorage`. At `1024–1279px` the rail defaults to collapsed and opens as a `280px` column over the canvas. Below `1024px` it is a left sheet (`320px`, overlay).
  - Rail header: label `SOURCES` + count + **Add** icon button. Rows: 36px minimum height, 8px padding, icon (FileText/Video/Link, 16px) + filename (`text-ui-sm`, `--ll-ink`, **2-line clamp with `overflow-wrap: anywhere`, never hard right-edge clipping**, full name in `title`) + meta line (`text-mono` 12px, `--ll-ink-3`, type + duration/size). Active row: `--ll-primary-soft` fill, 2px left bar `--ll-primary`. Hover: `--ll-surface-2`. Drag-and-drop zone highlights the whole rail with a 1px dashed `--ll-primary` inset border.
- **Workspace column:** centered in the space left of the tutor drawer. Content max-width `72ch` for notes prose (the tab content wrapper is max-width `760px` so cards and quizzes have air; prose inside caps at `72ch`). Padding: `32px 24px 96px` desktop; `20px 16px 96px` mobile (bottom padding clears the tab bar). Tab content never shifts horizontally when switching tabs.
- **Tutor drawer (`TutorChatDrawer`):** width `400px` right, fixed under StudioBar, height `calc(100dvh - 48px)`, background `--ll-surface`, 1px left border, z 40. At `1024–1279px` it overlays the workspace; below `1024px` it is a full-height sheet with 12px top corners. Contains: header (title "Tutor", General knowledge / Socratic switches, close), scrollable message list, composer pinned to bottom (textarea 44px min, 160px max, auto-grow).
- **Mobile `390px`:** StudioBar `48px`. One column, 16px side padding. Bottom tab bar `56px` + `env(safe-area-inset-bottom)`, 5 equal tabs: Notes · Cards · Quiz · Tutor · Sources. Icons 20px, labels 11px (`text-caption`, 500). Active tab: `--ll-ink` + 2px top indicator. Content bottom padding = `56px + 24px + safe-area`.
- **Keyboard shortcuts:** `?` opens shortcut sheet. In flashcards: `Space` flip, `←`/`→` previous/next, `1–4` rate. `Esc` closes popover → drawer → dialog in that order. `/` focuses search on Home. Shortcuts never fire while typing in an input, textarea, or contenteditable.

### 4.7 Sign-in — `/signin`

- Centered single column, `max-width: 440px`, top padding `clamp(48px, 12vh, 112px)`, background `--ll-canvas`.
- `PaperCard` padding `28px`; `text-h1` title; one `text-ui` line; Google OAuth button (primary, full width, 40px); 1px divider with "or" label; email + password fields; primary submit; secondary links: Magic link, Forgot password; guest-migration checkbox row (`text-ui-sm`); footer link back to home ("Continue as guest").
- All states inline. Errors sit directly under the field, not in a toast.

---

## 5. Component Blueprints & Interactive States

All components use `--ll-*` tokens. Focus-visible is global: `outline: 2px solid var(--ll-focus); outline-offset: 2px; border-radius` inherited from element. Never `outline: none` without a replacement ring.

### 5.1 Button (`ui/button.tsx`)

| Property | sm | md (default) | lg |
|---|---|---|---|
| Height | 32px | 36px | 40px |
| Padding inline | 12px | 16px | 20px |
| Font | IBM Plex Sans 500, 13px | 14px | 14px |
| Radius | 6px | 6px | 6px |
| Gap icon–label | 6px | 8px | 8px |
| Icon size | 14px | 16px | 16px |

Touch/mobile (`<768px`): all buttons min height `40px`; icon buttons `40×40px`.

| Variant | Rest | Hover | Active | Disabled |
|---|---|---|---|---|
| Primary | bg `--ll-primary`, text `--ll-on-primary` | bg `--ll-primary-hover` | bg `--ll-primary-active`, `translateY(1px)` | opacity 0.45, no pointer |
| Secondary | bg `--ll-surface`, 1px `--ll-border`, text `--ll-ink` | border `--ll-border-strong`, bg `--ll-surface-2` | bg `--ll-primary-soft` | opacity 0.45 |
| Ghost | transparent, text `--ll-ink-2` | bg `--ll-primary-soft`, text `--ll-ink` | bg `--ll-primary-soft` | opacity 0.45 |
| Danger | transparent or `--ll-surface`, text `--ll-danger`, 1px `--ll-danger-border` | bg `--ll-danger-bg` | bg `--ll-danger-bg`, `translateY(1px)` | opacity 0.45 |
| Danger solid (confirm delete only) | bg `--ll-danger`, text `#FFFFFF` (dark: text `#351B18`) | 8% darker / lighter | press | opacity 0.45 |
| Icon | 32/36/40px square, ghost base | bg `--ll-primary-soft` | press | opacity 0.45 |

- **Loading:** 14px spinner (1.5px stroke, `currentColor`) replaces the leading icon. Label stays. Width does not change. `aria-busy="true"`, `disabled`.
- **Pressed toggle** (e.g., Tutor, Socratic): `aria-pressed="true"` → bg `--ll-primary-soft`, text `--ll-ink`, 1px `--ll-border-strong`. No color-only signaling.
- **Transitions:** background-color, border-color, color `120ms`; transform `80ms`.

### 5.2 Inputs, textarea, select

- Height 36px (40px mobile). Radius 6px. Background `--ll-surface`. 1px `--ll-border`. Text `14px` `--ll-ink`. Placeholder `--ll-ink-3`.
- Padding inline 12px. Label above field: `text-label` (12px mono, uppercase, `--ll-ink-2`), margin-bottom 6px. Helper text below: 13px, `--ll-ink-3`, margin-top 6px.
- Hover: border `--ll-border-strong`. Focus: border `--ll-focus` + ring `0 0 0 3px color-mix(in srgb, var(--ll-focus) 22%, transparent)`. Error: border `--ll-danger`, helper text `--ll-danger` with `role="alert"`. Disabled: bg `--ll-surface-2`, text `--ll-ink-3`, opacity 1 (token change, not element opacity).
- Textarea (notes paste, tutor composer): min-height 96px (composer 44px), padding 12px, resize vertical (composer: none), line-height 1.5.
- Select: same box as input; 16px chevron right; menu uses popover surface, 8px radius, `--ll-shadow-2`, item height 32px, hover `--ll-primary-soft`, check icon on selected.

### 5.3 PaperCard

- Background `--ll-surface`, 1px `--ll-border`, radius 8px, padding 20px (16px mobile), shadow `--ll-shadow-1`.
- Clickable card hover: border `--ll-border-strong`, `translateY(-1px)`, shadow stays `--ll-shadow-1`. Transition `160ms`.
- Never nest a PaperCard inside a PaperCard. Use `--ll-surface-2` wells instead.
- No colored top-stripe decoration. Accent only through content (tag, status, citation).

### 5.4 Navigation

**UnderlineTabs** (Home blotter, note sections): height 40px; items inline, gap 20px; 14px IBM Plex Sans 500; inactive `--ll-ink-3`, hover `--ll-ink-2`; active `--ll-ink` with 2px bottom bar `--ll-primary`, bar slides via `layoutId` or transform `200ms`; focus ring inset 2px so it is not clipped.

**SegmentedControl** (StudyBar): container height 32px, padding 2px, bg `--ll-rail`, 1px `--ll-border`, radius 6px. Items 13px 500, padding inline 12px, radius 4px. Inactive `--ll-ink-2`. Active: bg `--ll-surface`, `--ll-shadow-1`, `--ll-ink`. Full keyboard support: arrow keys move, `Home`/`End`.

**Mobile tab bar:** described in 4.6.

### 5.5 CitationChip (`ui/citation-chip.tsx`) — collision-aware

- Trigger: mono 12px 500, text `--ll-link`, bg `color-mix(in srgb, var(--ll-link) 10%, transparent)`, padding `1px 6px`, radius 4px, vertical-align baseline, hit area ≥ 28px (pseudo-element expansion). Hover: bg 18%. Focus-visible ring. Opens on hover after `150ms` delay and stays while the pointer is in trigger or popover; click toggles and pins; `Esc` closes and returns focus.
- Popover: rendered in a **portal to `document.body`**, positioned from the trigger's `getBoundingClientRect()`. Width `min(320px, calc(100vw - 32px))`. Surface `--ll-surface`, 1px `--ll-border`, radius 8px, `--ll-shadow-2`, padding 14px, z 60.
- **Positioning algorithm (required):**
  1. Prefer below trigger, aligned to trigger left (`top = rect.bottom + 8`).
  2. If space below < popover height + 16 and space above is larger → place above (`top = rect.top - popoverHeight - 8`).
  3. If popover right edge would exceed `viewportWidth - 16` → align right edge to trigger right (`left = rect.right - popoverWidth`).
  4. If that still overflows left → clamp `left = 16`.
  5. Recompute on `resize` and on scroll of the notes pane while open.
- Content: source title (13px 500 `--ll-ink`, 2-line clamp), location line (mono 12px `--ll-ink-3`, e.g., `PDF p.12 · 00:14:32`), excerpt in Newsreader 16px / 1.55, max 6 lines with fade mask. Footer link: **Open source →** (ghost, 13px). Clicking it closes the popover, opens/expands the rail if collapsed, scrolls the source passage into view, and runs the `.ll-source-flash` sweep for `600ms`.
- Popover entrance: opacity 0→1, `translateY(-4px)`→0 (or `+4px` from below), `120ms` `--ease-standard`. Exit `80ms`.

### 5.6 NotesStudio

- Renders Markdown via `react-markdown` + `remark-gfm` + `remark-math` + `rehype-katex`. Terms wrapped in `<mark class="ll-mark">`; citations as `CitationChip`.
- Header row above prose: label `NOTES`, right side: **Copy** ghost icon button, **Export .md** secondary sm.
- Inline code split out with copy button on hover; no syntax colors beyond `--ll-ink` and `--ll-link`.
- Empty/regenerating state: 8–12 skeleton lines (widths 100%, 96%, 88%, 92%, 70% pattern), 12px tall, radius 4px, `--ll-rail`, shimmer.

### 5.7 FlashcardsStudio

- Card: max-width `640px`, width 100%, aspect-ratio `16 / 10`, radius 12px, bg `--ll-surface`, 1px `--ll-border`, `--ll-shadow-1`, padding `28px` (20px mobile). Centered in the workspace wrapper (this is the one place centering is allowed).
- Front: label `TERM` (top-left) + card index top-right (`text-mono`, tabular-nums, `--ll-ink-3`); term in Newsreader 32px (mobile 24px), centered vertically; hint line below (`text-ui-sm`, `--ll-ink-3`) if a hint exists.
- Back: label `ANSWER` + same index; answer Newsreader 22px / 1.5, left-aligned; hint if any; source citation chip.
- **Flip:** 3D `rotateY(180deg)` with `transform-style: preserve-3d`, `backface-visibility: hidden`, `perspective: 1600px` on the wrapper. Duration `420ms`, `--ease-standard`. Card click, `Space`, or the **Show answer** button flips. After flip, a **Rate your recall** row appears: 4 buttons — **Again** (danger outline), **Hard** (warning outline), **Good** (secondary), **Easy** (success outline) — with keys `1–4`. Rating advances with `180ms` slide-left + fade; counter updates; next card starts on front.
- Footer row: **Export Anki .csv** secondary sm, **Shuffle** ghost, progress text (`text-mono`, tabular-nums).
- Skeleton: same `16/10` box with two text bars.

### 5.8 QuizStudio

- Setup state: `PaperCard` with difficulty segmented control (Easy / Standard / Exam), question-count segmented control (5 / 10 / 15), primary **Start quiz**.
- Running state: 2px progress rule at top of the workspace (`--ll-rail` track, `--ll-primary` fill, `width` transition `240ms`). Question meta row: `QUESTION 3 OF 10` label + difficulty tag + score (tabular-nums). Question in Newsreader 22px / 1.4.
- Options: full-width, min-height 48px, radius 8px, 1px `--ll-border`, bg `--ll-surface`, padding `10px 14px`, gap 12px. Leading badge: 24px square, mono 12px, radius 4px, bg `--ll-rail`, key `A–D`. Hover: border `--ll-border-strong`, bg `--ll-surface-2`. Selected/checked: border `--ll-primary`, bg `--ll-primary-soft`. Correct: bg `--ll-success-bg`, border `--ll-success-border`, text `--ll-success`, badge filled `--ll-success`, check icon. Incorrect: bg `--ll-danger-bg`, border `--ll-danger-border`, text `--ll-danger`, X icon. Correct answer always shown after a wrong pick. Keyboard: `A–D` or `1–4` select; `Enter` submits; `N` next.
- Rationale block: reveals `180ms` after submit (height auto + opacity 0→1 + `translateY(4px)`→0). Label `WHY`, Newsreader 17px prose, with citation chips. Never modal.
- Result state: score in Newsreader 56px, `--ll-ink`; breakdown row; primary **Retry missed questions**, secondary **New quiz**.

### 5.9 TutorChatDrawer

- Message list padding 16px, gap 16px. User message: right-aligned bubble, bg `--ll-primary-soft`, radius 12px (4px on bottom-right), 14px UI. Tutor message: left-aligned, no bubble; Newsreader 17px / 1.6 rendered Markdown + KaTeX, `--ll-surface` background not needed; citation chips inline. Max message width 100%.
- Streaming: 2px vertical caret (`--ll-primary`) after the last character, `1s step-end` blink. Socratic switch on by default (asks guiding questions before giving the answer). General Knowledge switch off by default.
- Starter prompts: 2–3 chips (`text-ui-sm`, 1px border, radius 6px, bg `--ll-surface`, hover `--ll-surface-2`), aligned left under the empty-state line.
- Composer: sticky bottom, padding 12px, top 1px border, bg `--ll-surface`. Textarea auto-grows 44→160px. Send button 36px primary icon; disabled when empty or streaming; Enter sends, Shift+Enter newline.
- Error: inline row above composer, `--ll-danger` text 13px + **Retry** ghost.

### 5.10 Dialogs and sheets (`<dialog>`)

- Native `<dialog>` with `showModal()`, `::backdrop` = `--ll-overlay` (no blur). Focus trap native; `useDialogDismiss` handles Escape and focus restore.
- Panel: bg `--ll-surface`, 1px `--ll-border`, radius 12px, padding 24px (20px mobile), width `min(480px, calc(100vw - 32px))`, max-height `min(80dvh, 720px)`, overflow-y auto, `--ll-shadow-2`. Confirm dialog width 400px. Settings modal max-width 560px.
- Header: `text-h3` title + 36px close icon button. Body gap 16px. Footer: buttons right-aligned, gap 8px; destructive confirm keeps the destructive button on the right with the specific verb (**Delete notebook**), cancel on the left.
- Mobile (`<640px`): dialogs become bottom sheets anchored to the bottom, full width, radius 12px top corners, padding 20px + safe-area, slide-up `240ms`.
- Entrance: opacity 0→1 + `scale(0.98)`→1 (sheets: `translateY(16px)`→0), `180ms` `--ease-out`. Exit `120ms` `--ease-in`.

### 5.11 Popovers, menus, and select dropdowns

- Surface `--ll-surface`, 1px `--ll-border`, radius 8px, `--ll-shadow-2`, padding 6px (menus), z 60. Same collision rules as 5.5 (flip vertical, clamp to 16px viewport margin). Rendered in a portal.
- Menu item: height 32px, padding `0 10px`, radius 4px, 13px UI `--ll-ink`, leading 16px icon `--ll-ink-2`. Hover/focus: bg `--ll-primary-soft`. Destructive item: text `--ll-danger`. Separator: 1px `--ll-border`, margin 6px 0.

### 5.12 Status, banners, toasts, skeletons

- **BackendStatusPill:** `--ll-warning-bg`, 1px `--ll-warning-border`, text `--ll-warning`, mono 12px, height 24px, padding inline 8px, radius 4px, dot 6px + label "Offline sample". Only shown when the backend is unreachable.
- **Toast:** bottom center, 32px above the mobile tab bar (16px on desktop), bg `--ll-ink`, text `--ll-ink-inverse`, 13px UI, radius 6px, padding `10px 14px`, `--ll-shadow-2`, max-width 420px. Auto-dismiss 4s; pause on hover/focus. One optional action in underline weight 600.
- **Skeleton (`.ll-skeleton`):** base `--ll-rail`, radius 4px, moving highlight `linear-gradient(90deg, transparent, color-mix(in srgb, var(--ll-ink) 6%, transparent), transparent)` sweeping `200%` over `1.4s` infinite; dark uses 8% `--ll-ink`. Shapes must match final layout: ProseLine (12px tall), CardBlock (radius 8), RailRow (32px tall), FlashcardBox (16/10). `aria-hidden="true"`; container gets `aria-busy="true"`.
- **Server shells:** `/`, `/study/[id]`, `/signin` render their top bar, headings, and static frame from the server. Suspense boundaries wrap only the data-dependent region with matching skeletons. No full-page spinner on any route.

### 5.13 Highlight sweep and source flash

- `.ll-mark` uses the rules in 2.4. Optional one-time reveal: background-size sweep `0% → 100%` in `600ms` when a note first loads, then stops.
- `.ll-source-flash`: on the source passage, background `--ll-term-bg`, fades to transparent over `600ms` with `--ease-out`. In dark mode, flash uses `rgba(255,216,77,0.18)` only (no text color change in the rail excerpt; it is body text, so use `--ll-term-ink` while flashing).

---

## 6. Motion & Micro-Interactions

### 6.1 Tokens

```css
:root {
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --dur-1: 80ms;    /* exit, press */
  --dur-2: 120ms;   /* hover, focus, popover in */
  --dur-3: 180ms;   /* reveal, dialog in, card advance */
  --dur-4: 240ms;   /* tab bar, progress, sheet in */
  --dur-5: 420ms;   /* flashcard flip */
  --dur-6: 600ms;   /* highlight sweep, source flash */
}
```

### 6.2 Rules

- Animate only `transform`, `opacity`, `color`, `background-color`, `border-color`, `box-shadow`, and `clip-path`. Never animate `height`, `width`, `top`, or `left` except: progress rule width, drawer `transform`, and popover position (position is set once, not tweened).
- Hover effects finish in `120ms`. Nothing bounces. No spring overshoot on UI chrome. Framer Motion springs allowed only on drawer and sheet `transform` (`stiffness 420, damping 40`).
- Exit is always faster than enter (`80–120ms`).
- Motion must explain change: a card flips because it reveals an answer; a citation peek appears near its trigger; a source flashes when evidence is located. No decorative looping motion except loading shimmer and the streaming caret.

### 6.3 Signature micro-interactions

1. **Citation Peek → Source Flash.** Hovering `[3]` opens a 120ms collision-aware popover with the exact passage. **Open source →** expands the rail, scrolls to the passage, and runs a 600ms gold sweep. This is the brand gesture: claim → evidence in one move.
2. **Index Card Flip + Recall Rate.** The card turns in 420ms around Y, the answer appears, and the four rating keys (`1–4`) slide the next card in at 180ms. The counter uses tabular-nums so it never jitters.
3. **Intake Blotter → Specimen → Notebook.** Typing or pasting in the blotter enables **Generate notebook**; on submit, the specimen card shows a writing skeleton (3 lines, 600ms stagger), then the new notebook card enters the Home grid with a 180ms fade + 4px rise. On the study page, tabs switch with a 200ms sliding underline and zero layout shift.

### 6.4 Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- With reduced motion: no 3D flip (crossfade front/back in `120ms`), no shimmer (static `--ll-rail`), no caret blink (solid caret), no slide on card advance (instant swap), dialogs appear without scale.

---

## 7. Accessibility Contract

- WCAG 2.2 AA minimum: text 4.5:1, large text and UI component boundaries 3:1.
- Visible `:focus-visible` on every interactive element. Focus ring `2px` `--ll-focus`, offset `2px`; inset when the element is clipped by an overflow container.
- Hit targets: 36px desktop minimum, 44px on touch (`<768px`). Expand small targets (citation chips, close buttons, overflow dots) with a pseudo-element to 44px.
- Semantic HTML first: `<header>`, `<nav>`, `<main>`, `<aside>`, `<button>`, `<dialog>`, `<details>`. Use ARIA only to fill gaps (`aria-pressed`, `aria-busy`, `aria-current`, `aria-live="polite"` for toasts and streaming status).
- Headings in order: one `<h1>` per route (Home headline, notebook title on study overview, signin title).
- Flashcard announce: `aria-live="polite"` region reads "Answer shown" after flip. Quiz result reads score once.
- Images: none decorative beyond the brand mark; every icon-only button has an `aria-label`.
- Color is never the only signal: correct/incorrect add icons and text; offline pill adds a dot and label; active tabs add a bar and weight.

---

## 8. Redesign Fix Register (acceptance checks)

| # | Defect in current build | Required change | Pass check |
|---|---|---|---|
| F1a | StudioBar title cuts at `max-w-[28ch]` with empty bar space | Title `max-width: clamp(12ch, 30vw, 44ch)`, `flex: 0 1 auto; min-width: 0`, full title in tooltip | At 1440px a 36-character title shows in full; a 60-character title shows ≥ 30 characters |
| F1b | Format, Focus, Regenerate, Export hidden under `xl` (1280px) | Inline actions shown from `lg` (1024px); overflow `⋯` only below 1024px | At 1024px and 1279px all four actions are clickable without opening a menu |
| F1c | Rail filenames clip at right edge | 2-line clamp + `overflow-wrap: anywhere`, full name in `title` | `Lecture_08_Transformer_Slides.pptx` is fully readable in the 280px rail |
| F2a | Dark `--ll-term-bg` gold wash under bone serif text reads olive-brown | Dark highlight uses `--ll-term-ink: #FFE58A` text color + underline; display headings get no fill | Every key term in dark mode has ≥ 7:1 contrast against its background |
| F2b | Citation popover fixed at left, overflows right edge | Portal + collision flip/clamp algorithm in 5.5 | A citation at the right edge of the notes column opens fully inside the viewport at 390px and 1024px |
| F3a | Home hero pushes notebooks to a ~80px peek at 1440×900 | Hero pad 40/32, specimen capped at 120px, notebook header top ≤ 712px | At 1440×900, ≥ 140px of the first notebook row is visible without scroll |
| F3b | All primary routes are client-only with spinners | Server-render shell + route-level Suspense skeletons matching layout | View source of `/` shows top bar, `<h1>`, and notebooks section; initial load shows no centered spinner |

---

*End of DESIGN.md. Every new component must map to a token or blueprint above. If it needs a new token, add it here first.*
````
