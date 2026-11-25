import os, json
from fastapi import APIRouter
from src.polymarket.client import fetch_top_events
from src.polymarket.formatter import format_markets_for_llm
from src.llm.extractor import extract_batch
from src.config import settings

router = APIRouter(tags=["debug"])


@router.get("/debug/env")
async def debug_env():
    keys = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY",
            "SUPABASE_JWT_SECRET", "SYNC_SECRET", "DEEPSEEK_API_KEY", "LLM_MODEL"]
    env = {}
    for k in keys:
        val = os.environ.get(k, "")
        env[k] = val[:20] + "..." if len(val) > 20 else (val or "<NOT SET>")
    return {"env": env}


@router.post("/debug/test-sync")
async def debug_test_sync():
    steps = {}
    
    try:
        events = await fetch_top_events(limit=settings.llm_batch_size)
        steps["pm_fetch"] = f"got {len(events)} events"
    except Exception as e:
        steps["pm_fetch"] = f"ERROR: {type(e).__name__}: {e}"
    
    if steps.get("pm_fetch", "").startswith("got"):
        try:
            text = format_markets_for_llm(events)
            steps["text_length"] = len(text)
        except Exception as e:
            steps["format"] = f"ERROR: {type(e).__name__}: {e}"
        
        try:
            batch = await extract_batch(text)
            steps["llm"] = f"got {len(batch.markets)} markets"
            if batch.markets:
                steps["first_market"] = batch.markets[0].question[:60]
        except Exception as e:
            steps["llm"] = f"ERROR: {type(e).__name__}: {e}"
    
    return steps
