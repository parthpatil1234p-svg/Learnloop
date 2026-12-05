from typing import Any

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.core.config import get_settings
from app.routers import chat, generate, health, sources, study_sets

settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["60/minute"])

app = FastAPI(
    title="Learnloop API",
    version="0.1.0",
    description="AI-Powered Smart Study Assistant backend for multi-source ingestion, hybrid pgvector RAG, and active-recall generation.",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


class _JsonExceptionMiddleware:
    """Catch unhandled route exceptions inside CORSMiddleware so browsers get JSON + CORS headers."""

    def __init__(self, asgi_app: Any) -> None:
        self.app = asgi_app

    async def __call__(self, scope: Any, receive: Any, send: Any) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        response_started = False

        async def send_wrapper(message: Any) -> None:
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        except Exception as exc:
            if response_started:
                raise
            response = JSONResponse(
                status_code=500,
                content={"detail": f"Internal server error ({type(exc).__name__}). Please retry shortly."},
            )
            await response(scope, receive, send)


# Must be registered before CORSMiddleware so CORSMiddleware wraps this error boundary.
app.add_middleware(_JsonExceptionMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=settings.cors_origin_regex or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RuntimeError)
async def runtime_error_handler(_: Request, exc: RuntimeError) -> JSONResponse:
    return JSONResponse(status_code=503, content={"detail": str(exc)})


app.include_router(health.router)
app.include_router(study_sets.router)
app.include_router(sources.router)
app.include_router(generate.router)
app.include_router(chat.router)
