"""CDP (Coinbase Developer Platform) ERC-4337 smart-account treasury backend.

Executes treasury writes (mint / transfer / burn) as sponsored userOps via the
CDP Paymaster — no ETH required (gas sponsored, then paid in USDC once revenue
flows). Reads still use plain web3 RPC in client.py.

The CDP SDK is async; call sites here are sync (invoked inside sync service
functions), so we run each coroutine in a dedicated event loop on a worker
thread to avoid clashing with the FastAPI request loop.
"""
import asyncio
import logging
import threading
from typing import Any

from src.config import settings
from src.chain.abis import ERC20_ABI, INFLUENCE_ABI

logger = logging.getLogger(__name__)

DECIMALS = 10**18


def _run(coro):
    box: dict[str, Any] = {}

    def runner():
        loop = asyncio.new_event_loop()
        try:
            box["v"] = loop.run_until_complete(coro)
        except Exception as e:  # noqa: BLE001
            box["e"] = e
        finally:
            loop.close()

    t = threading.Thread(target=runner)
    t.start()
    t.join()
    if "e" in box:
        raise box["e"]
    return box["v"]


def _to_wei(amount: float) -> int:
    return int(round(amount * DECIMALS))


def _usdc_units(amount_usd: float) -> int:
    return int(round(amount_usd * (10 ** settings.usdc_decimals)))


async def _get_smart_account(cdp):
    """Get-or-create the deterministic treasury smart account (+ its owner)."""
    owner = await cdp.evm.get_or_create_account(name=f"{settings.cdp_smart_account_name}-owner")
    smart = await cdp.evm.get_or_create_smart_account(
        name=settings.cdp_smart_account_name, owner=owner
    )
    return smart


async def _send_call_async(to: str, abi: list, function_name: str, args: list) -> str:
    from cdp import CdpClient, FunctionCall

    async with CdpClient(
        api_key_id=settings.cdp_api_key_id,
        api_key_secret=settings.cdp_api_key_secret,
        wallet_secret=settings.cdp_wallet_secret,
    ) as cdp:
        smart = await _get_smart_account(cdp)
        call = FunctionCall(to=to, abi=abi, function_name=function_name, args=args)
        op = await smart.send_user_operation(
            calls=[call],
            network=settings.cdp_network,
            paymaster_url=settings.cdp_paymaster_url or None,
        )
        result = await smart.wait_for_user_operation(user_op_hash=op.user_op_hash)
        return getattr(result, "transaction_hash", None) or getattr(op, "user_op_hash", "")


async def _smart_account_address_async() -> str:
    from cdp import CdpClient

    async with CdpClient(
        api_key_id=settings.cdp_api_key_id,
        api_key_secret=settings.cdp_api_key_secret,
        wallet_secret=settings.cdp_wallet_secret,
    ) as cdp:
        smart = await _get_smart_account(cdp)
        return smart.address


# ── sync API used by client.py ──

def smart_account_address() -> str:
    return _run(_smart_account_address_async())


def transfer_fate(to: str, amount: float) -> str:
    return _run(_send_call_async(settings.fate_contract, ERC20_ABI, "transfer", [to, _to_wei(amount)]))


def transfer_usdc(to: str, amount_usd: float) -> str:
    return _run(_send_call_async(settings.usdc_contract, ERC20_ABI, "transfer", [to, _usdc_units(amount_usd)]))


def mint_influence(to: str, amount: float) -> str:
    return _run(_send_call_async(settings.influence_contract, INFLUENCE_ABI, "mint", [to, _to_wei(amount)]))


def burn_influence(from_addr: str, amount: float) -> str:
    return _run(_send_call_async(settings.influence_contract, INFLUENCE_ABI, "burn", [from_addr, _to_wei(amount)]))


def burn_fate(amount: float) -> str:
    return _run(_send_call_async(settings.fate_contract, ERC20_ABI, "burn", [_to_wei(amount)]))
