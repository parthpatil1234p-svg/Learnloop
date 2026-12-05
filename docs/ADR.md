# Learnloop Architecture Decision Records (ADRs)

---

## ADR-001: Same-Origin Edge API Proxy (`/api/backend/[...path]`) on Cloudflare Workers
- **Context**: Browser requests sent directly cross-origin from `https://learnloop-web.parth1404.workers.dev` to `https://learnloop-t9b1.onrender.com` triggered preflight `OPTIONS` drops, strict privacy/adblocker blocks on `*.onrender.com`, and opaque `TypeError: Failed to fetch` errors.
- **Decision**: Added Next.js / `vinext` Route Handler `frontend/src/app/api/backend/[...path]/route.ts` and `resolveRequestBaseUrl()` in `frontend/src/lib/api.ts`. Deployed HTTPS origins transparently route API calls same-origin via `/api/backend/*`, while `localhost:8000` dev connects directly unless overridden. Middleware in `frontend/src/middleware.ts` excludes `/api/backend` to avoid redundant SSR auth checks.
- **Consequences**: Eliminates client-side CORS failures, supports SSE streaming cleanly (stripping hop-by-hop/encoding headers), retries transient `502`/`503`/`504` gateway errors at the edge, and leaves local `localhost:8000` debugging intact.

---

## ADR-002: Zero-Paid-Proxy 4-Stage YouTube Extraction Cascade
- **Context**: YouTube blocks cloud datacenter IPs (`IpBlocked` / `RequestBlocked`) on `youtube-transcript-api` and `yt-dlp`. Meanwhile, deleted/private videos (e.g., `0HBVr8BtYOs`) also failed indistinguishably, and slow `yt-dlp` fallback loops held connections for ~26s.
- **Decision**: Implemented a deterministic cascade in `backend/app/services/ingestion/youtube.py` and `backend/app/routers/sources.py`:
  1. Non-blocking `asyncio.wait_for(asyncio.to_thread(...), timeout=7.0)` around `YouTubeTranscriptApi` + fast single-client `yt-dlp` (`android_vr`).
  2. `fetch_youtube_oembed()` check to capture real lecture titles and surface `VIDEO_UNAVAILABLE` (`401`/`403`/`404`) immediately.
  3. Free `gemini-3.5-flash-lite` native `fileData.fileUri` fallback (`fps: 0.05`, `MEDIA_RESOLUTION_LOW`, 0–20 min window) inside Google's network.
  4. Guided `Paste Transcript / .SRT` modal fallback (`needs_transcript`) if restricted or unkeyed.
- **Consequences**: Public YouTube lectures auto-ingest on US cloud hosts at zero proxy cost, invalid links fail accurately, and blocked requests return in seconds rather than hanging.

---

## ADR-003: Hybrid `pgvector` + PostgreSQL Full-Text RRF (`match_study_chunks`)
- **Context**: Semantic vector search misses exact formulas/acronyms, while full-text search misses paraphrased questions; additionally, embedding API quota limits could break vector-only RAG.
- **Decision**: Stored both `extensions.vector(768)` (`HNSW`) and generated `tsvector` (`GIN`) on `public.source_chunks`, queried via Reciprocal Rank Fusion (`rrf_k = 50`) in SQL (`match_study_chunks`), with graceful FTS-only fallback when `query_embedding` is `null` and sequential chunk backfill in `rag.py`.
- **Consequences**: High precision on technical study material plus resilience if embedding calls fail.

---

## ADR-004: Dual Actor Model (Supabase JWT + Hashed `X-Guest-Session` + Claim)
- **Context**: Requiring login upfront creates hackathon/student friction, while fully open tables leak user notebooks.
- **Decision**: Resolved callers into `ActorContext` (`user:<uid>` from `ES256`/`RS256` JWKS or `HS256` JWT; or `guest:<sha256>` from `X-Guest-Session`), enforced server-side access checks (`assert_study_set_access`), kept demo sets read-only, and added `POST /api/v1/study-sets/claim` on `SIGNED_IN`.
- **Consequences**: Zero-signup notebook creation with seamless upgrade into persistent user accounts.

---

## ADR-005: Editorial Notebook UI + Selective Vengeance UI Layer
- **Context**: Typical gradient/glassmorphism AI SaaS templates clutter dense reading tasks.
- **Decision**: Built an archival notebook canvas (`#FCFBF7` light / `#141413` warm charcoal dark, `Newsreader` + `IBM Plex` typography, `1px` borders, `6–8px` radii, `#FFD84D` highlights, `#0B5FA5` `[1]` badges, icon + text quiz grading) documented in `frontend/DESIGN.md`, while pairing Vengeance UI showcase primitives (`AnimatedRays`, `SpotlightNavbar`, `GlowBorderCard`, `RadialGlowButton`) on the landing workbench.
- **Consequences**: Tactile reading ergonomics inside `/study/[id]` without sacrificing visual polish on the landing workbench.

---

## ADR-006: US-Region Backend Hosting & Automated `/health` Keep-Alive
- **Context**: Non-US free-tier hosting (e.g., EU/Frankfurt) caused Google's Gemini API to reject requests with `400 FAILED_PRECONDITION: User location is not supported for the API use`; additionally, Render free instances spin down after 15 minutes of inactivity.
- **Decision**: Deployed the FastAPI backend to Render US (`https://learnloop-jw9o.onrender.com`, alongside US Cloud Run config `us-central1` in `cloudbuild.yaml`) and added `HEAD`/`GET /health` kept warm by `learnloop-keepalive` (`*/10 * * * *`) + GitHub Actions `keepalive.yml` (`*/12 * * * *`).
- **Consequences**: Unblocked Gemini synthesis and free YouTube fallback globally while preventing cold-start connection drops.
