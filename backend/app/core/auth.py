import hashlib
from dataclasses import dataclass
from functools import lru_cache
from typing import Any

import jwt
from fastapi import Header, HTTPException, Request, status

from app.core.config import get_settings


@dataclass(frozen=True)
class ActorContext:
    user_id: str | None
    guest_token_hash: str | None
    actor_key: str

    @property
    def is_authenticated(self) -> bool:
        return self.user_id is not None


def hash_guest_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(jwks_url, cache_keys=True, lifespan=300)


def _decode_supabase_jwt(token: str, secret: str, supabase_url: str = "") -> str | None:
    """Verify Supabase Auth user JWT using asymmetric JWKS (ES256/RS256) or legacy HS256 secret."""
    try:
        header = jwt.get_unverified_header(token)
        alg = str(header.get("alg") or "HS256")
        if alg.startswith("HS"):
            if not secret:
                return None
            payload = jwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                audience="authenticated",
                options={"verify_aud": False},
            )
        elif alg in {"ES256", "RS256"} and supabase_url:
            jwks_url = f"{supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
            signing_key = _get_jwk_client(jwks_url).get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                options={"verify_aud": False},
            )
        else:
            return None
        sub = payload.get("sub")
        return str(sub) if sub else None
    except (jwt.PyJWTError, Exception):
        return None


async def resolve_actor(
    request: Request,
    authorization: str | None = Header(default=None),
    x_guest_session: str | None = Header(default=None),
) -> ActorContext:
    """
    Resolve caller identity from either a verified Supabase JWT or an X-Guest-Session header.
    Allows zero-friction demo & guest access without sacrificing ownership boundaries.
    """
    settings = get_settings()
    user_id: str | None = None

    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
        if token:
            user_id = _decode_supabase_jwt(token, settings.supabase_jwt_secret, settings.supabase_url)
            if user_id is None and settings.app_env != "test":
                # Do not hard-fail if anonymous/guest fallback is also present, unless no guest header exists
                if not x_guest_session:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid or expired Supabase session token.",
                    )

    guest_hash = hash_guest_token(x_guest_session.strip()) if x_guest_session and len(x_guest_session.strip()) >= 8 else None

    if user_id:
        actor_key = f"user:{user_id}"
    elif guest_hash:
        actor_key = f"guest:{guest_hash}"
    else:
        actor_key = "public:demo"

    return ActorContext(user_id=user_id, guest_token_hash=guest_hash, actor_key=actor_key)


def assert_study_set_access(
    study_set: dict[str, Any],
    actor: ActorContext,
    *,
    require_write: bool = False,
) -> None:
    """Enforce ownership boundary across Supabase Auth users, guests, and public demo sets."""
    if not study_set:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study set not found.")

    is_demo = bool(study_set.get("is_demo"))
    owner_id = study_set.get("owner_id")
    guest_hash = study_set.get("guest_token_hash")

    if is_demo and not require_write:
        return

    if actor.user_id and owner_id == actor.user_id:
        return

    if actor.guest_token_hash and guest_hash == actor.guest_token_hash:
        return

    if is_demo and require_write:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo study set is read-only. Create your own Study Set in one click to upload or customize!",
        )

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this study set.",
    )
