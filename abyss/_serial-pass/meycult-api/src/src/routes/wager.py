import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from src.auth import require_user
from src.db import get_supabase
from src.config import settings
from src.chain.client import verify_fate_transfer, influence_balance, treasury_burn_influence
from src.wagers import service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/wager", tags=["wager"])


class PlaceWagerRequest(BaseModel):
    quest_id: str
    outcome: str  # YES | NO
    amount: float
    entry_probability: float
    currency: str = "FATE"     # FATE | INFLUENCE
    tx_hash: str = ""          # required for FATE (transfer to treasury)
    from_address: str


class WagerResponse(BaseModel):
    wager_id: str
    status: str
    amount: float
    outcome: str
    currency: str


def _closed(quest: dict) -> bool:
    ci = quest.get("closes_in")
    if not ci:
        return False
    try:
        return datetime.fromisoformat(ci.replace("Z", "+00:00")) <= datetime.now(timezone.utc)
    except (ValueError, AttributeError):
        return False


def _owns_wallet(db, player_id: str, address: str) -> bool:
    res = db.table("wallet_addresses").select("id").eq("player_id", player_id).ilike("address", address).execute()
    return bool(res.data)


@router.post("/place", response_model=WagerResponse)
async def place_wager(req: PlaceWagerRequest, user: dict = Depends(require_user)):
    player_id = user.get("sub")
    if not player_id:
        raise HTTPException(401, "Invalid token")

    if req.outcome not in ("YES", "NO"):
        raise HTTPException(400, "outcome must be YES or NO")
    if req.currency not in ("FATE", "INFLUENCE"):
        raise HTTPException(400, "currency must be FATE or INFLUENCE")
    if req.amount < service.MIN_WAGER or req.amount > service.MAX_WAGER:
        raise HTTPException(400, f"amount must be {service.MIN_WAGER}-{service.MAX_WAGER}")

    db = get_supabase(service_role=True)

    quest = service.get_active_quest(db, req.quest_id)
    if not quest:
        raise HTTPException(404, "Quest not found")
    if quest.get("status") != "ACTIVE":
        raise HTTPException(400, f"Quest is {quest.get('status')}, not open for wagers")
    if _closed(quest):
        raise HTTPException(400, "Quest deadline has passed")

    if service.get_pending_wager(db, req.quest_id, player_id):
        raise HTTPException(400, "You already have a pending wager on this quest")

    if req.currency == "FATE":
        if not req.tx_hash:
            raise HTTPException(400, "tx_hash required for Fate wagers")
        dup = db.table("quest_wagers").select("wager_id").eq("tx_hash", req.tx_hash).execute()
        if dup.data:
            raise HTTPException(400, "This transaction was already used")
        result = verify_fate_transfer(req.tx_hash, req.from_address, req.amount)
        if not result.get("ok"):
            raise HTTPException(400, f"On-chain verification failed: {result.get('reason')}")
        tx_hash = req.tx_hash
    else:
        # Influence is soulbound -> gasless backend burn from the user's linked wallet
        if not _owns_wallet(db, player_id, req.from_address):
            raise HTTPException(400, "Wallet not linked to your account")
        bal = influence_balance(req.from_address)
        if bal + 1e-9 < req.amount:
            raise HTTPException(400, f"Insufficient Influence ({bal} < {req.amount})")
        try:
            tx_hash = treasury_burn_influence(req.from_address, req.amount)
        except Exception as e:
            raise HTTPException(500, f"Influence burn failed: {e}")

    wager = service.record_wager(
        db, req.quest_id, player_id, req.outcome,
        req.amount, req.entry_probability, tx_hash, currency=req.currency,
        from_address=req.from_address,
    )
    return WagerResponse(
        wager_id=wager["wager_id"], status="PENDING",
        amount=req.amount, outcome=req.outcome, currency=req.currency,
    )


@router.get("/treasury")
async def treasury_info():
    """Public: expose the treasury address the frontend must transfer Fate to."""
    return {
        "treasury_address": settings.treasury_address,
        "fate_contract": settings.fate_contract,
        "influence_contract": settings.influence_contract,
        "chain_id": settings.chain_id,
    }
