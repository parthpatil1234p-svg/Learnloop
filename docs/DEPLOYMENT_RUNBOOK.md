# Learnloop Deployment & Operations Runbook

This runbook covers production environment setup, US-region hosting requirements, anti-sleep keep-alive monitoring, and incident diagnostics.

---

## 1. Environment Variables Matrix

### Backend (`backend/.env` / Render / Cloud Run)
| Variable | Default (`config.py`) | Purpose |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | Set to `production` in deployed instances. |
| `PORT` | `8000` (local) / `$PORT` (cloud) | Omit `PORT` when deploying on Render so Render injects its dynamic port (e.g., `10000`). |
| `FRONTEND_URL` | `http://localhost:3000` | Explicit allowed origin (`https://learnloop-web.parth1404.workers.dev`). |
| `CORS_ORIGIN_REGEX` | `^https://.*\.(vercel\.app\|workers\.dev\|pages\.dev)$` | Wildcard preview/production CORS origin regex. |
| `SUPABASE_URL` | `""` | Supabase project URL (`https://<ref>.supabase.co`). |
| `SUPABASE_SERVICE_ROLE_KEY` | `""` | Server-side Supabase secret key (required for DB writes & guest rows). |
| `SUPABASE_JWT_SECRET` | `""` | Optional legacy HS256 JWT secret (ES256/RS256 auto-verifies via JWKS). |
| `GEMINI_API_KEY` | `""` | Primary LLM, 768-dim embeddings, OCR fallback, & free YouTube fallback. |
| `GROQ_API_KEY` / `OPENAI_API_KEY` | `""` | Optional failover providers (`groq/llama-3.3-70b-versatile`, `openai/gpt-4o-mini`). |
| `PRIMARY_LLM_MODEL` | `gemini/gemini-3.5-flash-lite` | Primary LiteLLM synthesis & YouTube fallback model. |
| `YOUTUBE_PROXY_URL` | `""` | Optional rotating residential proxy URL passed to `YouTubeTranscriptApi` & `yt-dlp`. |
| `MAX_UPLOAD_MB` / `MAX_SOURCE_CHARS` / `MAX_SOURCES_PER_SET` | `15` / `120000` / `8` | Memory & quota guardrails. |

### Frontend (`frontend/.env.local` / Cloudflare Workers Builds / Vercel)
| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Backend base URL (`https://learnloop-jw9o.onrender.com` in prod; defaults to `http://localhost:8000` locally if unset). |
| `NEXT_PUBLIC_SITE_URL` | Canonical web origin (`https://learnloop-web.parth1404.workers.dev`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon/publishable key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` also supported). |
| `CLOUDFLARE_ACCOUNT_ID` | Optional Cloudflare account ID for `pnpm run deploy:vinext`. |
| `BACKEND_INTERNAL_URL` | Optional runtime server override read by `/api/backend/[...path]/route.ts`. |

---

## 2. Deployment Procedures

### A. Backend (Render US Region or Google Cloud Run `us-central1`)
> **Critical Region Rule:** Deploy the backend in a **US region** (`Oregon (US West)`, `Virginia (US East)`, `Ohio (US East)`, or Google Cloud Run `us-central1`). Non-US free-tier regions (e.g., Frankfurt EU) trigger Gemini `400 FAILED_PRECONDITION: User location is not supported for the API use`.

1. **Render**: Uses root `Dockerfile` or `backend/render.yaml` (`pip install -r requirements.txt` → `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health path `/health`). Keep values unquoted in Render's **Add from .env** modal.
2. **Google Cloud Run**: Run `gcloud builds submit --config cloudbuild.yaml .` or `gcloud run deploy learnloop-api --source . --region us-central1` (memory `1Gi`, CPU `1`, timeout `300s` for SSE).

### B. Frontend (Cloudflare Workers `vinext`)
- Build & deploy triggers automatically on pushes touching `frontend/**` (`pnpm run build:vinext` → `pnpm exec cf deploy --prebuilt --force`).
- Update `NEXT_PUBLIC_API_BASE_URL` in Cloudflare Workers Build trigger variables whenever the backend URL changes, and run a manual build if only non-`frontend/**` infra files changed.

### C. Keep-Alive Anti-Sleep Setup (`learnloop-keepalive`)
- **Primary**: Cloudflare Worker (`infra/keepalive-worker/worker.js`) with Cron Trigger `*/10 * * * *` and plain-text binding `RENDER_HEALTH_URL=https://learnloop-jw9o.onrender.com/health`.
- **Backup**: `.github/workflows/keepalive.yml` (`schedule: cron "*/12 * * * *"` + `workflow_dispatch`) running `curl -fsS --retry 3` against `/health`.

---

## 3. Troubleshooting Playbook

| Symptom | Likely Cause | Verified Remediation |
| :--- | :--- | :--- |
| **`/health` returns `db_ok: false` & `500 APIError`** | Missing, quoted, or mismatched `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_URL`. | Paste clean unquoted keys from `backend/.env` into Render Environment and redeploy. |
| **Notes/Quiz returns `503` with `FAILED_PRECONDITION: User location is not supported`** | Backend is hosted in an EU/unsupported region without Gemini billing or Groq fallback. | Move Render service to `Oregon`/`Virginia`/`Ohio` (or add `GROQ_API_KEY` for text-only synthesis). |
| **YouTube shows `VIDEO_UNAVAILABLE`** | Video is deleted, private, or returns `404`/`401` on YouTube oEmbed (`403` on Gemini). | Verify video is Public on YouTube, or paste its transcript via **Paste Transcript / .SRT**. |
| **YouTube shows `YOUTUBE_IP_BLOCKED`** | `GEMINI_API_KEY` failed/unconfigured and server IP is blocked by YouTube. | Verify US backend region + `GEMINI_API_KEY`, or configure a rotating residential proxy in `YOUTUBE_PROXY_URL`. |
| **`Cannot reach Learnloop API at http://localhost:8000`** | Local preview/dev running without local FastAPI server on port `8000`. | Start `uvicorn` locally (`uv run uvicorn app.main:app --reload --port 8000`) or set `NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local`. |
| **OAuth login redirects to wrong host or localhost** | Supabase **Redirect URLs** missing production `/auth/callback`. | Add `https://<your-domain>/auth/callback` under **Supabase Auth → URL Configuration**. |
