import logging
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from src.auth import require_admin
from src.db import get_supabase
from src.resolution import service
from src.treasury import ledger
from src.chain.client import fate_balance, treasury_eth_balance
from src.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/resolve", tags=["resolution"])


class ManualResolveRequest(BaseModel):
    quest_id: str
    outcome: str  # YES | NO


@router.post("/poll")
async def poll(user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    return await service.poll_resolutions(db)


@router.post("/settle/{quest_id}")
async def settle(quest_id: str, user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    result = service.settle_quest(db, quest_id)
    if result.get("error"):
        raise HTTPException(400, result["error"])
    return result


@router.post("/manual")
async def manual_resolve(req: ManualResolveRequest, user: dict = Depends(require_admin)):
    if req.outcome not in ("YES", "NO"):
        raise HTTPException(400, "outcome must be YES or NO")
    db = get_supabase(service_role=True)
    from datetime import datetime, timezone
    db.table("quests").update({
        "status": "RESOLVED",
        "resolution_outcome": req.outcome,
        "resolved_at": datetime.now(timezone.utc).isoformat(),
    }).eq("quest_id", req.quest_id).execute()
    return service.settle_quest(db, req.quest_id)


@router.get("/treasury/status")
async def treasury_status(user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    bals = ledger.balances(db)
    fate_liab = ledger.fate_liability(db)
    fee_rev = ledger.fee_revenue_balance(db)
    on_chain_fate = fate_balance(settings.treasury_address) if settings.treasury_address else 0
    return {
        "treasury_address": settings.treasury_address,
        "on_chain_fate": on_chain_fate,
        "on_chain_eth": treasury_eth_balance(),
        "ledger_fate": bals.get("FATE", 0),
        "ledger_usdc": bals.get("USDC", 0),
        "escrow_liability": fate_liab,
        "withdrawable_fee_revenue": fee_rev,
    }
