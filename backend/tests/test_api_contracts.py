from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.auth import ActorContext, _decode_supabase_jwt, assert_study_set_access
from app.core.schemas import FlashcardProgressRequest
from app.main import app

client = TestClient(app)


def test_health_endpoint_returns_ok() -> None:
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "learnloop-api"
    assert "providers_configured" in body

    head_resp = client.head("/health")
    assert head_resp.status_code == 200


def test_demo_study_set_is_read_only_on_writes() -> None:
    import pytest
    from fastapi import HTTPException

    actor = ActorContext(user_id=None, guest_token_hash="abc12345", actor_key="guest:abc12345")
    demo_row = {"id": "111", "is_demo": True, "owner_id": None, "guest_token_hash": None}

    # Read passes
    assert_study_set_access(demo_row, actor, require_write=False)

    # Write blocked
    with pytest.raises(HTTPException) as exc_info:
        assert_study_set_access(demo_row, actor, require_write=True)
    assert exc_info.value.status_code == 403


def test_private_study_set_blocks_other_actors() -> None:
    import pytest
    from fastapi import HTTPException

    other_actor = ActorContext(user_id="user-2", guest_token_hash=None, actor_key="user:user-2")
    private_row = {"id": "222", "is_demo": False, "owner_id": "user-1", "guest_token_hash": None}

    with pytest.raises(HTTPException) as exc_info:
        assert_study_set_access(private_row, other_actor, require_write=False)
    assert exc_info.value.status_code == 403


def test_flashcard_progress_accepts_all_four_rating_states() -> None:
    import pytest

    for rating in ("again", "hard", "good", "easy"):
        req = FlashcardProgressRequest(artifact_id="art-1", card_id="card_1", confidence=rating)
        assert req.confidence == rating

    with pytest.raises(ValidationError):
        FlashcardProgressRequest(artifact_id="art-1", card_id="card_1", confidence="invalid")  # type: ignore[arg-type]


