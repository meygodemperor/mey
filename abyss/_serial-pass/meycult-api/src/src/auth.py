import logging
import jwt
from jwt import PyJWKClient
from fastapi import Header, HTTPException, Depends
from src.config import settings

logger = logging.getLogger(__name__)

JWKS_URL = f"{settings.supabase_url}/auth/v1/.well-known/jwks.json"
_jwks_client: PyJWKClient | None = None


def _jwks() -> PyJWKClient:
    global _jwks_client
    if _jwks_client is None:
        _jwks_client = PyJWKClient(JWKS_URL, cache_keys=True)
    return _jwks_client


def _decode(token: str) -> dict | None:
    """Verify a Supabase JWT. Newer projects sign with ES256/RS256 (JWKS);
    legacy projects use HS256 with the shared secret. Try both."""
    opts = {"verify_exp": True}
    try:
        header = jwt.get_unverified_header(token)
    except jwt.InvalidTokenError:
        return None

    alg = header.get("alg", "HS256")

    if alg.startswith(("ES", "RS")):
        try:
            signing_key = _jwks().get_signing_key_from_jwt(token)
            return jwt.decode(
                token, signing_key.key, algorithms=[alg],
                audience="authenticated", options=opts,
            )
        except Exception as e:
            logger.warning("JWKS verify failed: %s", e)
            return None

    # HS256 legacy
    try:
        return jwt.decode(
            token, settings.supabase_jwt_secret, algorithms=["HS256"],
            audience="authenticated", options=opts,
        )
    except jwt.InvalidTokenError:
        # Some HS256 tokens omit/vary aud — retry without audience check
        try:
            return jwt.decode(
                token, settings.supabase_jwt_secret, algorithms=["HS256"],
                options={**opts, "verify_aud": False},
            )
        except jwt.InvalidTokenError:
            return None


async def optional_user(authorization: str | None = Header(None)) -> dict | None:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.replace("Bearer ", "")
    return _decode(token)


async def require_user(authorization: str | None = Header(None)) -> dict:
    user = await optional_user(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or missing token")
    return user


async def require_admin(user: dict = Depends(require_user)) -> dict:
    sub = user.get("sub")
    if not sub:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    if sub != settings.admin_user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return user
