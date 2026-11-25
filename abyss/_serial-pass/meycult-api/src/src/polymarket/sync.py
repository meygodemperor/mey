import logging
from supabase import Client
from src.polymarket.client import fetch_top_events
from src.polymarket.formatter import format_markets_for_llm, build_condition_id_map, parse_market_odds
from src.llm.extractor import extract_batch
from src.heroes.detector import match_or_create_hero
from src.quests.service import create_quest_from_polymarket, update_quest_market_data, get_quest_by_condition_id
from src.config import settings

logger = logging.getLogger(__name__)

CHUNK_SIZE = 10


async def sync_from_polymarket(db: Client, limit: int = 30) -> dict:
    logger.info("Fetching Polymarket events (limit=%d)...", limit)
    events = await fetch_top_events(limit=limit)
    logger.info("Fetched %d events", len(events))

    if not events:
        return {"created": 0, "updated": 0, "resolved": 0, "skipped": 0, "errors": ["No events from Polymarket"]}

    condition_map = build_condition_id_map(events)
    created = 0
    updated = 0
    resolved = 0
    skipped = 0
    errors: list[str] = []

    for chunk_start in range(0, len(events), CHUNK_SIZE):
        chunk = events[chunk_start:chunk_start + CHUNK_SIZE]
        events_text = format_markets_for_llm(chunk)

        logger.info("Processing chunk %d-%d (%d events)...",
                     chunk_start + 1, min(chunk_start + CHUNK_SIZE, len(events)), len(chunk))
        batch = await extract_batch(events_text)
        logger.info("LLM extracted %d quests from chunk", len(batch.markets))

        for extracted in batch.markets:
            try:
                condition_id = extracted.condition_id
                market_info = condition_map.get(condition_id, {})
                raw_market = market_info.get("market_data", {})
                odds = parse_market_odds(raw_market, market_info.get("event_end_date"))

                existing = get_quest_by_condition_id(db, condition_id)

                # Skip non-binary / unparseable markets that aren't already tracked.
                if odds is None and not existing:
                    skipped += 1
                    logger.info("Skipping non-binary market %s ('%s')", condition_id, extracted.question[:50])
                    continue

                hero_ids: list[str] = []
                for eh in extracted.heroes:
                    hid = match_or_create_hero(
                        db, eh.name, eh.hero_type,
                        role=eh.role, ticker=eh.ticker,
                    )
                    if hid:
                        hero_ids.append(hid)

                if existing:
                    updated += 1
                    update_quest_market_data(
                        db, existing["quest_id"],
                        question=extracted.question,
                        description=extracted.description,
                        category=extracted.category,
                        confidence=extracted.confidence,
                        tags=extracted.tags,
                        hero_ids=hero_ids,
                        market=odds or {},
                        current_status=existing.get("status"),
                    )
                else:
                    created += 1
                    create_quest_from_polymarket(
                        db,
                        question=extracted.question,
                        description=extracted.description,
                        category=extracted.category,
                        confidence=extracted.confidence,
                        tags=extracted.tags,
                        hero_ids=hero_ids,
                        condition_id=condition_id,
                        source_url=market_info.get("event_slug", ""),
                        market=odds or {},
                    )
            except Exception as e:
                logger.warning("Error processing quest '%s': %s", extracted.question, e)
                errors.append(str(e))

    logger.info("Sync complete: created=%d updated=%d resolved=%d skipped=%d errors=%d",
                created, updated, resolved, skipped, len(errors))
    return {
        "created": created,
        "updated": updated,
        "resolved": resolved,
        "skipped": skipped,
        "errors": errors,
    }
