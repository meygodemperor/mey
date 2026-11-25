import httpx

GAMMA_API_BASE = "https://gamma-api.polymarket.com"


async def fetch_top_events(limit: int = 30, tag_slug: str | None = None) -> list[dict]:
    params = {
        "active": "true",
        "closed": "false",
        "order": "volume24hr",
        "ascending": "false",
        "limit": str(limit),
    }
    if tag_slug:
        params["tag_slug"] = tag_slug

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(f"{GAMMA_API_BASE}/events", params=params)
        resp.raise_for_status()
        data = resp.json()
        # Filter to only events with at least one market that has a conditionId
        return [e for e in data if any(m.get("conditionId") for m in e.get("markets", []))]


async def fetch_event_by_slug(slug: str) -> dict | None:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(f"{GAMMA_API_BASE}/events", params={"slug": slug})
        resp.raise_for_status()
        data = resp.json()
        return data[0] if data else None


async def fetch_market_resolution(slug: str, condition_id: str) -> str | None:
    """Return 'YES' / 'NO' if the market has resolved, else None.

    A Polymarket binary market resolves with outcomePrices -> ["1","0"] (YES)
    or ["0","1"] (NO) and closed=true / umaResolutionStatus=resolved.
    """
    import json

    event = await fetch_event_by_slug(slug)
    if not event:
        return None

    market = None
    for m in event.get("markets", []):
        if m.get("conditionId") == condition_id:
            market = m
            break
    if market is None:
        return None

    closed = market.get("closed") is True
    uma = str(market.get("umaResolutionStatus", "")).lower()
    if not closed and uma != "resolved":
        return None

    try:
        outcomes = json.loads(market.get("outcomes", "[]"))
        prices = [float(p) for p in json.loads(market.get("outcomePrices", "[]"))]
    except (json.JSONDecodeError, TypeError, ValueError):
        return None

    if len(outcomes) != len(prices) or not prices:
        return None

    lowered = [str(o).strip().lower() for o in outcomes]
    if set(lowered) != {"yes", "no"}:
        return None

    winning_idx = max(range(len(prices)), key=lambda i: prices[i])
    if prices[winning_idx] < 0.99:
        return None  # not definitively resolved

    return "YES" if lowered[winning_idx] == "yes" else "NO"
