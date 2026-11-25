import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from src.auth import require_user, require_admin
from src.db import get_supabase
from src.config import settings
from src.chain.client import verify_fate_transfer, treasury_burn_fate, get_w3, from_wei, fate_balance
from src.treasury import ledger

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/redemption", tags=["redemption"])


class RedemptionRequest(BaseModel):
    fate_amount: float
    tx_hash: str          # user's Fate transfer to treasury
    from_address: str


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _redeemable_fate(db, player_id: str, address: str) -> float:
    """Sweepstakes playthrough: only Fate that has been wagered at least once is redeemable."""
    p = db.table("players").select("total_fate_wagered, total_fate_redeemed").eq("id", player_id).execute().data
    wagered = float(p[0].get("total_fate_wagered") or 0) if p else 0
    redeemed = float(p[0].get("total_fate_redeemed") or 0) if p else 0
    played_through = max(wagered - redeemed, 0)
    on_chain = fate_balance(address) if address else 0
    return min(played_through, on_chain)


@router.get("/eligibility")
async def eligibility(from_address: str, user: dict = Depends(require_user)):
    db = get_supabase(service_role=True)
    redeemable = _redeemable_fate(db, user["sub"], from_address)
    return {"redeemable_fate": redeemable, "minimum": settings.redemption_min_fate}


@router.post("/request")
async def request_redemption(req: RedemptionRequest, user: dict = Depends(require_user)):
    player_id = user["sub"]
    db = get_supabase(service_role=True)

    if req.fate_amount < settings.redemption_min_fate:
        raise HTTPException(400, f"Minimum redemption is {settings.redemption_min_fate} Fate")

    # Sweepstakes: enforce playthrough — only wagered Fate is redeemable
    redeemable = _redeemable_fate(db, player_id, req.from_address)
    if req.fate_amount > redeemable + 1e-9:
        raise HTTPException(400, f"Only {redeemable:.2f} Fate is redeemable (must be played through at least once)")

    # one pending at a time
    pending = (
        db.table("redemptions").select("redemption_id")
        .eq("player_id", player_id).in_("status", ["pending", "approved_burn", "burned"]).execute()
    )
    if pending.data:
        raise HTTPException(400, "You already have a redemption in progress")

    dup = db.table("redemptions").select("redemption_id").eq("burn_tx_hash", req.tx_hash).execute()
    if dup.data:
        raise HTTPException(400, "This transaction was already used")

    result = verify_fate_transfer(req.tx_hash, req.from_address, req.fate_amount)
    if not result.get("ok"):
        raise HTTPException(400, f"Fate transfer verification failed: {result.get('reason')}")

    row = {
        "player_id": player_id,
        "fate_burned": req.fate_amount,
        "burn_tx_hash": req.tx_hash,
        "status": "pending",
        "requested_at": _now(),
    }
    res = db.table("redemptions").insert(row).execute()
    ledger.record(db, "CREDIT", "FATE", req.fate_amount, "redemption_received",
                  reference_id=res.data[0]["redemption_id"], tx_hash=req.tx_hash, account=player_id)
    return {"status": "pending", "redemption_id": res.data[0]["redemption_id"]}


@router.get("/mine")
async def my_redemptions(user: dict = Depends(require_user)):
    db = get_supabase(service_role=True)
    res = db.table("redemptions").select("*").eq("player_id", user["sub"]).order("requested_at", desc=True).execute()
    return {"redemptions": res.data or []}


# ---- admin queue ----

