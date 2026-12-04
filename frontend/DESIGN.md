# Learnloop — Design System Specification (`Obsidian Academic Studio`)

Derived directly from Google Stitch project `Learnloop — Obsidian Academic Studio` (`projects/16605099087121416632`, Design System `assets/3744779845275312911`) paired with Vengeance UI motion components.

## 1. Color Palette (Dark-First + Daylight Light Toggle)

| Semantic Role | Dark Mode (Default) | Light Mode (Toggle) | Usage |
| :--- | :--- | :--- | :--- |
| `surface-container-lowest` (Canvas) | `#0A0E17` | `#F8FAFC` | Main workspace background |
| `surface-container-low` (Sidebar/Rail) | `#181B25` / `#121826` | `#FFFFFF` | Sources Rail, AI Tutor Drawer, Input Card |
| `surface-container` (Card) | `#1C1F29` | `#F1F5F9` | Note formulas, Flashcard face, Chat bubbles |
| `surface-container-high` (Hover/Active) | `#262A34` | `#E2E8F0` | Active tabs, secondary buttons |
| `primary-container` / `primary` | `#6366F1` / `#C0C1FF` | `#4F46E5` | Primary AI actions, active tab underline |
| `secondary-container` / `secondary` | `#06B6D4` / `#4CD7F6` | `#0891B2` | Inline citations `[1]`, YouTube badges |
| `tertiary` (Mastery / Grounded) | `#10B981` / `#4EDEA3` | `#059669` | Ready pills, mastery meter, correct MCQs |
| `error` | `#FFB4AB` | `#DC2626` | Wrong option feedback, validation warnings |
| `outline-variant` | `#464554` / `#1E293B` | `#CBD5E1` | Hairline 1px borders |

## 2. Typography
- **Headlines & UI Body**: `Geist` (`next/font/google` `Geist`) — crisp editorial hierarchy (`tracking-tight` on headings, `leading-relaxed` on study notes).
- **Labels, Citations & Code**: `JetBrains Mono` (`next/font/google` `JetBrains_Mono`) — used on source locators (`Slide 4`, `04:10`), inline citation pills (`[1]`), mastery counters, and formulas.

## 3. Spatial Architecture
1. **Landing Studio (`/`)**:
   - Vengeance UI `AnimatedRays` + `SpotlightNavbar` / sticky top bar (`Theme Toggle`, `API Settings`, `Sign In` — zero login gate).
   - Center hero dropzone supporting **YouTube URL**, **Upload File (PDF / PPTX / DOCX)**, and **Paste Notes**, plus glowing CTA to launch the pre-seeded **Demo Study Set**.
   - 3-Column Bento Showcase (`GlowBorderCard`) + User/Guest Study Sets library grid.
2. **3-Pane NotebookLM Study Workspace (`/study/[id]`)**:
   - **Top Header**: Brand mark, Study Set title, live Render backend status dot (`AI Engine Ready` / `Waking Engine...`), Guest Sync / Auth pill, `Export Markdown`.
   - **Left Sources Rail (`280px` desktop, drawer/tab on mobile)**: Ingested source cards with type icons, token estimates, clickable citation highlight pulse, and `+ Add Source` modal.
   - **Center Study Canvas**: Tabbed switcher (`Notes` | `Flashcards` | `MCQ Quiz`).
   - **Right AI Tutor Drawer (`360px` desktop, tab on mobile)**: Grounding toggle (`Strict Grounding` vs `Allow General Knowledge` with `[Beyond Sources]` badge), `Socratic Tutor Mode` toggle, streaming SSE markdown chat with clickable `[N]` citations.
