import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from src.auth import require_user, require_admin
from src.db import get_supabase
from src.config import settings
from src.chain.client import verify_usdc_payment
from src.store import service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/store", tags=["store"])


class PurchaseRequest(BaseModel):
    pack_id: str
    tx_hash: str
    from_address: str


class ReleaseLootRequest(BaseModel):
    pack_id: str
    item_id: str
    item_name: str
    item_type: str = "cosmetic"
    rarity: str = "common"


@router.get("/packs")
async def get_packs():
    db = get_supabase(service_role=True)
    return {"packs": service.list_packs(db), "usdc_contract": settings.usdc_contract,
            "treasury_address": settings.treasury_address, "chain_id": settings.chain_id}


@router.get("/purchases")
async def my_purchases(user: dict = Depends(require_user)):
    db = get_supabase(service_role=True)
    pid = user["sub"]
    return {"purchases": service.list_purchases(db, pid), "loot": service.player_loot(db, pid)}


@router.post("/purchase/verify")
async def verify_purchase(req: PurchaseRequest, user: dict = Depends(require_user)):
    player_id = user["sub"]
    db = get_supabase(service_role=True)

    pack = service.get_pack(db, req.pack_id)
    if not pack:
        raise HTTPException(404, "Pack not found")

    if service.already_purchased(db, player_id, req.pack_id):
        raise HTTPException(400, "You have already purchased this pack (one-time only)")

    dup = db.table("store_purchases").select("purchase_id").eq("tx_hash", req.tx_hash).execute()
    if dup.data:
        raise HTTPException(400, "This transaction was already used")

    result = verify_usdc_payment(req.tx_hash, req.from_address, float(pack["price_usd"]))
    if not result.get("ok"):
        raise HTTPException(400, f"Payment verification failed: {result.get('reason')}")

    outcome = service.fulfill_purchase(db, player_id, pack, req.from_address, req.tx_hash)
    return {"status": "ok", **outcome}


# ---- admin ----

@router.get("/admin/fulfillments")
async def pending_fulfillments(user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    res = (
        db.table("store_purchases").select("*")
        .eq("fulfillment_status", "pending_manual")
        .order("purchased_at").execute()
    )
    return {"pending": res.data or []}


@router.post("/admin/fulfill/{purchase_id}")
async def mark_fulfilled(purchase_id: str, user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    db.table("store_purchases").update({"fulfillment_status": "fulfilled"}).eq("purchase_id", purchase_id).execute()
    return {"status": "fulfilled"}


@router.post("/admin/loot/release")
async def release_loot(req: ReleaseLootRequest, user: dict = Depends(require_admin)):
    db = get_supabase(service_role=True)
    row = {
        "pack_id": req.pack_id,
        "item_id": req.item_id,
        "item_name": req.item_name,
        "item_type": req.item_type,
        "rarity": req.rarity,
        "released_at": datetime.now(timezone.utc).isoformat(),
    }
    res = db.table("pack_loot").insert(row).execute()
    return {"status": "released", "loot": res.data[0] if res.data else None}
