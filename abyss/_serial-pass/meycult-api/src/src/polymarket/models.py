from pydantic import BaseModel
from typing import Any


class PMOutcome(BaseModel):
    outcome: str
    price: str


class PMMarket(BaseModel):
    condition_id: str = ""
    question: str | None = None
    outcomes: str = "[]"
    outcome_prices: str = ""
    volume: str = "0"
    volume_closed: str | None = None


class PMEvent(BaseModel):
    id: str
    title: str
    description: str | None = None
    slug: str
    events: list[dict[str, Any]] = []
    markets: list[dict[str, Any]] = []

    def get_primary_market(self) -> PMMarket | None:
        if not self.markets:
            return None
        for m in self.markets:
            if m.get("conditionId"):
                return PMMarket(
                    condition_id=m["conditionId"],
                    question=m.get("question"),
                    outcomes=m.get("outcomes", "[]"),
                    outcome_prices=m.get("outcomePrices", ""),
                    volume=m.get("volume", "0"),
                    volume_closed=m.get("volume_closed"),
                )
        return None


def parse_outcomes(outcomes_str: str) -> list[str]:
    try:
        import json
        return json.loads(outcomes_str)
    except (json.JSONDecodeError, TypeError):
        return [o.strip() for o in outcomes_str.split(",")]
