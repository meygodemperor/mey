"""On-chain client for the custodial treasury (Base Sepolia).

Verifies user Fate transfers into the treasury and executes treasury payouts
(Fate transfers to winners, burns for redemption/fee withdrawal, Influence mints).
All amounts are in whole tokens (18 decimals applied internally).
"""
import logging
from web3 import Web3
from src.config import settings
from src.chain.abis import ERC20_ABI, INFLUENCE_ABI, TRANSFER_TOPIC

logger = logging.getLogger(__name__)

DECIMALS = 10**18


def get_w3() -> Web3:
    return Web3(Web3.HTTPProvider(settings.base_rpc))


def to_wei(amount: float) -> int:
    return int(round(amount * DECIMALS))


def from_wei(amount: int) -> float:
    return amount / DECIMALS


def _fate(w3: Web3):
    return w3.eth.contract(address=Web3.to_checksum_address(settings.fate_contract), abi=ERC20_ABI)


def _influence(w3: Web3):
    return w3.eth.contract(address=Web3.to_checksum_address(settings.influence_contract), abi=INFLUENCE_ABI)


def fate_balance(address: str) -> float:
    w3 = get_w3()
    bal = _fate(w3).functions.balanceOf(Web3.to_checksum_address(address)).call()
    return from_wei(bal)


def influence_balance(address: str) -> float:
    w3 = get_w3()
    bal = _influence(w3).functions.balanceOf(Web3.to_checksum_address(address)).call()
    return from_wei(bal)


def verify_fate_transfer(tx_hash: str, expected_from: str, min_amount: float) -> dict:
    """Verify a Fate ERC-20 transfer into the treasury.

    Returns {ok, amount, from, to, reason}. ok=True only if the tx is mined,
    successful, is a Fate Transfer to the treasury from expected_from for >= min_amount.
    """
    w3 = get_w3()
    try:
        receipt = w3.eth.get_transaction_receipt(tx_hash)
    except Exception as e:
        return {"ok": False, "reason": f"receipt not found: {e}"}

    if receipt.get("status") != 1:
        return {"ok": False, "reason": "transaction failed"}

    treasury = Web3.to_checksum_address(settings.treasury_address)
    expected_from = Web3.to_checksum_address(expected_from)
    fate = _fate(w3)

    try:
        transfers = fate.events.Transfer().process_receipt(receipt, errors=1)  # DISCARD unrelated logs
    except Exception as e:
        return {"ok": False, "reason": f"could not decode logs: {e}"}

    for ev in transfers:
        args = ev["args"]
        frm = Web3.to_checksum_address(args["from"])
        to = Web3.to_checksum_address(args["to"])
        if to == treasury and frm == expected_from:
            amount = from_wei(args["value"])
            if amount + 1e-9 >= min_amount:
                return {"ok": True, "amount": amount, "from": frm, "to": to}
            return {"ok": False, "reason": f"amount {amount} < expected {min_amount}"}

    return {"ok": False, "reason": "no matching Fate transfer to treasury found"}


def _send(w3: Web3, contract_fn) -> str:
    acct = w3.eth.account.from_key(settings.treasury_private_key)
    tx = contract_fn.build_transaction({
        "from": acct.address,
        "nonce": w3.eth.get_transaction_count(acct.address),
        "chainId": settings.chain_id,
    })
    # Let node estimate gas; add headroom
    try:
        tx["gas"] = int(w3.eth.estimate_gas(tx) * 1.3)
    except Exception:
        tx["gas"] = 200000
    signed = acct.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    return tx_hash.hex()


def treasury_transfer_fate(to: str, amount: float) -> str:
    if settings.treasury_mode == "cdp":
        from src.chain import cdp
        return cdp.transfer_fate(to, amount)
    w3 = get_w3()
    fn = _fate(w3).functions.transfer(Web3.to_checksum_address(to), to_wei(amount))
    return _send(w3, fn)


def treasury_transfer_usdc(to: str, amount_usd: float) -> str:
    """Send USDC (6 decimals) from the treasury to an address (e.g., fee payout)."""
    if settings.treasury_mode == "cdp":
        from src.chain import cdp
        return cdp.transfer_usdc(to, amount_usd)
    w3 = get_w3()
    usdc = w3.eth.contract(address=Web3.to_checksum_address(settings.usdc_contract), abi=ERC20_ABI)
    units = int(round(amount_usd * (10 ** settings.usdc_decimals)))
    fn = usdc.functions.transfer(Web3.to_checksum_address(to), units)
    return _send(w3, fn)


def treasury_mint_influence(to: str, amount: float) -> str:
    if settings.treasury_mode == "cdp":
        from src.chain import cdp
        return cdp.mint_influence(to, amount)
    w3 = get_w3()
    fn = _influence(w3).functions.mint(Web3.to_checksum_address(to), to_wei(amount))
    return _send(w3, fn)


def treasury_burn_influence(from_addr: str, amount: float) -> str:
    """Burn Influence from a user's wallet (BURNER_ROLE). Used for Influence wagers (soulbound)."""
    if settings.treasury_mode == "cdp":
        from src.chain import cdp
        return cdp.burn_influence(from_addr, amount)
    w3 = get_w3()
    fn = _influence(w3).functions.burn(Web3.to_checksum_address(from_addr), to_wei(amount))
    return _send(w3, fn)


def treasury_burn_fate(amount: float) -> str:
    if settings.treasury_mode == "cdp":
        from src.chain import cdp
        return cdp.burn_fate(amount)
    w3 = get_w3()
    fn = _fate(w3).functions.burn(to_wei(amount))
    return _send(w3, fn)


def verify_usdc_payment(tx_hash: str, expected_from: str, min_usd: float) -> dict:
    """Verify a USDC (6-decimal) transfer into the treasury for at least min_usd."""
    w3 = get_w3()
    try:
        receipt = w3.eth.get_transaction_receipt(tx_hash)
    except Exception as e:
        return {"ok": False, "reason": f"receipt not found: {e}"}
    if receipt.get("status") != 1:
        return {"ok": False, "reason": "transaction failed"}

    treasury = Web3.to_checksum_address(settings.treasury_address)
    expected_from = Web3.to_checksum_address(expected_from)
    usdc = w3.eth.contract(address=Web3.to_checksum_address(settings.usdc_contract), abi=ERC20_ABI)
    try:
        transfers = usdc.events.Transfer().process_receipt(receipt, errors=1)
    except Exception as e:
        return {"ok": False, "reason": f"could not decode logs: {e}"}

    unit = 10 ** settings.usdc_decimals
    for ev in transfers:
        args = ev["args"]
        frm = Web3.to_checksum_address(args["from"])
        to = Web3.to_checksum_address(args["to"])
        if to == treasury and frm == expected_from:
            amount = args["value"] / unit
            if amount + 1e-6 >= min_usd:
                return {"ok": True, "amount": amount}
            return {"ok": False, "reason": f"amount {amount} < expected {min_usd}"}
    return {"ok": False, "reason": "no matching USDC transfer to treasury found"}


def get_tx_sender(tx_hash: str) -> str | None:
    """Return the 'from' address of a transaction (the wallet that funded a wager)."""
    w3 = get_w3()
    try:
        tx = w3.eth.get_transaction(tx_hash)
        return Web3.to_checksum_address(tx["from"])
    except Exception as e:
        logger.warning("get_tx_sender failed for %s: %s", tx_hash, e)
        return None


def treasury_eth_balance() -> float:
    w3 = get_w3()
    try:
        return from_wei(w3.eth.get_balance(Web3.to_checksum_address(settings.treasury_address)))
    except Exception:
        return 0.0
