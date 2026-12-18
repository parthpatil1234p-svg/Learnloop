from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    port: int = 8000

    frontend_url: str = "http://localhost:3000"
    cors_origin_regex: str = r"^(https://.*\.(vercel\.app|workers\.dev|pages\.dev)|http://(localhost|127\.0\.0\.1)(:\d+)?)$"

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""

    gemini_api_key: str = ""
    groq_api_key: str = ""
    openai_api_key: str = ""

    primary_llm_model: str = "gemini/gemini-3.5-flash-lite"
    fallback_llm_models: str = "groq/llama-3.3-70b-versatile,openai/gpt-4o-mini"
    embedding_model: str = "gemini/gemini-embedding-001"
    embedding_dimensions: int = 768

    max_upload_mb: int = 15
    max_source_chars: int = 120_000
    max_sources_per_set: int = 8
    youtube_proxy_url: str = ""

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def fallback_models_list(self) -> list[str]:
        return [m.strip() for m in self.fallback_llm_models.split(",") if m.strip()]

    @property
    def allowed_origins(self) -> list[str]:
        origins = {"http://localhost:3000", "http://127.0.0.1:3000"}
        if self.app_env == "development":
            origins.update({"http://localhost:3001", "http://127.0.0.1:3001"})
        if self.frontend_url:
            origins.add(self.frontend_url.rstrip("/"))
        return sorted(origins)

    @property
    def prompts_dir(self) -> Path:
        # Resolve repo-root prompts/ both locally and if backend is Render rootDir
        local_prompts = Path(__file__).resolve().parents[3] / "prompts"
        if local_prompts.exists():
            return local_prompts
        fallback_prompts = Path(__file__).resolve().parents[2] / "prompts"
        return fallback_prompts


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