@router.get("/admin/queue")
async def redemption_queue(user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    res = db.table("redemptions").select("*").in_("status", ["pending", "approved_burn", "burned"]).order("requested_at").execute()
    return {"queue": res.data or []}


@router.post("/admin/{redemption_id}/approve")
async def approve_redemption(redemption_id: str, user: dict = Depends(require_admin)):
    """Burn the received Fate and pay 1:1 USDC to the user (manual approval)."""
    db = get_supabase(service_role=True)
    r = db.table("redemptions").select("*").eq("redemption_id", redemption_id).execute().data
    if not r:
        raise HTTPException(404, "not found")
    r = r[0]
    if r["status"] not in ("pending",):
        raise HTTPException(400, f"status is {r['status']}")

    fate = float(r["fate_burned"])

    # Solvency: never pay out more USDC than reserve minus outstanding liabilities
    bals = ledger.balances(db)
    if bals.get("USDC", 0) < fate:
        raise HTTPException(400, f"Insufficient USDC reserve ({bals.get('USDC',0)}) for {fate} payout")

    # Burn the Fate held in treasury (reduces supply, releasing backing)
    try:
        burn_tx = treasury_burn_fate(fate)
    except Exception as e:
        raise HTTPException(500, f"burn failed: {e}")
    ledger.record(db, "DEBIT", "FATE", fate, "redemption_burn", reference_id=redemption_id, tx_hash=burn_tx)

    # USDC payout is executed manually to the user's wallet (record intent).
    # (Automated USDC send can be added once a USDC-funded treasury is live.)
    db.table("redemptions").update({
        "status": "burned",
        "usdc_sent": fate,
        "approved_at": _now(),
    }).eq("redemption_id", redemption_id).execute()
    ledger.record(db, "DEBIT", "USDC", fate, "redemption_payout", reference_id=redemption_id, account=r["player_id"])

    # Advance playthrough counter so redeemed Fate can't be redeemed again
    p = db.table("players").select("total_fate_redeemed").eq("id", r["player_id"]).execute().data
    if p:
        prior = float(p[0].get("total_fate_redeemed") or 0)
        db.table("players").update({"total_fate_redeemed": prior + fate}).eq("id", r["player_id"]).execute()

    return {"status": "burned", "usdc_to_send": fate, "burn_tx": burn_tx,
            "note": "Send USDC to the user's wallet, then mark paid."}


@router.post("/admin/{redemption_id}/paid")
async def mark_paid(redemption_id: str, payout_tx_hash: str = "", user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    db.table("redemptions").update({
        "status": "paid", "payout_tx_hash": payout_tx_hash, "paid_at": _now(),
    }).eq("redemption_id", redemption_id).execute()
    return {"status": "paid"}


# ---- fee withdrawal (house revenue) ----

fee_router = APIRouter(prefix="/fee", tags=["fee"])


@fee_router.get("/revenue")
async def fee_revenue(user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    return {
        "withdrawable_fate": ledger.fee_revenue_balance(db),
        "escrow_liability": ledger.fate_liability(db),
    }


class FeeWithdrawRequest(BaseModel):
    amount: float


@fee_router.post("/withdraw")
async def withdraw_fees(req: FeeWithdrawRequest, user: dict = Depends(require_admin)):
    """Burn fee-Fate (releasing its USDC backing) up to accrued revenue, then send USDC to the house wallet."""
    db = get_supabase(service_role=True)
    available = ledger.fee_revenue_balance(db)
    if req.amount <= 0 or req.amount > available + 1e-9:
        raise HTTPException(400, f"amount must be 0 < x <= {available}")

    try:
        burn_tx = treasury_burn_fate(req.amount)
    except Exception as e:
        raise HTTPException(500, f"burn failed: {e}")

    ledger.record(db, "DEBIT", "FATE", req.amount, "fee_withdrawal", tx_hash=burn_tx, notes="house revenue withdrawal")

    # Automated USDC payout to the house wallet (capped at burned fee-Fate, 1:1)
    payout_tx = None
    status = "completed"
    if settings.house_wallet:
        from src.chain.client import treasury_transfer_usdc
        try:
            payout_tx = treasury_transfer_usdc(settings.house_wallet, req.amount)
            ledger.record(db, "DEBIT", "USDC", req.amount, "fee_payout", tx_hash=payout_tx, account=settings.house_wallet)
        except Exception as e:
            status = "burned_pending_usdc"
            logger.warning("Fee USDC payout failed: %s", e)
    else:
        status = "burned_pending_usdc"

    row = {
        "fate_burned": req.amount, "usdc_sent": req.amount, "burn_tx_hash": burn_tx,
        "payout_tx_hash": payout_tx, "status": "completed" if status == "completed" else "approved",
        "requested_at": _now(), "completed_at": _now() if status == "completed" else None,
        "notes": None if status == "completed" else "USDC send pending (set HOUSE_WALLET or send manually)",
    }
    db.table("fee_withdrawals").insert(row).execute()
    return {"status": status, "burned": req.amount, "usdc_sent": req.amount if payout_tx else 0,
            "burn_tx": burn_tx, "payout_tx": payout_tx, "house_wallet": settings.house_wallet or None}
