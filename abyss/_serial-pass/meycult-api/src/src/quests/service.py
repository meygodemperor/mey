import logging
from datetime import datetime, timezone
from supabase import Client
from src.config import settings

logger = logging.getLogger(__name__)


def _status_for_confidence(confidence: int) -> str:
    return "ACTIVE" if confidence >= settings.activate_confidence_threshold else "DRAFT"


def get_quest_by_condition_id(db: Client, condition_id: str) -> dict | None:
    result = db.table("quest_sources").select("quest_id").eq("pm_condition_id", condition_id).execute()
    if result.data:
        qid = result.data[0]["quest_id"]
        quest = db.table("quests").select("*").eq("quest_id", qid).execute()
        if quest.data:
            return quest.data[0]
    return None


def get_overridden_fields(db: Client, quest_id: str) -> list[str]:
    result = db.table("quest_sources").select("overridden_fields").eq("quest_id", quest_id).execute()
    if result.data and result.data[0].get("overridden_fields"):
        return list(result.data[0]["overridden_fields"])
    return []


def create_quest_from_polymarket(
    db: Client,
    question: str,
    description: str | None = None,
    category: str = "POLITICS",
    confidence: int = 50,
    tags: list[str] | None = None,
    hero_ids: list[str] | None = None,
    condition_id: str = "",
    source_url: str = "",
    market: dict | None = None,
) -> str:
    now = datetime.now(timezone.utc).isoformat()
    market = market or {}

    quest_data = {
        "question": question,
        "description": description or "",
        "category": category,
        "status": _status_for_confidence(confidence),
        "volume": market.get("volume", 0),
        "engagement": 0,
        "rarity_density": confidence,
        "source_type": "polymarket",
        "source_url": source_url,
        "confidence_score": confidence,
        "closes_in": market.get("closes_in"),
        "created_at": now,
    }

    quest_result = db.table("quests").insert(quest_data).execute()
    if not quest_result.data:
        raise RuntimeError(f"Failed to create quest: {quest_result.error}")

    quest_id = quest_result.data[0]["quest_id"]

    market_data = {
        "quest_id": quest_id,
        "yes_probability": market.get("yes_probability", 50),
        "no_probability": market.get("no_probability", 50),
        "yes_volume": market.get("yes_volume", 0),
        "no_volume": market.get("no_volume", 0),
    }
    db.table("quest_markets").insert(market_data).execute()

    source_data = {
        "quest_id": quest_id,
        "source_type": "polymarket",
        "pm_condition_id": condition_id,
        "pm_slug": source_url,
        "sync_data": {"tags": tags or []},
    }
    db.table("quest_sources").insert(source_data).execute()

    for hid in (hero_ids or []):
        db.table("quest_heroes").insert({"quest_id": quest_id, "hero_id": hid}).execute()

    logger.info("Created quest %s from polymarket (condition=%s)", quest_id, condition_id)
    return quest_id


def update_quest_market_data(
    db: Client,
    quest_id: str,
    question: str | None = None,
    description: str | None = None,
    category: str | None = None,
    confidence: int | None = None,
    tags: list[str] | None = None,
    hero_ids: list[str] | None = None,
    market: dict | None = None,
    current_status: str | None = None,
) -> None:
    overridden = get_overridden_fields(db, quest_id)
    market = market or {}

    update_data = {}
    if question and "question" not in overridden:
        update_data["question"] = question
    if description and "description" not in overridden:
        update_data["description"] = description
    if category and "category" not in overridden:
        update_data["category"] = category
    if confidence is not None and "rarity_density" not in overridden:
        update_data["rarity_density"] = confidence
        update_data["confidence_score"] = confidence
    if "volume" in market and "volume" not in overridden:
        update_data["volume"] = market["volume"]
    if market.get("closes_in") and "closes_in" not in overridden:
        update_data["closes_in"] = market["closes_in"]

    # Promote DRAFT -> ACTIVE once confidence clears the threshold; never downgrade.
    if (
        current_status == "DRAFT"
        and confidence is not None
        and confidence >= settings.activate_confidence_threshold
        and "status" not in overridden
    ):
        update_data["status"] = "ACTIVE"

    if update_data:
        db.table("quests").update(update_data).eq("quest_id", quest_id).execute()

    if market and "market" not in overridden:
        market_update = {}
        if "yes_probability" in market:
            market_update["yes_probability"] = market["yes_probability"]
            market_update["no_probability"] = market["no_probability"]
        if "yes_volume" in market:
            market_update["yes_volume"] = market["yes_volume"]
            market_update["no_volume"] = market["no_volume"]
        if market_update:
            market_update["last_updated"] = datetime.now(timezone.utc).isoformat()
            db.table("quest_markets").update(market_update).eq("quest_id", quest_id).execute()

    source_update = {"last_synced": datetime.now(timezone.utc).isoformat()}
    if tags is not None:
        source_update["sync_data"] = {"tags": tags}
    db.table("quest_sources").update(source_update).eq("quest_id", quest_id).eq("source_type", "polymarket").execute()

    if hero_ids:
        db.table("quest_heroes").delete().eq("quest_id", quest_id).execute()
        for hid in hero_ids:
            db.table("quest_heroes").insert({"quest_id": quest_id, "hero_id": hid}).execute()


def resolve_quest_from_polymarket(db: Client, quest_id: str, outcome: str) -> None:
    now = datetime.now(timezone.utc).isoformat()
    resolution = "YES" if outcome.upper() in ("YES", "TRUE", "1") else "NO"
    db.table("quests").update({
        "status": "RESOLVING",
        "resolution_outcome": resolution,
    }).eq("quest_id", quest_id).execute()
