import json
from src.polymarket.models import parse_outcomes
from src.polymarket.client import GAMMA_API_BASE


def _load_json_list(value) -> list:
    if isinstance(value, list):
        return value
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return []


def parse_market_odds(market: dict, fallback_end_date: str | None = None) -> dict | None:
    """Parse a Polymarket market into normalized odds/volume/deadline.

    Returns None if the market is not a binary Yes/No market (multi-outcome
    or unparseable markets are skipped for MVP).
    """
    outcomes = _load_json_list(market.get("outcomes", "[]"))
    prices = _load_json_list(market.get("outcomePrices", "[]"))
    if not outcomes or not prices or len(outcomes) != len(prices):
        return None

    lowered = [str(o).strip().lower() for o in outcomes]
    if set(lowered) != {"yes", "no"}:
        return None  # not binary

    try:
        yes_idx = lowered.index("yes")
        no_idx = lowered.index("no")
        yes_price = float(prices[yes_idx])
        no_price = float(prices[no_idx])
    except (ValueError, IndexError, TypeError):
        return None

    yes_prob = round(yes_price * 100)
    no_prob = round(no_price * 100)
    if yes_prob + no_prob == 0:
        yes_prob, no_prob = 50, 50

    volume = market.get("volumeNum")
    if volume is None:
        try:
            volume = float(market.get("volume", 0) or 0)
        except (ValueError, TypeError):
            volume = 0
    volume = int(volume)
    yes_volume = int(volume * yes_price)
    no_volume = max(volume - yes_volume, 0)

    end_date = market.get("endDate") or market.get("endDateIso") or fallback_end_date

    return {
        "yes_probability": yes_prob,
        "no_probability": no_prob,
        "volume": volume,
        "yes_volume": yes_volume,
        "no_volume": no_volume,
        "closes_in": end_date,
    }


def format_markets_for_llm(events: list[dict]) -> str:
    lines = []
    for i, event in enumerate(events, 1):
        title = event.get("title", "Untitled")
        description = event.get("description", "")
        slug = event.get("slug", "")
        markets = event.get("markets", [])
        primary = None
        for m in markets:
            if m.get("conditionId"):
                primary = m
                break

        if not primary:
            continue

        condition_id = primary.get("conditionId", "")
        question = primary.get("question", title)
        outcomes_str = primary.get("outcomes", "[]")
        outcomes = parse_outcomes(outcomes_str)
        outcome_prices = primary.get("outcomePrices", "")
        volume = primary.get("volume", "0")
        volume_24hr = event.get("volume24hr", primary.get("volume", "0"))

        lines.append(f"EVENT {i}:")
        lines.append(f"  condition_id: {condition_id}")
        lines.append(f"  question: {question}")
        lines.append(f"  description: {description[:200]}")
        lines.append(f"  outcomes: {', '.join(outcomes)}")
        lines.append(f"  prices: {outcome_prices}")
        lines.append(f"  volume: {volume}")
        lines.append(f"  volume_24hr: {volume_24hr}")
        lines.append(f"  url: {GAMMA_API_BASE}/events/{slug}")
        lines.append("")

    return "\n".join(lines)


def build_condition_id_map(events: list[dict]) -> dict[str, dict]:
    mapping: dict[str, dict] = {}
    for event in events:
        slug = event.get("slug", "")
        title = event.get("title", "")
        description = event.get("description", "")
        event_end = event.get("endDate")
        for m in event.get("markets", []):
            cid = m.get("conditionId")
            if cid:
                mapping[cid] = {
                    "event_slug": slug,
                    "event_title": title,
                    "event_description": description,
                    "event_end_date": event_end,
                    "market_data": m,
                }
    return mapping
