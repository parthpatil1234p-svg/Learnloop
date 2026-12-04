# Learnloop — Design System Specification (`Obsidian Academic Studio`)

Derived from Google Stitch project `Learnloop — Obsidian Academic Studio` (`projects/16605099087121416632`, Design System `assets/3744779845275312911`), refined with canonical dark/light semantic contrast tokens and 5-state Active Recall ratings.

## 1. Semantic Color Token Matrix

| Semantic Role | Dark Mode (Default) | Light Mode (Toggle) | Usage |
| :--- | :--- | :--- | :--- |
| `surface-container-lowest` (Canvas) | `#0A0E17` | `#F8FAFC` | Main workspace background |
| `surface-container-low` (Sidebar/Rail) | `#121826` | `#FFFFFF` | Sources Rail, AI Tutor Drawer, Input Card |
| `surface-container` (Card) | `#1A2133` | `#FFFFFF` + 1px `outline-variant` | Note formulas, Flashcard face, Chat bubbles |
| `surface-container-high` (Hover) | `#232B3F` | `#F1F5F9` | Hovered rows, tabs, secondary buttons |
| `surface-container-highest` (Active) | `#2D3750` | `#E2E8F0` | Active tab background, pressed buttons |
| `primary-container` (Fill) | `#4F46E5` | `#4F46E5` | Primary AI buttons, active tab fill (`on-primary` text) |
| `primary` (Text/Accent) | `#C0C1FF` | `#4F46E5` | Active tab underline, links, accent text |
| `on-primary` | `#FFFFFF` | `#FFFFFF` | Text/icons on `primary-container` |
| `secondary` | `#4CD7F6` | `#0E7490` | Inline citations `[1]`, YouTube badges |
| `secondary-container` (Tint) | `#06B6D4` at 15% | `#0891B2` at 12% | Citation chip / badge background |
| `tertiary` (Mastery / Grounded) | `#4EDEA3` | `#047857` | Ready pills, mastery meter, correct MCQs (always with check icon) |
| `tertiary-container` (Tint) | `#10B981` at 15% | `#059669` at 12% | Ready pill / correct-option background |
| `warning` | `#FBBF24` | `#B45309` | Low-confidence answers, "not found in your material", Hard rating |
| `error` | `#FFB4AB` | `#DC2626` | Wrong option feedback (always with cross icon), validation errors |
| `on-surface` (Text primary) | `#E2E8F0` | `#0F172A` | Headings, note body text |
| `on-surface-variant` (Text secondary) | `#94A3B8` | `#475569` | Captions, metadata, placeholders |
| `outline-variant` | `#1E293B` | `#CBD5E1` | Hairline 1px borders |
| `focus-ring` | `#818CF8` | `#4F46E5` | 2px keyboard focus outline |
| `disabled` | `#475569` | `#94A3B8` | Disabled text/icons |
| `scrim` | `#020617` at 60% | `#0F172A` at 40% | Drawer/modal overlay |

## 2. Mastery & Flashcard Rating State Matrix

| Mastery / Rating State | Token | Usage |
| :--- | :--- | :--- |
| **New** | `outline-variant` | Unseen flashcards |
| **Learning / Again** | `error` | Flashcard "Again", weak topics |
| **Hard** | `warning` | Flashcard "Hard" |
| **Good / Review** | `secondary` | Flashcard "Good", scheduled review |
| **Easy / Mastered** | `tertiary` | Flashcard "Easy", mastery meter full |

## 3. Typography & Accessibility Standards
- **Headlines & UI Body**: `Geist` (`next/font/google`)
- **Labels, Citations & Formulas**: `JetBrains Mono` (`next/font/google`)
- **Accessibility Invariants**:
  - Correct MCQ states and Ready badges always pair `tertiary` color with a check icon (`CheckCircle2`).
  - Incorrect MCQ states always pair `error` color with a cross icon (`XCircle`).
  - Keyboard navigation surfaces a `2px` `focus-ring` outline (`#818CF8` dark / `#4F46E5` light).
