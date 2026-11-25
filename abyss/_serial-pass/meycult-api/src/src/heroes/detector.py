import difflib
import logging
from supabase import Client
from src.heroes.service import get_hero_by_name, create_hero
from src.heroes.defaults import TYPE_DEFAULTS

logger = logging.getLogger(__name__)


def match_or_create_hero(
    db: Client,
    name: str,
    hero_type: str,
    role: str | None = None,
    ticker: str | None = None,
) -> str | None:
    if not name or not name.strip():
        return None

    name = name.strip()

    existing = get_hero_by_name(db, name)
    if existing:
        return existing["hero_id"]

    all_heroes = db.table("heroes").select("hero_id, name").execute()
    if all_heroes.data:
        names = [(h["name"], h["hero_id"]) for h in all_heroes.data]
        matches = difflib.get_close_matches(name, [n for n, _ in names], n=1, cutoff=0.85)
        if matches:
            for h_name, h_id in names:
                if h_name == matches[0]:
                    logger.info("Fuzzy matched '%s' -> '%s'", name, h_name)
                    return h_id

    defaults = TYPE_DEFAULTS.get(hero_type, TYPE_DEFAULTS["person"])
    type_data = {}
    if role:
        type_data["role"] = role
    if ticker:
        type_data["ticker"] = ticker

    hero_id = create_hero(
        db,
        name=name,
        hero_type=hero_type,
        type_data=type_data,
        cult=defaults["cult"],
        title=defaults["title"],
        bio=defaults["bio"],
        mp=defaults["mp"],
    )
    logger.info("Auto-created hero '%s' (type=%s, id=%s)", name, hero_type, hero_id)
    return hero_id
