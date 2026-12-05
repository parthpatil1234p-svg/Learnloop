# Learnloop — AI Notes, Flashcards & Quizzes from YouTube, PDFs & Slides

> **Hack2skill × PromptWars — Problem Statement 2: AI-Powered Smart Study Assistant**

Learnloop transforms fragmented educational content—YouTube lectures, PDFs, PowerPoint decks (`.pptx`), Word documents (`.docx`), subtitles (`.srt`/`.vtt`), and raw study notes—into a calm **Editorial Notebook Workspace** powered by hybrid `pgvector` + full-text RAG retrieval, citation-backed structured notes with `#FFD84D` highlights, Active Recall 3D flashcards with mastery tracking, diagnostic MCQ quizzes with per-option rationales, and a strict-grounded streaming AI Study Tutor.

---

## Live Deployment

| Component | Platform | Live Endpoint |
| :--- | :--- | :--- |
| **Frontend Web App** | Cloudflare Workers (`vinext` + `@vinext/cloudflare`) | https://learnloop-web.parth1404.workers.dev |
| **Backend API** | Render Web Service (`US Virginia/Oregon` region) | https://learnloop-jw9o.onrender.com (`GET` & `HEAD /health`) |
| **Anti-Sleep Keep-Alive** | Cloudflare Cron Worker (`*/10 * * * *`) + GitHub Actions backup (`*/12 * * * *`) | https://learnloop-keepalive.parth1404.workers.dev |

---

## Demo Videos

| Product Explainer (`60s · 1080p`) | Benchmark & Workflow Showcase (`35s · 1080p`) |
| :---: | :---: |
| [![Learnloop Product Explainer Preview](docs/assets/explainer-preview.png)](videos/learnloop-explainer/out/explainer.mp4) | [![Learnloop Benchmark & Workflow Showcase Preview](docs/assets/data-showcase-preview.png)](videos/learnloop-data-showcase/out/data-showcase.mp4) |
| **[▶ Watch Product Explainer (`explainer.mp4`)](videos/learnloop-explainer/out/explainer.mp4)** | **[▶ Watch Data & Workflow Showcase (`data-showcase.mp4`)](videos/learnloop-data-showcase/out/data-showcase.mp4)** |
| End-to-end walkthrough of multi-source intake, citation-linked notes, 3D flashcards, quiz, and grounded tutor (`26.6 MB`). | Illustrative study benchmark comparison (`32% → 88%` recall mastery, `68%` prep time saved, `100%` citation grounding) and workflow tour (`10.1 MB`). |

---

## Documentation Index

| Document | Scope |
| :--- | :--- |
| [System Architecture](docs/ARCHITECTURE.md) | Component topology, YouTube fallback pipeline, chunking, and hybrid RAG sequence diagrams |
| [API Reference](docs/API_REFERENCE.md) | Endpoints, auth/BYOK headers, `/api/backend` proxy rules, schemas, and SSE chat events |
| [Database Schema](docs/DATABASE_SCHEMA.md) | Supabase tables, `pgvector` HNSW + FTS GIN indexes, `match_study_chunks` RRF RPC, and RLS |
| [Deployment Runbook](docs/DEPLOYMENT_RUNBOOK.md) | Env vars, US-region requirements, Cloudflare/Render/Cloud Run deploys, and troubleshooting |
| [Development Guide](docs/DEVELOPMENT_GUIDE.md) | Repo tree, local setup, automated tests, CI checks, and codebase conventions |
| [Architecture Decisions (ADRs)](docs/ADR.md) | Technical rationale (`ADR-001`–`ADR-006`) for proxy, YouTube cascade, RRF, auth, UI, & hosting |
| [Security & Privacy](docs/SECURITY_AND_PRIVACY.md) | Prompt-injection `<source_corpus>` escaping, JWT/RLS isolation, SSRF guards, & quotas |
| [User Guide](docs/USER_GUIDE.md) | End-to-end walkthrough of intake, Notes, 3D Flashcards, Quiz, Tutor toggles, & BYOK |
| [Design System](frontend/DESIGN.md) | Editorial Notebook color palette, typography (`Newsreader` / `IBM Plex`), & Vengeance UI |
| [Prompt Registry](prompts/README.md) | Versioned prompt specs (`v1.0.0`), changelog ([CHANGELOG.md](prompts/CHANGELOG.md)), & eval rules |

