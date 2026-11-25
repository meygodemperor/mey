"""Resolution + parimutuel settlement.

- poll_resolutions: detect resolved Polymarket markets, set RESOLVED + outcome (no chain writes)
- settle_quest: parimutuel payout per currency with 5% fee on the losing pool
  * FATE  -> treasury transfers Fate; fee booked as withdrawable USDC-backed revenue
  * INFLUENCE (soulbound) -> treasury mints Influence payouts; 5% fee is deflationary
"""
import logging
from datetime import datetime, timezone
from supabase import Client
from src.polymarket.client import fetch_market_resolution
from src.chain.client import treasury_transfer_fate, treasury_mint_influence, get_tx_sender
from src.treasury import ledger
from src.config import settings

logger = logging.getLogger(__name__)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def poll_resolutions(db: Client) -> dict:
    quests = (
        db.table("quests")
        .select("quest_id, status")
        .eq("source_type", "polymarket")
        .in_("status", ["ACTIVE", "LOCKED", "RESOLVING"])
        .execute()
    ).data or []

    resolved = 0
    checked = 0
    for q in quests:
        qid = q["quest_id"]
        src = db.table("quest_sources").select("pm_slug, pm_condition_id").eq("quest_id", qid).execute().data
        if not src:
            continue
        slug = src[0].get("pm_slug")
        cid = src[0].get("pm_condition_id")
        if not slug or not cid:
            continue
        checked += 1
        try:
            outcome = await fetch_market_resolution(slug, cid)
        except Exception as e:
            logger.warning("resolution check failed for %s: %s", slug, e)
            continue
        if outcome in ("YES", "NO"):
            db.table("quests").update({
                "status": "RESOLVED",
                "resolution_outcome": outcome,
                "resolved_at": _now(),
            }).eq("quest_id", qid).execute()
            resolved += 1
            logger.info("Resolved quest %s -> %s", qid, outcome)

    return {"checked": checked, "resolved": resolved}


def _payout_address(w: dict) -> str | None:
    addr = w.get("from_address")
    if addr:
        return addr
    if w.get("tx_hash"):
        return get_tx_sender(w["tx_hash"])
    return None


def _pay(currency: str, address: str, amount: float) -> str:
    if currency == "FATE":
        return treasury_transfer_fate(address, amount)
    return treasury_mint_influence(address, amount)  # INFLUENCE soulbound -> mint


def _settle_pool(db: Client, quest_id: str, outcome: str, currency: str, wagers: list[dict]) -> dict:
    if not wagers:
        return {"currency": currency, "winners": 0, "losers": 0, "fee": 0}

    winners = [w for w in wagers if w["outcome"] == outcome]
    losers = [w for w in wagers if w["outcome"] != outcome]
    winning_pool = sum(float(w["amount"]) for w in winners)
    losing_pool = sum(float(w["amount"]) for w in losers)
    errors: list[str] = []

    # No winners or no losers -> refund every stake, no fee
    if winning_pool == 0 or losing_pool == 0:
        for w in wagers:
            stake = float(w["amount"])
            addr = _payout_address(w)
            if addr:
                try:
                    tx = _pay(currency, addr, stake)
                    ledger.record(db, "DEBIT", currency, stake, "wager_refund", reference_id=w["wager_id"], tx_hash=tx, account=w["player_id"])
                except Exception as e:
                    errors.append(str(e))
            db.table("quest_wagers").update({
                "result": "WON" if w in winners else "LOST",
                "payout": stake, "net_profit": 0, "fee_amount": 0, "resolved_at": _now(),
            }).eq("wager_id", w["wager_id"]).execute()
        return {"currency": currency, "refunded": len(wagers), "fee": 0, "errors": errors}

    fee = round(losing_pool * settings.fee_bps / 10000, 6)
    distributable = losing_pool - fee

    for w in winners:
        stake = float(w["amount"])
        winnings = distributable * (stake / winning_pool)
        payout = round(stake + winnings, 6)
        addr = _payout_address(w)
        if addr:
            try:
                tx = _pay(currency, addr, payout)
                ledger.record(db, "DEBIT", currency, payout, "wager_payout", reference_id=w["wager_id"], tx_hash=tx, account=w["player_id"])
            except Exception as e:
                errors.append(f"payout {w['wager_id']}: {e}")
        else:
            errors.append(f"no address for wager {w['wager_id']}")
        db.table("quest_wagers").update({
            "result": "WON", "payout": payout, "net_profit": round(winnings, 6),
            "fee_amount": 0, "resolved_at": _now(),
        }).eq("wager_id", w["wager_id"]).execute()

    for w in losers:
        db.table("quest_wagers").update({
            "result": "LOST", "payout": 0, "net_profit": -float(w["amount"]),
            "fee_amount": 0, "resolved_at": _now(),
        }).eq("wager_id", w["wager_id"]).execute()

    # Fee: remove from escrow liability; FATE also books withdrawable USDC-backed revenue
    ledger.record(db, "DEBIT", currency, fee, "fee_capture", reference_id=quest_id)
    if currency == "FATE":
        ledger.record(db, "CREDIT", "FATE", fee, "fee_revenue", reference_id=quest_id)

    return {"currency": currency, "winners": len(winners), "losers": len(losers),
            "winning_pool": winning_pool, "losing_pool": losing_pool, "fee": fee, "errors": errors}


def settle_quest(db: Client, quest_id: str) -> dict:
    quest = db.table("quests").select("*").eq("quest_id", quest_id).execute().data
    if not quest:
        return {"error": "quest not found"}
    quest = quest[0]
    if quest["status"] not in ("RESOLVED", "RESOLVING"):
        return {"error": f"quest status is {quest['status']}, must be RESOLVED"}
    outcome = quest.get("resolution_outcome")
    if outcome not in ("YES", "NO"):
        return {"error": "quest has no resolution_outcome"}

    wagers = (
        db.table("quest_wagers").select("*").eq("quest_id", quest_id).eq("result", "PENDING").execute()
    ).data or []

    fate_pool = [w for w in wagers if (w.get("currency") or "FATE") == "FATE"]
    inf_pool = [w for w in wagers if w.get("currency") == "INFLUENCE"]

    results = {
        "FATE": _settle_pool(db, quest_id, outcome, "FATE", fate_pool),
        "INFLUENCE": _settle_pool(db, quest_id, outcome, "INFLUENCE", inf_pool),
    }

    db.table("quests").update({"status": "SETTLED"}).eq("quest_id", quest_id).execute()
    logger.info("Settled %s (%s): %s", quest_id, outcome, results)
    return {"settled": True, "outcome": outcome, "pools": results}
