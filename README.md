# Learnloop — AI Notes, Flashcards & Quizzes from YouTube, PDFs & Slides

> **Hack2skill × PromptWars — Problem Statement 2: AI-Powered Smart Study Assistant**

Learnloop transforms fragmented educational content—YouTube lectures, PDFs, PowerPoint decks (`.pptx`), Word documents (`.docx`), and raw study notes—into a multi-source **Obsidian Academic Studio** powered by hybrid `pgvector` + full-text RAG retrieval, structured citation-backed notes, Active Recall 3D flashcards with mastery tracking, diagnostic MCQ quizzes with per-option rationales, and a strict-grounded streaming AI Study Tutor.

---

## Architecture Overview

- **Frontend (`frontend/`)**: Next.js (App Router, TypeScript, Tailwind CSS) configured for both **Cloudflare Workers (`vinext` + `cf`)** and **Vercel**, combining **Google Stitch** screen layouts & `DESIGN.md` tokens with **Vengeance UI** & Framer Motion micro-interactions.
- **Backend (`backend/`)**: Python **FastAPI** (`uv`-managed) ready for **Google Cloud Run** (`Dockerfile` / `cloudbuild.yaml`) or **Render** with CORS enabled for `localhost`, `*.workers.dev`, `*.pages.dev`, and `*.vercel.app`, running a lightweight ingestion cascade (`youtube-transcript-api` + `yt-dlp` fallback, `pymupdf` + Gemini Multimodal OCR fallback, `python-pptx`, `python-docx`) and a **LiteLLM** multi-provider router (`Gemini 2.5 Flash` primary -> `Groq Llama 3.3 70B` -> `OpenAI gpt-4o-mini`) with Pydantic repair loops.
- **Database & Auth (`supabase/`)**: **Supabase PostgreSQL + `pgvector`** (768-dim Gemini embeddings + `tsvector` Hybrid RRF retrieval) + **Supabase Auth** paired with a zero-barrier **Guest Studio & Pre-Seeded Demo Workspace**.
- **Prompt Registry (`prompts/`)**: Versioned Markdown prompt specs (`v1.0.0`), XML `<source_corpus>` anti-injection fences, and automated `pytest` regression tests.

---

## Quick Local Setup

### 1. Supabase Database
Run [001_init_learnloop.sql](supabase/migrations/001_init_learnloop.sql), [002_seed_demo_studyset.sql](supabase/migrations/002_seed_demo_studyset.sql), and [003_security_and_rls_hardening.sql](supabase/migrations/003_security_and_rls_hardening.sql) in your Supabase SQL Editor (or via Supabase MCP/CLI migrations). In **Supabase Auth -> URL Configuration**, include `http://localhost:3000/auth/callback` and your live Cloudflare Workers `/auth/callback` URL.

### 2. Backend (`FastAPI`)
```bash
cd backend
cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY (SUPABASE_JWT_SECRET optional for ES256 JWKS)
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

### 3. Frontend (`Next.js` / `vinext` on Cloudflare Workers)
```bash
cd frontend
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, CLOUDFLARE_ACCOUNT_ID
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Automated Quality Gates

```bash
# Backend & Prompt Tests
cd backend && uv run pytest tests/ -v
cd ../prompts && uv run --project ../backend pytest tests/test_prompts.py -v

# Frontend Typecheck, Lint, Unit Tests & Production Builds (Next.js + Cloudflare vinext)
cd ../frontend && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm run build:vinext
```

---

## Deployment & Hackathon Submission Checklist

- **1. Backend First on Google Cloud Run (`Dockerfile` / `cloudbuild.yaml`, Always Free `us-central1`):**
  ```powershell
  # Install Google Cloud CLI once if missing:
  winget install --exact --id Google.CloudSDK
  gcloud auth login
  gcloud config set project <YOUR_GCP_PROJECT_ID>

  # From repository root (builds ./Dockerfile with 1Gi memory, max 3 instances, SSE 300s timeout):
  gcloud run deploy learnloop-api `
    --source . `
    --region us-central1 `
    --allow-unauthenticated `
    --memory 1Gi `
    --cpu 1 `
    --min-instances 0 `
    --max-instances 3 `
    --concurrency 20 `
    --timeout 300 `
    --cpu-boost `
    --set-env-vars "APP_ENV=production,SUPABASE_URL=<YOUR_SUPABASE_URL>,SUPABASE_SERVICE_ROLE_KEY=<YOUR_SECRET_KEY>,GEMINI_API_KEY=<YOUR_GEMINI_KEY>"
  ```
- **Alternative Backend (Render):** Deploy from repository root (`./Dockerfile` or `pip install -r backend/requirements.txt` with start command `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`, see [render.yaml](backend/render.yaml)).
- **2. Frontend on Cloudflare Workers (`vinext` + `cf`):**
  ```powershell
  cd frontend
  pnpm exec cf auth login
  # Set production Cloud Run API & Workers site URLs before deploy:
  # $env:NEXT_PUBLIC_API_BASE_URL="https://learnloop-api-<hash>.us-central1.run.app"
  # $env:NEXT_PUBLIC_SITE_URL="https://learnloop-web.<your-subdomain>.workers.dev"
  pnpm run deploy:vinext
  ```
- **Alternative Frontend (Vercel):** Deploy `frontend/` to Vercel with `NEXT_PUBLIC_API_BASE_URL` pointing to your live Cloud Run / Render API URL.
- **GitHub Repository:** Complete monorepo (`frontend/`, `backend/`, `prompts/`, `supabase/`).
- **LinkedIn Showcase:** Project overview, problem solved, architecture stack, screenshots/demo video, and live links.