---

## Architecture Overview

- **Frontend (`frontend/`)**: Next.js 15 App Router (TypeScript, Tailwind CSS v4) built for **Cloudflare Workers (`vinext`)** and Vercel:
  - **Editorial Notebook + Hybrid Vengeance UI ([DESIGN.md](frontend/DESIGN.md))**: Warm archival paper light mode (`#FCFBF7`) & warm drafting charcoal dark mode (`#141413`), strict 1px borders (`#DAD6C8` / `#36332D`), `Newsreader` headings + `IBM Plex Sans` (`16px` / `1.65`) + `IBM Plex Mono`, `~70ch` note measure, cobalt `[1]` citations, paired with `AnimatedRays`, `SpotlightNavbar`, `GlowBorderCard`, `RadialGlowButton`, and Framer Motion 3D flashcards.
  - **Same-Origin Edge API Proxy ([route.ts](frontend/src/app/api/backend/%5B...path%5D/route.ts), [api.ts](frontend/src/lib/api.ts))**: Routes deployed browser traffic through `/api/backend/*` on Cloudflare Workers to prevent cross-origin preflight drops and third-party network blocks, with `90s` request timeouts, transient `502`/`503`/`504` retries, and clear API error diagnostics.
  - **Authentication**: Dedicated `/signin` page, `/login` redirect, `/auth/callback` with open-redirect sanitization (`sanitizeRedirectPath`), Password / Sign Up / Magic Link / Google OAuth, guest-to-account notebook claiming (`claimGuestStudySets`), and live session Sign Out.
- **Backend (`backend/`)**: Python **FastAPI** (`uv`-managed, Docker/Render/Cloud Run ready) with CORS-safe exception wrapping (`_JsonExceptionMiddleware` in [main.py](backend/app/main.py)), `GET`/`HEAD /health` ([health.py](backend/app/routers/health.py)), and `slowapi` rate limits:
  - **Multi-Stage YouTube & Document Ingestion ([youtube.py](backend/app/services/ingestion/youtube.py), [documents.py](backend/app/services/ingestion/documents.py))**:
    1. Non-blocking `youtube-transcript-api` (`asyncio.wait_for(..., timeout=7.0)`) + `yt-dlp` subtitle fallback (both support optional `YOUTUBE_PROXY_URL`).
    2. YouTube oEmbed check (`fetch_youtube_oembed`) to resolve exact lecture titles and catch deleted/private URLs (`VIDEO_UNAVAILABLE`).
    3. **Free Gemini Video URL Fallback (`fallback_youtube_with_gemini`)**: Passes public YouTube URLs to `gemini-3.5-flash-lite` via `fileData.fileUri` (`fps: 0.05`, `MEDIA_RESOLUTION_LOW`) inside Google's network, bypassing cloud datacenter `IpBlocked` errors with zero paid proxy required.
    4. Guided **Paste Transcript / .SRT** fallback UI if a video is private, restricted, or has no key configured.
    5. Document parsers (`pymupdf` + Gemini multimodal OCR fallback under 50 chars/page, `python-pptx` slides + speaker notes, `python-docx`, and `.srt`/`.vtt`/`.txt`).
  - **LiteLLM Multi-Provider Router ([llm_router.py](backend/app/services/llm_router.py))**: Async failover (`gemini/gemini-3.5-flash-lite` primary → `groq/llama-3.3-70b-versatile` → `openai/gpt-4o-mini`), optional UI BYOK keys, 2-attempt Pydantic JSON validation repair, SSE chat streaming, and 768-dim Gemini embeddings with full-text search degradation.
- **Database & Auth (`supabase/`)**: **Supabase PostgreSQL + `pgvector`** (768-dim HNSW + `tsvector` GIN hybrid RRF retrieval via `match_study_chunks`), strict RLS policies, and a pre-seeded demo Study Set.
- **Prompt Registry (`prompts/`)**: Versioned Markdown prompt specs (`v1.0.0`, [prompts/README.md](prompts/README.md)), XML `<source_corpus>` anti-injection fences, and automated `pytest` regression tests.
- **Infrastructure & Anti-Sleep (`infra/`, `.github/workflows/`)**: [worker.js](infra/keepalive-worker/worker.js) Cloudflare Cron Worker (`*/10 * * * *`), [keepalive.yml](.github/workflows/keepalive.yml) GitHub Actions backup ping (`*/12 * * * *`), and [ci.yml](.github/workflows/ci.yml) automated CI gate.

