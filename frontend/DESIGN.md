# Learnloop — Editorial Notebook Design System

Calm, textbook-inspired editorial workspace built around warm archival paper in light mode (`#FCFBF7`) and warm drafting charcoal in dark mode (`#141413`), using strict 1px surface separations, crisp `6-8px` corners, flat solid fills, zero shadows, and thin `1.5px` stroke icons.

## 1. Semantic Color Token Matrix

| Semantic Role | Light Mode (Default) | Dark Mode (Warm Charcoal) | Usage |
| :--- | :--- | :--- | :--- |
| `--surface-container-lowest` (`canvas`) | `#FCFBF7` | `#141413` | Main workspace & reading canvas |
| `--surface-container-low` (`rail`) | `#F4F2EB` | `#1C1B19` | Left Sources rail, right AI Tutor drawer, secondary shelves |
| `--surface-container` (`card`) | `#FFFFFF` | `#22211E` | Notebook sheets, index flashcards, quiz rows, inputs, modals |
| `--surface-container-high` (`hover`) | `#EDEAE0` | `#2C2A26` | Hover rows, inactive controls |
| `--surface-container-highest` | `#E4E0D3` | `#36332E` | Pressed controls, disabled button background |
| `--outline-variant` (`border`) | `#DAD6C8` | `#36332D` | Mandatory 1px hairline border separating surfaces |
| `--on-surface` (`ink`) | `#111318` | `#F2EFE9` | Primary headings & reading body |
| `--on-surface-variant` (`muted ink`) | `#5B5F6B` | `#A5A095` | Captions, metadata, placeholders |
| `--primary` / `--primary-container` | `#14213D` | `#F2EFE9` | Primary action buttons & active workspace tabs |
| `--on-primary` | `#FFFFFF` | `#141413` | Foreground text on primary buttons & active tabs |
| `--highlight` (`highlight-ink`) | `#FFD84D` (`#111318`) | `#FFD84D` (`#111318`) | Marker highlight on key terms in notes & flashcard top rule |
| `--secondary` (`citation` badge) | `#0B5FA5` | `#6EB3EB` | Cobalt inline `[1]` citation chips (`#0B5FA5` fill w/ `#FFFFFF` text) & source badges |
| `--tertiary` (`success`) | `#2F7D4F` | `#6BC28C` | Correct MCQs & Ready badges (always paired with check icon + label) |
| `--warning` | `#B7791F` | `#E2A94B` | Missing source gaps, transcript prompts, Hard card rating |
| `--error` | `#C0392B` | `#E8766B` | Wrong MCQs (paired with cross icon + text), Again rating |
| `--focus-ring` | `#0B5FA5` | `#6EB3EB` | 2px keyboard focus outline |

## 2. Typography & Measure Standards
- **Headings**: `Newsreader` (serif) via `next/font/google`
- **Body & UI**: `IBM Plex Sans` (`16px` body size, `1.65` line height)
- **Code, Citations, Metadata & Formulas**: `IBM Plex Mono`
- **Reading Measure**: Note sheets constrained to `~70ch` (`max-w-[70ch]`) for textbook readability.

## 3. Hybrid Vengeance UI Layer & Structural Invariants
- **Vengeance UI Showcase Components (`frontend/src/components/ui/`)**: `AnimatedRays` wraps the workbench desk, `AuroraHero` (`aurora-hero.json`) provides the fluted-glass ambient backdrop on the `/study/[id]` workspace canvas, `SpotlightNavbar` drives the sticky header section switcher, `GlowBorderCard` frames the intake card and 3-column 3D/notebook specimens, `RadialGlowButton` powers the dark obsidian sample-notebook CTA, and `GenerateButton` powers the interactive cobalt/gold note-synthesis action (`prefers-reduced-motion` guarded).
- **Notebook Integrity**: Maximum corner radius `6–8px` across cards and inputs, light `#FCFBF7` / dark warm charcoal `#141413` surfaces, thin `1.5px` stroke Lucide icons, `#FFD84D` highlights, `#0B5FA5` `[1]` citation chips, physical 3D index flashcards, and icon + text feedback (`Correct` / `Incorrect`) on quiz rows.
