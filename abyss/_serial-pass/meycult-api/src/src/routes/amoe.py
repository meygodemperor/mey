import logging
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from src.auth import require_user
from src.db import get_supabase
from src.config import settings
from src.chain.client import treasury_mint_influence
from src.treasury import ledger

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/amoe", tags=["amoe"])


class ClaimRequest(BaseModel):
    to_address: str


@router.get("/status")
async def amoe_status(user: dict = Depends(require_user)):
    """Whether the daily free-Influence AMOE has been claimed today."""
    db = get_supabase(service_role=True)
    today = date.today().isoformat()
    res = (
        db.table("amoe_claims").select("claim_id")
        .eq("player_id", user["sub"]).eq("method", "daily_faucet").eq("claim_date", today).execute()
    )
    return {"claimed_today": bool(res.data), "daily_amount": settings.amoe_daily_influence, "token": "INFLUENCE"}


@router.post("/claim")
async def amoe_claim(req: ClaimRequest, user: dict = Depends(require_user)):
    """Free daily Influence (Alternative Method of Entry) — no purchase required.

    Influence is the free play token; keeping Fate purchase/bonus-only preserves the
    1:1 USDC peg on the redeemable sweeps token.
    """
    player_id = user["sub"]
    db = get_supabase(service_role=True)
    today = date.today().isoformat()

    existing = (
        db.table("amoe_claims").select("claim_id")
        .eq("player_id", player_id).eq("method", "daily_faucet").eq("claim_date", today).execute()
    )
    if existing.data:
        raise HTTPException(400, "Daily free Influence already claimed today")

    amount = settings.amoe_daily_influence
    try:
        tx = treasury_mint_influence(req.to_address, amount)
    except Exception as e:
        raise HTTPException(500, f"Faucet mint failed: {e}")

    db.table("amoe_claims").insert({
        "player_id": player_id, "method": "daily_faucet", "amount": amount,
        "tx_hash": tx, "claim_date": today,
    }).execute()
    ledger.record(db, "DEBIT", "INFLUENCE", amount, "amoe_faucet", tx_hash=tx, account=player_id)
    return {"status": "claimed", "amount": amount, "tx_hash": tx, "token": "INFLUENCE"}


@router.get("/mail-in")
async def mail_in_info():
    """Free postal Alternative Method of Entry details (no purchase necessary)."""
    return {
        "instructions": (
            "No purchase necessary. To request free Influence by mail, send a hand-written "
            "3x5 card with your name, account email, and wallet address to the address below. "
            "Limit one request per outer envelope. Allow 2-4 weeks for processing."
        ),
        "address": "MeyCult AMOE, PO Box (TBD), (configure before mainnet)",
        "note": "Mail-in entries receive the same Influence value as the daily faucet.",
    }
