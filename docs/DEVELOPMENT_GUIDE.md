# Learnloop Development & Testing Guide

This guide covers local developer environment setup, repository layout, test suites, code graph tooling, and conventions across Python, TypeScript, and Prompts.

---

## 1. Repository Map

```text
.
├── backend/
│   ├── app/
│   │   ├── core/            # config.py, auth.py, prompts.py, schemas.py
│   │   ├── routers/         # health.py, study_sets.py, sources.py, generate.py, chat.py
│   │   ├── services/        # db.py, llm_router.py, rag.py, study_store.py
│   │   │   └── ingestion/   # youtube.py, documents.py, chunker.py
│   │   └── main.py          # FastAPI app, slowapi limiter, _JsonExceptionMiddleware, CORS
│   ├── tests/               # test_api_contracts.py, test_ingestion.py, test_llm_router.py
│   ├── pyproject.toml       # uv dependencies & pytest config (asyncio_mode = "auto")
│   ├── requirements.txt     # Pinned Render/Docker runtime deps
│   └── render.yaml          # Render deployment spec
├── frontend/
│   ├── src/
│   │   ├── app/             # page.tsx, signin/, login/, auth/callback/, study/[id]/, api/backend/[...path]/
│   │   ├── components/
│   │   │   ├── ui/          # AnimatedRays, GlowBorderCard, RadialGlowButton, SpotlightNavbar
│   │   │   └── workspace/   # SourcesRail, NotesStudio, FlashcardsStudio, QuizStudio, TutorChatDrawer, Auth*
│   │   ├── hooks/           # useDialogDismiss.ts
│   │   └── lib/             # api.ts, authRedirect.ts, demoFallback.ts, env.ts, export.ts, highlight.ts
│   ├── tests/               # apiError.test.ts, authRedirect.test.ts, export.test.ts, highlight.test.ts
│   ├── DESIGN.md            # Editorial Notebook + Hybrid Vengeance UI design tokens
│   └── cloudflare.config.ts # Cloudflare Workers (`vinext`) entry & observability config
├── prompts/
│   ├── *_v1.md              # Versioned system prompts (`v1.0.0`)
│   ├── tests/test_prompts.py
│   ├── README.md & CHANGELOG.md
├── supabase/migrations/     # 001_init, 002_seed_demo_studyset, 003_security_and_rls_hardening
├── infra/keepalive-worker/  # Cloudflare Cron Worker (`worker.js`)
├── docs/                    # Architecture, API, DB, Deployment, ADR, Security, Dev & User docs
└── .github/workflows/       # ci.yml & keepalive.yml
```

---

## 2. Local Development Workflow

### Backend (`uv` + FastAPI)
```powershell
cd backend
cp .env.example .env
# Populate SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

### Frontend (`pnpm` + Next.js / `vinext`)
```powershell
cd frontend
cp .env.example .env.local
# Populate NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
pnpm install
pnpm dev
```
- `pnpm dev`: Runs standard Next.js 15 development server (`--turbopack`) on `http://localhost:3000`.
- `pnpm run dev:vinext` / `pnpm run build:vinext`: Builds and previews the Cloudflare Workers `vinext` bundle (`.cloudflare/output/v1/workers/default/`).

---

## 3. Running Verification & Quality Gates

Always run all three verification suites before pushing:

```powershell
# 1. Backend unit & API contract suite (23 tests)
cd backend
uv run pytest tests/ -v

# 2. Prompt engineering security & schema regression suite (9 tests)
uv run pytest ../prompts/tests/test_prompts.py -v

# 3. Frontend static analysis, unit tests (7 tests across 4 files), & dual builds
cd ..\frontend
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm run build:vinext
```

### Continuous Integration (`.github/workflows/ci.yml`)
Every push/PR to `main` or `master` runs `FastAPI & Prompt Regression Tests` (Python 3.12 + `uv`) and `Next.js Typecheck, Lint, Test & Build` (Node 22 + `pnpm` 10).

---

## 4. Coding Conventions & Context Graphs

- **Prompt Specs**: Never hardcode LLM system prompts inside Python. Add/update markdown specs in `prompts/`, update `prompts/CHANGELOG.md`, and verify with `prompts/tests/test_prompts.py`.
- **Network Safety**: Route all browser backend calls through helpers in `frontend/src/lib/api.ts` so remote origins use `/api/backend` with timeout/retry handling and local errors name `baseUrl`.
- **Windows Git Push Note**: When pushing from Windows PowerShell if `schannel` reports root cert errors, push with:
  ```powershell
  git -c http.sslBackend=openssl push origin main
  ```
- **Context Graphs**: Refresh local repository graphs after code changes via `graft build`.
