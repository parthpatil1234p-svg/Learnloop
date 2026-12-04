from types import SimpleNamespace

import pytest

from app.core.schemas import FlashcardDeckSchema
from app.services.llm_router import ByokOverride, generate_structured, strip_json_fences


def test_strip_json_fences_handles_markdown_and_prose() -> None:
    wrapped = 'Here is the deck:\n```json\n{"deck_title": "Test", "cards": []}\n```'
    assert strip_json_fences(wrapped) == '{"deck_title": "Test", "cards": []}'


async def test_generate_structured_repairs_invalid_json_and_falls_back(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-gem")
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    from app.core.config import get_settings

    get_settings.cache_clear()

    calls: list[str] = []

    async def fake_acompletion(**kwargs):
        model = kwargs["model"]
        calls.append(model)
        # First call (Gemini) fails with rate limit error -> should failover to Groq
        if model.startswith("gemini/"):
            raise RuntimeError("429 Quota exceeded")
        # Second call (Groq attempt 0) returns malformed schema missing citation_ref
        if len(calls) == 2:
            bad = '{"deck_title": "Attention", "cards": [{"id": "card_1", "front": "What?", "back": "This."}]}'
            return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=bad))])
        # Third call (Groq repair attempt 1) succeeds cleanly
        good = (
            '```json\n{"deck_title": "Attention", "cards": ['
            '{"id": "card_1", "front": "What is Q?", "back": "Query matrix.", '
            '"hint": "Starts with Q", "difficulty": "easy", "citation_ref": 1}]}\n```'
        )
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=good))])

    monkeypatch.setattr("app.services.llm_router.litellm.acompletion", fake_acompletion)

    deck, used_model = await generate_structured(
        system_prompt="System",
        user_prompt="User",
        response_schema=FlashcardDeckSchema,
        byok=ByokOverride(),
    )
    assert used_model == "groq/llama-3.3-70b-versatile"
    assert deck.cards[0].citation_ref == 1
    assert len(calls) == 3
    get_settings.cache_clear()
