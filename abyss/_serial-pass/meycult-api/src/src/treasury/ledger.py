import logging
from supabase import Client

logger = logging.getLogger(__name__)


def record(
    db: Client,
    direction: str,
    token: str,
    amount: float,
    category: str,
    reference_id: str | None = None,
    tx_hash: str | None = None,
    account: str | None = None,
    notes: str | None = None,
) -> None:
    """Append a treasury ledger entry. direction: CREDIT (in) / DEBIT (out)."""
    try:
        db.table("treasury_ledger").insert({
            "direction": direction,
            "token": token,
            "amount": amount,
            "category": category,
            "reference_id": reference_id,
            "tx_hash": tx_hash,
            "account": account,
            "notes": notes,
        }).execute()
    except Exception as e:
        logger.warning("Ledger write failed (%s/%s %s): %s", direction, token, category, e)


def balances(db: Client) -> dict:
    """Compute net treasury balances per token from the ledger."""
    rows = db.table("treasury_ledger").select("direction, token, amount").execute().data or []
    out = {"FATE": 0.0, "USDC": 0.0}
    for r in rows:
        amt = float(r["amount"])
        sign = 1 if r["direction"] == "CREDIT" else -1
        out[r["token"]] = out.get(r["token"], 0.0) + sign * amt
    return out


def fate_liability(db: Client) -> float:
    """Outstanding escrow liability = wager stakes in, minus payouts, refunds, and fee captured."""
    rows = db.table("treasury_ledger").select("category, direction, amount, token").execute().data or []
    escrow = 0.0
    for r in rows:
        if r["token"] != "FATE":
            continue
        cat, direction, amt = r["category"], r["direction"], float(r["amount"])
        if cat == "wager_escrow" and direction == "CREDIT":
            escrow += amt
        elif cat in ("wager_payout", "wager_refund", "fee_capture") and direction == "DEBIT":
            escrow -= amt
    return max(escrow, 0.0)


def fee_revenue_balance(db: Client) -> float:
    """Withdrawable house fee revenue = fees booked minus fees withdrawn."""
    rows = db.table("treasury_ledger").select("category, direction, amount, token").execute().data or []
    revenue = 0.0
    for r in rows:
        if r["token"] != "FATE":
            continue
        cat, direction, amt = r["category"], r["direction"], float(r["amount"])
        if cat == "fee_revenue" and direction == "CREDIT":
            revenue += amt
        elif cat == "fee_withdrawal" and direction == "DEBIT":
            revenue -= amt
    return max(revenue, 0.0)
