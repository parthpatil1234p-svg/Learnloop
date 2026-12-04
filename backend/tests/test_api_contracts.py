from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.auth import ActorContext, assert_study_set_access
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