def test_decode_supabase_jwt_supports_hs256_and_es256_jwks(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    from types import SimpleNamespace
    import jwt
    from cryptography.hazmat.primitives.asymmetric import ec

    # 1. Legacy HS256 secret verification
    hs_secret = "super-secret-hs256-key-at-least-32-bytes"
    hs_token = jwt.encode({"sub": "user-hs-1", "aud": "authenticated"}, hs_secret, algorithm="HS256")
    assert _decode_supabase_jwt(hs_token, hs_secret) == "user-hs-1"
    assert _decode_supabase_jwt(hs_token, "wrong-secret") is None

    # 2. Modern Supabase ES256 JWKS verification (no shared secret required)
    private_key = ec.generate_private_key(ec.SECP256R1())
    public_key = private_key.public_key()
    es_token = jwt.encode(
        {"sub": "user-es-2", "aud": "authenticated"},
        private_key,
        algorithm="ES256",
        headers={"kid": "test-ec-kid"},
    )

    monkeypatch.setattr(
        "app.core.auth._get_jwk_client",
        lambda _url: SimpleNamespace(get_signing_key_from_jwt=lambda _tok: SimpleNamespace(key=public_key)),
    )
    assert _decode_supabase_jwt(es_token, "", "https://example.supabase.co") == "user-es-2"

    # Reject unsupported algorithms cleanly
    none_token = jwt.encode({"sub": "user-bad"}, None, algorithm="none")  # type: ignore[arg-type]
    assert _decode_supabase_jwt(none_token, hs_secret, "https://example.supabase.co") is None


def test_youtube_ingest_runs_in_thread_and_preserves_cors_on_unexpected_errors(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr("app.routers.sources.get_authorized_study_set", lambda *a, **kw: {"id": "set-1"})
    monkeypatch.setattr("app.routers.sources.enforce_source_quota", lambda *a, **kw: None)

    def broken_extractor(*_args, **_kwargs):
        raise OSError("Simulated unexpected network failure")

    monkeypatch.setattr("app.routers.sources.extract_youtube_transcript", broken_extractor)

    no_raise_client = TestClient(app, raise_server_exceptions=False)
    resp = no_raise_client.post(
        "/api/v1/study-sets/set-1/sources/youtube",
        headers={"Origin": "https://learnloop-web.parth1404.workers.dev", "X-Guest-Session": "guest-test-12345"},
        json={"url": "https://www.youtube.com/watch?v=0HBVr8BtYOs"},
    )
    assert resp.status_code == 502
    assert "YouTube caption extractor" in resp.json()["detail"]
    assert resp.headers.get("access-control-allow-origin") == "https://learnloop-web.parth1404.workers.dev"

    # Also test unhandled exception inside middleware preserves CORS headers
    def crash_auth(*_a, **_kw):
        raise KeyError("unexpected-key")

    monkeypatch.setattr("app.routers.sources.get_authorized_study_set", crash_auth)
    resp_500 = no_raise_client.post(
        "/api/v1/study-sets/set-1/sources/youtube",
        headers={"Origin": "https://learnloop-web.parth1404.workers.dev", "X-Guest-Session": "guest-test-12345"},
        json={"url": "https://www.youtube.com/watch?v=0HBVr8BtYOs"},
    )
    assert resp_500.status_code == 500
    assert resp_500.json()["detail"].startswith("Internal server error")
    assert resp_500.headers.get("access-control-allow-origin") == "https://learnloop-web.parth1404.workers.dev"


def test_youtube_ingest_timeout_falls_back_to_needs_transcript(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    from types import SimpleNamespace

    monkeypatch.setattr("app.routers.sources.get_authorized_study_set", lambda *a, **kw: {"id": "set-1"})
    monkeypatch.setattr("app.routers.sources.enforce_source_quota", lambda *a, **kw: None)

    async def timeout_wait_for(coro, timeout=None):  # type: ignore[no-untyped-def]
        coro.close()
        raise TimeoutError()

    monkeypatch.setattr("app.routers.sources.asyncio.wait_for", timeout_wait_for)

    async def passthrough_fallback(res, **_kwargs):  # type: ignore[no-untyped-def]
        return res

    monkeypatch.setattr("app.routers.sources.fallback_youtube_with_gemini", passthrough_fallback)

    inserted_rows: list[dict] = []

    class FakeInsertQuery:
        def __init__(self, payload: dict) -> None:
            self.payload = payload

        def execute(self):  # type: ignore[no-untyped-def]
            inserted_rows.append(self.payload)
            row = {
                "id": "src-timeout-1",
                "study_set_id": self.payload["study_set_id"],
                "source_type": self.payload["source_type"],
                "title": self.payload["title"],
                "origin_url": self.payload["origin_url"],
                "status": self.payload["status"],
                "error_code": self.payload["error_code"],
                "error_message": self.payload["error_message"],
                "char_count": 0,
                "token_estimate": 0,
                "metadata": self.payload["metadata"],
                "created_at": "2026-12-05T05:00:00Z",
            }
            return SimpleNamespace(data=[row])

    class FakeTable:
        def insert(self, payload: dict):  # type: ignore[no-untyped-def]
            return FakeInsertQuery(payload)

    class FakeSupabase:
        def table(self, _name: str):  # type: ignore[no-untyped-def]
            return FakeTable()

    monkeypatch.setattr("app.routers.sources.require_supabase", lambda: FakeSupabase())

    resp = client.post(
        "/api/v1/study-sets/set-1/sources/youtube",
        headers={"X-Guest-Session": "guest-test-12345"},
        json={"url": "https://www.youtube.com/watch?v=0HBVr8BtYOs"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "needs_transcript"
    assert body["error_code"] == "YOUTUBE_TIMEOUT"
    assert body["metadata"]["video_id"] == "0HBVr8BtYOs"
    assert len(inserted_rows) == 1

