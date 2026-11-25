"""One-time backfill: populate existing Polymarket quests with real odds/volume/deadline.

Re-fetches each tracked quest by its stored pm_slug, parses the matching market,
and updates odds/volume/closes_in + promotes DRAFT->ACTIVE by confidence.

Run locally (uses .env service-role key):
    uv run python -m scripts.backfill_odds
"""
import asyncio
import logging
from src.db import get_supabase
from src.polymarket.client import fetch_event_by_slug
from src.polymarket.formatter import parse_market_odds
from src.quests.service import update_quest_market_data

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("backfill")


async def backfill():
    db = get_supabase(service_role=True)
    sources = db.table("quest_sources").select(
        "quest_id, pm_slug, pm_condition_id"
    ).eq("source_type", "polymarket").execute()

    rows = sources.data or []
    logger.info("Backfilling %d polymarket quests", len(rows))

    updated = skipped = errors = 0
    for row in rows:
        qid = row["quest_id"]
        slug = row.get("pm_slug")
        cid = row.get("pm_condition_id")
        if not slug:
            skipped += 1
            continue
        try:
            event = await fetch_event_by_slug(slug)
            if not event:
                skipped += 1
                continue
            market = None
            for m in event.get("markets", []):
                if m.get("conditionId") == cid:
                    market = m
                    break
            if market is None and event.get("markets"):
                market = event["markets"][0]
            odds = parse_market_odds(market or {}, event.get("endDate"))
            if not odds:
                skipped += 1
                continue

            quest = db.table("quests").select("status, confidence_score").eq("quest_id", qid).execute()
            q = quest.data[0] if quest.data else {}
            update_quest_market_data(
                db, qid,
                confidence=q.get("confidence_score", 50),
                market=odds,
                current_status=q.get("status"),
            )
            updated += 1
            logger.info("Updated %s (%s) yes=%s%% vol=%s", qid, slug[:30], odds["yes_probability"], odds["volume"])
        except Exception as e:
            errors += 1
            logger.warning("Error on %s: %s", slug, e)
        await asyncio.sleep(0.2)

    logger.info("Backfill done: updated=%d skipped=%d errors=%d", updated, skipped, errors)


if __name__ == "__main__":
    asyncio.run(backfill())
