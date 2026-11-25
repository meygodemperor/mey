import logging
from datetime import datetime, timezone
from supabase import Client
from src.chain.client import verify_usdc_payment, treasury_transfer_fate, treasury_mint_influence
from src.treasury import ledger

logger = logging.getLogger(__name__)


def list_packs(db: Client) -> list[dict]:
    res = db.table("store_packs").select("*").eq("active", True).order("sort_order").execute()
    return res.data or []


def get_pack(db: Client, pack_id: str) -> dict | None:
    res = db.table("store_packs").select("*").eq("pack_id", pack_id).execute()
    return res.data[0] if res.data else None


def already_purchased(db: Client, player_id: str, pack_id: str) -> bool:
    res = (
        db.table("store_purchases").select("purchase_id")
        .eq("player_id", player_id).eq("pack_id", pack_id).execute()
    )
    return bool(res.data)


def list_purchases(db: Client, player_id: str) -> list[dict]:
    res = db.table("store_purchases").select("*").eq("player_id", player_id).order("purchased_at", desc=True).execute()
    return res.data or []


def player_loot(db: Client, player_id: str) -> list[dict]:
    """Retroactive loot: all pack_loot for tiers/packs the player has purchased."""
    purchases = db.table("store_purchases").select("pack_id").eq("player_id", player_id).execute().data or []
    pack_ids = list({p["pack_id"] for p in purchases})
    if not pack_ids:
        return []
    return db.table("pack_loot").select("*").in_("pack_id", pack_ids).execute().data or []


def fulfill_purchase(
    db: Client,
    player_id: str,
    pack: dict,
    buyer_address: str,
    tx_hash: str,
) -> dict:
    """Deliver Fate (transfer) + Influence (mint) and record the purchase.

    Assumes the USDC payment tx has already been verified by the caller.
    """
    influence = float(pack["influence"])
    fate = float(pack["fate"])

    fate_tx = None
    inf_tx = None
    errors = []

    if fate > 0:
        try:
            fate_tx = treasury_transfer_fate(buyer_address, fate)
            ledger.record(db, "DEBIT", "FATE", fate, "store_fate_delivery", reference_id=pack["pack_id"], tx_hash=fate_tx, account=player_id)
        except Exception as e:
            errors.append(f"fate delivery: {e}")

    if influence > 0:
        try:
            inf_tx = treasury_mint_influence(buyer_address, influence)
        except Exception as e:
            errors.append(f"influence mint: {e}")

    # USDC received backs the Fate delivered (reserve credit)
    ledger.record(db, "CREDIT", "USDC", float(pack["price_usd"]), "store_purchase", reference_id=pack["pack_id"], tx_hash=tx_hash, account=player_id)

    row = {
        "player_id": player_id,
        "pack_id": pack["pack_id"],
        "usdc_amount": pack["price_usd"],
        "influence_amount": influence,
        "fate_amount": fate,
        "tx_hash": tx_hash,
        "merch_item": pack.get("merch_item"),
        "fulfillment_status": "pending_manual" if pack.get("merch_item") else "digital_only",
        "purchased_at": datetime.now(timezone.utc).isoformat(),
    }
    res = db.table("store_purchases").insert(row).execute()

    return {
        "purchase_id": res.data[0]["purchase_id"] if res.data else None,
        "fate_tx": fate_tx,
        "influence_tx": inf_tx,
        "merch_item": pack.get("merch_item"),
        "errors": errors,
    }
