import logging
from supabase import Client
from datetime import datetime, timezone

logger = logging.getLogger(__name__)


def get_hero_by_name(db: Client, name: str) -> dict | None:
    result = db.table("heroes").select("*").ilike("name", name).execute()
    if result.data:
        return result.data[0]
    slug = name.lower().replace(" ", "_")
    result = db.table("heroes").select("*").ilike("handle", slug).execute()
    if result.data:
        return result.data[0]
    result = db.table("heroes").select("*").ilike("handle", "@" + slug).execute()
    if result.data:
        return result.data[0]
    return None


def create_hero(
    db: Client,
    name: str,
    hero_type: str,
    type_data: dict | None = None,
    cult: str = "masonry",
    title: str = "",
    bio: str = "",
    mp: int = 10,
) -> str:
    handle = "@" + name.lower().replace(" ", "_").replace("'", "").replace(".", "")
    now = datetime.now(timezone.utc).isoformat()

    data = {
        "handle": handle,
        "name": name,
        "title": title,
        "bio": bio,
        "cult": cult,
        "hero_type": hero_type,
        "type_data": type_data or {},
        "auto_generated": True,
        "virtues": {"clarity": 5, "humility": 5, "endurance": 5, "overcoming": 5},
        "mp": mp,
        "created_at": now,
    }

    result = db.table("heroes").insert(data).execute()
    if result.data:
        return result.data[0]["hero_id"]
    raise RuntimeError(f"Failed to create hero: {result.error}")


def list_heroes_by_type(db: Client, hero_type: str) -> list[dict]:
    result = db.table("heroes").select("*").eq("hero_type", hero_type).execute()
    return result.data or []
