import asyncio
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel
from src.auth import optional_user, require_admin
from src.db import get_supabase
from src.polymarket.sync import sync_from_polymarket

router = APIRouter(tags=["sync"])

_last_sync: dict | None = None
_last_sync_at: datetime | None = None


class SyncStatus(BaseModel):
    synced_at: str | None = None
    status: str = "idle"
    message: str = ""
    error: str | None = None
    created: int = 0
    updated: int = 0
    resolved: int = 0
    skipped: int = 0
    errors: int = 0


class SyncResponse(BaseModel):
    status: str
    created: int
    updated: int
    resolved: int
    skipped: int = 0
    errors: int
    synced_at: str


@router.get("/sync/status")
async def sync_status():
    global _last_sync, _last_sync_at
    return SyncStatus(
        synced_at=_last_sync_at.isoformat() if _last_sync_at else None,
        status="completed" if _last_sync else "idle",
        **(_last_sync or {}),
    )


@router.get("/sync/polymarket")
@router.post("/sync/polymarket")
async def trigger_sync(user: dict | None = Depends(optional_user)):
    global _last_sync, _last_sync_at

    now = datetime.now(timezone.utc)

    if _last_sync_at and (now - _last_sync_at) < timedelta(minutes=55):
        remaining = (55 - (now - _last_sync_at).total_seconds() / 60)
        return SyncResponse(
            status="cooldown",
            created=0, updated=0, resolved=0, errors=0,
            synced_at=_last_sync_at.isoformat(),
        )

    db = get_supabase(service_role=True)

    try:
        errors: list[str] = []
        created = updated = resolved = 0

        result = await sync_from_polymarket(db, limit=30)

        created = result.get("created", 0)
        updated = result.get("updated", 0)
        resolved = result.get("resolved", 0)
        skipped = result.get("skipped", 0)
        errors_list = result.get("errors", [])
        errors = len(errors_list)

        synced_at = now.isoformat()
        _last_sync = {"created": created, "updated": updated, "resolved": resolved, "skipped": skipped, "errors": errors, "message": "Sync completed"}
        _last_sync_at = now

        return SyncResponse(
            status="completed",
            created=created,
            updated=updated,
            resolved=resolved,
            skipped=skipped,
            errors=errors,
            synced_at=synced_at,
        )
    except Exception as e:
        import traceback
        tb = traceback.format_exc()
        print(f"SYNC ERROR: {e}\n{tb}")
        synced_at = now.isoformat()
        _last_sync = {"created": 0, "updated": 0, "resolved": 0, "skipped": 0, "errors": 1, "message": str(e), "error": str(e)}
        _last_sync_at = now
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}\n{tb[:2000]}")