---

## Quick Local Setup

### 1. Supabase Database
Run [001_init_learnloop.sql](supabase/migrations/001_init_learnloop.sql), [002_seed_demo_studyset.sql](supabase/migrations/002_seed_demo_studyset.sql), and [003_security_and_rls_hardening.sql](supabase/migrations/003_security_and_rls_hardening.sql) in your Supabase SQL Editor. In **Supabase Auth → URL Configuration**, allow `http://localhost:3000/auth/callback` and your live `/auth/callback` URL.

### 2. Backend (`FastAPI`)
```powershell
cd backend
cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY
# (SUPABASE_JWT_SECRET optional for ES256 JWKS; YOUTUBE_PROXY_URL optional)
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

### 3. Frontend (`Next.js` / `vinext`)
```powershell
cd frontend
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
# NEXT_PUBLIC_API_BASE_URL defaults to http://localhost:8000 for local dev
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Automated Quality Gates

```powershell
# Backend (23 tests) & Prompt (9 tests) suites
cd backend
uv run pytest tests/ -v
uv run pytest ../prompts/tests/test_prompts.py -v

# Frontend Typecheck, ESLint, Vitest (7 tests), Next.js build & Cloudflare vinext build
cd ..\frontend
pnpm typecheck; pnpm lint; pnpm test; pnpm build; pnpm run build:vinext
```

---

## Deployment & Region Notes

### 1. Backend (Render or Google Cloud Run — **Use a US Region**)
> **Important:** Google restricts free-tier Gemini Developer API calls (`400 FAILED_PRECONDITION: User location is not supported`) in EU/EEA and certain non-US regions. Always host the backend in a **US region** (**Oregon (`US West`)**, **Virginia (`US East`)**, **Ohio**, or Cloud Run **`us-central1`**) so both AI generation and the free Gemini YouTube fallback work automatically.

- **Render (Docker / Python, see [render.yaml](backend/render.yaml)):**
  - Connect repo (`Dockerfile` at repo root, or `rootDir: backend` with `pip install -r requirements.txt` & `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
  - Set `APP_ENV=production`, `FRONTEND_URL=https://learnloop-web.parth1404.workers.dev`, `CORS_ORIGIN_REGEX=^https://.*\.(vercel\.app|workers\.dev|pages\.dev)$`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `PRIMARY_LLM_MODEL=gemini/gemini-3.5-flash-lite`.
- **Google Cloud Run ([Dockerfile](Dockerfile) / [cloudbuild.yaml](cloudbuild.yaml), `us-central1`):**
  ```powershell
  gcloud config set project <YOUR_GCP_PROJECT_ID>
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
    --set-env-vars "APP_ENV=production,FRONTEND_URL=https://learnloop-web.parth1404.workers.dev,SUPABASE_URL=<YOUR_SUPABASE_URL>,SUPABASE_SERVICE_ROLE_KEY=<YOUR_SECRET_KEY>,GEMINI_API_KEY=<YOUR_GEMINI_KEY>"
  ```

### 2. Frontend on Cloudflare Workers (`vinext` + `cf`)
- Set Cloudflare Workers Build environment variables:
  - `NEXT_PUBLIC_API_BASE_URL` = your live US backend URL (e.g. `https://learnloop-jw9o.onrender.com`)
  - `NEXT_PUBLIC_SITE_URL` = `https://learnloop-web.parth1404.workers.dev`
  - `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Local CLI deploy alternative:
  ```powershell
  cd frontend
  pnpm exec cf auth login
  pnpm run deploy:vinext
  ```

### 3. Keep-Alive Anti-Sleep Worker (`infra/keepalive-worker/worker.js`)
- Deploy [worker.js](infra/keepalive-worker/worker.js) on Cloudflare Workers with Cron Trigger `*/10 * * * *` and plain-text binding `RENDER_HEALTH_URL` set to `<YOUR_BACKEND_URL>/health`.
- Backup cron runs automatically via [keepalive.yml](.github/workflows/keepalive.yml) (`*/12 * * * *`).
