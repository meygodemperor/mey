"""CDP smart-account treasury spike / setup.

Usage:
  uv run python -m scripts.cdp_spike            # create/get treasury smart account, print address
  uv run python -m scripts.cdp_spike --test     # also run a sponsored userOp to prove gas sponsorship
  uv run python -m scripts.cdp_spike --faucet    # request testnet ETH/USDC to the smart account

Requires in .env: CDP_API_KEY_ID, CDP_API_KEY_SECRET, CDP_WALLET_SECRET, CDP_PAYMASTER_URL, CDP_NETWORK
"""
import asyncio
import sys
from src.config import settings


async def main():
    from cdp import CdpClient, FunctionCall
    from src.chain.abis import ERC20_ABI

    args = sys.argv[1:]
    async with CdpClient(
        api_key_id=settings.cdp_api_key_id,
        api_key_secret=settings.cdp_api_key_secret,
        wallet_secret=settings.cdp_wallet_secret,
    ) as cdp:
        owner = await cdp.evm.get_or_create_account(name=f"{settings.cdp_smart_account_name}-owner")
        print("Owner (signer):", owner.address)
        smart = await cdp.evm.get_or_create_smart_account(name=settings.cdp_smart_account_name, owner=owner)
        print("TREASURY smart account:", smart.address)
        print("Network:", settings.cdp_network)

        if "--faucet" in args:
            for token in ("eth", "usdc"):
                try:
                    fr = await cdp.evm.request_faucet(address=smart.address, network=settings.cdp_network, token=token)
                    print(f"faucet {token}:", fr)
                except Exception as e:
                    print(f"faucet {token} failed:", e)

        if "--test" in args:
            # Sponsored, zero-value ERC20 transfer to self — proves the Paymaster pays gas
            call = FunctionCall(to=settings.usdc_contract, abi=ERC20_ABI, function_name="transfer", args=[smart.address, 0])
            op = await smart.send_user_operation(
                calls=[call], network=settings.cdp_network, paymaster_url=settings.cdp_paymaster_url or None,
            )
            print("userOp submitted:", op.user_op_hash)
            res = await smart.wait_for_user_operation(user_op_hash=op.user_op_hash)
            print("userOp result:", getattr(res, "status", res), getattr(res, "transaction_hash", ""))


if __name__ == "__main__":
    asyncio.run(main())
