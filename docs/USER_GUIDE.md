# Learnloop User Guide (Students & Reviewers)

Learnloop helps you turn lecture videos, slides, textbooks, and notes into a structured study workspace without mandatory account signup.

---

## 1. Starting a Study Set (Home Workbench)

On the Home page (`https://learnloop-web.parth1404.workers.dev`), choose one of three intake tabs:
1. **YouTube URL**: Paste any public YouTube link (`youtube.com/watch?v=...`, `youtu.be/...`, `/shorts/...`, `/live/...`) and click **Build Study Set**.
   - Public lectures extract captions or fall back automatically to Gemini multimodal transcription.
   - If a link is private/unavailable or restricted, Learnloop opens the notebook with a **Paste Transcript / .SRT** button so you can paste the YouTube transcript or upload a `.srt`/`.vtt` file.
2. **Upload File**: Select `.pdf`, `.pptx`, `.docx`, `.txt`, `.md`, `.srt`, or `.vtt` (up to `15 MB`). Scanned PDFs automatically trigger page-by-page OCR under `10 MB`.
3. **Paste Notes**: Give your snippet an optional topic title, paste at least 30 characters, and click **Build Study Set**.
- **Sample Notebook**: Click **Open Sample Notebook** anytime to explore the pre-seeded *Transformer Architecture & Self-Attention* notebook.
- **Managing Notebooks**: Under **Your Study Notebooks** on Home, click the trash icon on any personal or guest notebook (non-demo) and confirm **Confirm Delete** to permanently remove that Study Set and its sources.

---

## 2. Inside the 3-Pane Notebook Workspace

- **Left Rail (`Sources`)**: Displays indexed source cards (`YOUTUBE`, `PDF`, `PPTX`, `DOCX`, `TEXT`), token estimates, and status badges (`Ready` / `Transcript Needed` / `Failed`). Click **Add Study Source** at the bottom to combine up to **8 sources** inside one notebook, or click the trash icon on hover to remove one. Clicking any citation chip highlights its source card.
- **Notes Tab**:
  - Choose from 4 study formats: **Executive Summary**, **Structured Outline**, **Key Concepts**, or **ELI5 Cheat Sheet**, with an optional **Focus topic** filter.
  - Key terms are marked with warm yellow highlights (`#FFD84D`), formulas render in monospace (`IBM Plex Mono`), and clickable cobalt `[1]` chips link straight to source timestamps, slide numbers, or PDF pages.
  - Click **Export .MD** to download your study notes as Markdown.
- **Flashcards Tab**:
  - Generate **8**, **12**, or **16** Active Recall index cards.
  - **Keyboard Shortcuts**: `Space` flips the card, `ArrowLeft` / `ArrowRight` navigates cards, and **`1` / `2` / `3` / `4`** rate **Again / Hard / Good / Easy** (persisted per Study Set).
  - Click **Reveal Hint** on the front rule or **Export Anki .CSV** (`Front,Back,Tags`) for Anki import.
- **Quiz Tab**:
  - Choose **5 / 10 / 15** questions and **Easy / Medium / Hard** difficulty.
  - Submit answers to get paired check/cross icon + text (`Correct` / `Incorrect`) feedback, per-option rationales explaining why each distractor is wrong, clickable citations, and missed-question retry.
- **Right Drawer (`AI Study Tutor`)**:
  - Defaults to **Strict Grounded** mode (answers solely from your uploaded sources).
  - Toggle **Allow General Knowledge** to allow external context labeled `[Beyond Sources]`, or enable **Socratic Tutor Mode** for step-by-step guiding questions instead of direct answers.

---

## 3. Themes, BYOK Keys & Account Sync

- **Theme Toggle**: Switch between Light Notebook (`#FCFBF7`) and Warm Charcoal Dark Mode (`#141413`) from the header Moon/Sun button.
- **Settings (BYOK)**: Open the gear icon to optionally supply your own **Google Gemini**, **Groq**, or **OpenAI** API key (`localStorage`-only, with Show/Hide toggle).
- **Accounts & Guest Claim**: Start studying immediately as a Guest; whenever you click **Sign In** (Password, Create Account, Magic Link, or Google OAuth), your guest Study Sets automatically migrate into your signed-in account.
