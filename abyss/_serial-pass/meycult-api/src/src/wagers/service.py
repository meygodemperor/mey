import logging
from datetime import datetime, timezone
from supabase import Client
from src.treasury import ledger

logger = logging.getLogger(__name__)

MIN_WAGER = 1
MAX_WAGER = 100000


def get_pending_wager(db: Client, quest_id: str, player_id: str) -> dict | None:
    res = (
        db.table("quest_wagers")
        .select("*")
        .eq("quest_id", quest_id)
        .eq("player_id", player_id)
        .eq("result", "PENDING")
        .execute()
    )
    return res.data[0] if res.data else None


def get_active_quest(db: Client, quest_id: str) -> dict | None:
    res = db.table("quests").select("*").eq("quest_id", quest_id).execute()
    return res.data[0] if res.data else None


def record_wager(
    db: Client,
    quest_id: str,
    player_id: str,
    outcome: str,
    amount: float,
    entry_probability: float,
    tx_hash: str,
    currency: str = "FATE",
    from_address: str = "",
) -> dict:
    """Insert a verified wager and credit the escrow ledger. For FATE the on-chain
    transfer to treasury is verified by the caller; for INFLUENCE the caller has
    already burned the stake."""
    row = {
        "quest_id": quest_id,
        "player_id": player_id,
        "outcome": outcome,
        "amount": amount,
        "entry_probability": entry_probability,
        "result": "PENDING",
        "tx_hash": tx_hash,
        "currency": currency,
        "from_address": from_address,
        "placed_at": datetime.now(timezone.utc).isoformat(),
    }
    res = db.table("quest_wagers").insert(row).execute()
    if not res.data:
        raise RuntimeError("Failed to insert wager")

    ledger.record(
        db, "CREDIT", currency, amount, "wager_escrow",
        reference_id=res.data[0]["wager_id"], tx_hash=tx_hash, account=player_id,
    )

    # Sweepstakes playthrough: Fate becomes redeemable once wagered
    if currency == "FATE":
        quest_player = db.table("players").select("total_fate_wagered").eq("id", player_id).execute()
        if quest_player.data:
            prior = float(quest_player.data[0].get("total_fate_wagered") or 0)
            db.table("players").update({"total_fate_wagered": prior + amount}).eq("id", player_id).execute()

    quest = get_active_quest(db, quest_id)
    if quest:
        db.table("quests").update({"engagement": (quest.get("engagement") or 0) + 1}).eq("quest_id", quest_id).execute()

    return res.data[0]
