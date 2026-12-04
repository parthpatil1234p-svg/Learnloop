import json
import re
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Any, TypeVar

import litellm
from pydantic import BaseModel, ValidationError

from app.core.config import get_settings

T = TypeVar("T", bound=BaseModel)

litellm.drop_params = True

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE | re.DOTALL)


@dataclass(frozen=True)
class ByokOverride:
    api_key: str | None = None
    provider: str | None = None


def strip_json_fences(raw_text: str) -> str:
    """Remove accidental markdown fences and extract the outer JSON object if wrapped in prose."""
    cleaned = _CODE_FENCE_RE.sub("", raw_text.strip()).strip()
    if cleaned.startswith("{") and cleaned.endswith("}"):
        return cleaned
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        return cleaned[start : end + 1]
    return cleaned


def _provider_api_key(model: str, byok: ByokOverride | None) -> str | None:
    settings = get_settings()
    provider = model.split("/", 1)[0].lower()
    if byok and byok.api_key:
        if not byok.provider or byok.provider.lower() == provider:
            return byok.api_key
    key_map = {
        "gemini": settings.gemini_api_key,
        "groq": settings.groq_api_key,
        "openai": settings.openai_api_key,
    }
    key = key_map.get(provider, "")
    return key or None


def build_candidate_models(byok: ByokOverride | None = None) -> list[str]:
    """Assemble ordered model failover chain filtered to models with configured credentials."""
    settings = get_settings()
    candidates: list[str] = []

    default_gemini_model = (
        settings.primary_llm_model
        if settings.primary_llm_model.startswith("gemini/")
        else "gemini/gemini-3.5-flash-lite"
    )
    if byok and byok.api_key and byok.provider:
        provider_defaults = {
            "gemini": default_gemini_model,
            "groq": "groq/llama-3.3-70b-versatile",
            "openai": "openai/gpt-4o-mini",
        }
        preferred = provider_defaults.get(byok.provider.lower())
        if preferred:
            candidates.append(preferred)

    for model in [settings.primary_llm_model, *settings.fallback_models_list]:
        if model not in candidates and _provider_api_key(model, byok):
            candidates.append(model)

    return candidates


async def generate_structured(
    *,
    system_prompt: str,
    user_prompt: str,
    response_schema: type[T],
    temperature: float = 0.2,
    max_tokens: int = 4096,
    byok: ByokOverride | None = None,
) -> tuple[T, str]:
    """
    Execute a structured JSON LLM call across the LiteLLM fallback chain with a 2-attempt
    Pydantic validation-diff repair loop. Returns `(parsed_model, model_used)`.
    """
    candidates = build_candidate_models(byok)
    if not candidates:
        raise RuntimeError(
            "No LLM API key configured. Set GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY, "
            "or pass a key in UI Settings."
        )

    last_error: Exception | None = None
    for model in candidates:
        api_key = _provider_api_key(model, byok)
        messages: list[dict[str, str]] = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]

        for attempt in range(3):
            try:
                response = await litellm.acompletion(
                    model=model,
                    messages=messages,
                    temperature=temperature if attempt == 0 else 0.0,
                    max_tokens=max_tokens,
                    response_format={"type": "json_object"},
                    api_key=api_key,
                )
                raw_content = response.choices[0].message.content or ""
                cleaned_json = strip_json_fences(raw_content)
                parsed = response_schema.model_validate_json(cleaned_json)
                return parsed, model
            except (ValidationError, json.JSONDecodeError, ValueError) as exc:
                last_error = exc
                if attempt == 2:
                    break
                messages.append({"role": "assistant", "content": raw_content if "raw_content" in locals() else "{}"})
                messages.append(
                    {
                        "role": "user",
                        "content": (
                            f"Your previous JSON failed schema validation with error:\n{exc}\n"
                            "Return ONLY the corrected valid JSON object conforming strictly to the schema."
                        ),
                    }
                )
            except Exception as exc:
                last_error = exc
                break

    raise RuntimeError(f"All configured LLM providers failed structured generation: {last_error}")


async def stream_chat_completion(
    *,
    system_prompt: str,
    messages: list[dict[str, str]],
    temperature: float = 0.1,
    max_tokens: int = 2048,
    byok: ByokOverride | None = None,
) -> AsyncIterator[tuple[str, str]]:
    """
    Stream text chunks across the LiteLLM fallback chain.
    Yields `(chunk_text, model_used)`.
    """
    candidates = build_candidate_models(byok)
    if not candidates:
        raise RuntimeError(
            "No LLM API key configured. Set GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY, "
            "or pass a key in UI Settings."
        )

    full_messages = [{"role": "system", "content": system_prompt}, *messages]
    last_error: Exception | None = None

    for model in candidates:
        api_key = _provider_api_key(model, byok)
        emitted_any = False
        try:
            stream = await litellm.acompletion(
                model=model,
                messages=full_messages,
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
                api_key=api_key,
            )
            async for chunk in stream:
                delta = chunk.choices[0].delta.content if chunk.choices else None
                if delta:
                    emitted_any = True
                    yield delta, model
            if emitted_any:
                return
        except Exception as exc:
            last_error = exc
            if emitted_any:
                raise
            continue

    raise RuntimeError(f"All configured LLM providers failed chat streaming: {last_error}")


async def embed_texts(
    texts: list[str],
    *,
    byok: ByokOverride | None = None,
) -> list[list[float]] | None:
    """
    Generate 768-dim embeddings via Gemini (`batchEmbedContents` path).
    Returns `None` on rate limit/missing key so pgvector retrieval gracefully degrades to FTS.
    """
    if not texts:
        return []
    settings = get_settings()
    model = settings.embedding_model
    api_key = _provider_api_key(model, byok)
    if not api_key:
        return None

    embeddings: list[list[float]] = []
    batch_size = 20
    try:
        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            resp = await litellm.aembedding(
                model=model,
                input=batch,
                dimensions=settings.embedding_dimensions,
                api_key=api_key,
            )
            batch_vecs = [item["embedding"] for item in resp.data]
            if len(batch_vecs) != len(batch):
                return None
            embeddings.extend(batch_vecs)
        return embeddings
    except Exception:
        return None


async def ocr_pdf_with_gemini(pdf_base64_data_uri: str, system_prompt: str, byok: ByokOverride | None = None) -> str:
    """Use Gemini multimodal capabilities as an OCR fallback for image-only scanned PDFs."""
    settings = get_settings()
    ocr_model = (
        settings.primary_llm_model
        if settings.primary_llm_model.startswith("gemini/")
        else "gemini/gemini-3.5-flash-lite"
    )
    api_key = _provider_api_key(ocr_model, byok)
    if not api_key:
        raise RuntimeError("Scanned PDF detected, but GEMINI_API_KEY is required for multimodal OCR fallback.")

    resp = await litellm.acompletion(
        model=ocr_model,
        temperature=0.0,
        max_tokens=4096,
        api_key=api_key,
        messages=[
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "Transcribe this educational PDF page-by-page."},
                    {"type": "image_url", "image_url": {"url": pdf_base64_data_uri}},
                ],
            },
        ],
    )
    return (resp.choices[0].message.content or "").strip()
