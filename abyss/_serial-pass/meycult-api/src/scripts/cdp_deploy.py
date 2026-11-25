"""Sponsored contract deploy via the CDP smart account + CREATE2 factory.

Deploys MeyFate / MeyInfluence / QuestFragment with the treasury smart account
as admin/minter, then grants the treasury MINTER+BURNER on MeyInfluence.
Gas is sponsored by the CDP Paymaster (zero ETH). Idempotent (safe to re-run).

  uv run python -m scripts.cdp_deploy
"""
import asyncio
import json
from eth_abi import encode as abi_encode
from eth_utils import keccak, to_checksum_address
from web3 import Web3
from src.config import settings

FACTORY = "0x4e59b44847b379578588920cA78FbF26c0B4956C"
SALT = keccak(text="meycult-v1")
ART = "../crypto-contracts/out"
BASE_URI = "https://api.meycult.gg/metadata/quest-fragment/{id}.json"
MINTER_ROLE = "0x" + keccak(text="MINTER_ROLE").hex()
BURNER_ROLE = "0x" + keccak(text="BURNER_ROLE").hex()

GRANT_ABI = [{"type": "function", "name": "grantRole", "stateMutability": "nonpayable",
              "inputs": [{"name": "role", "type": "bytes32"}, {"name": "account", "type": "address"}], "outputs": []},
             {"type": "function", "name": "hasRole", "stateMutability": "view",
              "inputs": [{"name": "role", "type": "bytes32"}, {"name": "account", "type": "address"}],
              "outputs": [{"type": "bool"}]}]


def _rpc() -> str:
    return "https://mainnet.base.org" if settings.cdp_network == "base" else "https://sepolia.base.org"


def _initcode(contract: str, arg_types: list[str], args: list) -> bytes:
    d = json.load(open(f"{ART}/{contract}.sol/{contract}.json"))
    return bytes.fromhex(d["bytecode"]["object"][2:]) + (abi_encode(arg_types, args) if arg_types else b"")


def _create2(initcode: bytes) -> str:
    return to_checksum_address(keccak(b"\xff" + bytes.fromhex(FACTORY[2:]) + SALT + keccak(initcode))[12:])


async def main():
    from cdp import CdpClient, EncodedCall, FunctionCall
    w3 = Web3(Web3.HTTPProvider(_rpc()))

    async with CdpClient(api_key_id=settings.cdp_api_key_id, api_key_secret=settings.cdp_api_key_secret,
                         wallet_secret=settings.cdp_wallet_secret) as cdp:
        owner = await cdp.evm.get_or_create_account(name=f"{settings.cdp_smart_account_name}-owner")
        smart = await cdp.evm.get_or_create_smart_account(name=settings.cdp_smart_account_name, owner=owner)
        sa = to_checksum_address(smart.address)
        print("Treasury (admin/minter):", sa, "| network:", settings.cdp_network)

        async def send(call, what):
            op = await smart.send_user_operation(calls=[call], network=settings.cdp_network,
                                                 paymaster_url=settings.cdp_paymaster_url or None)
            res = await smart.wait_for_user_operation(user_op_hash=op.user_op_hash)
            print(f"  {what}: {getattr(res,'status','?')} tx={getattr(res,'transaction_hash','')}")

        addrs = {}
        for cname, types, args, label in [
            ("CultInfluence", ["address"], [sa], "MeyInfluence"),
            ("CultFate", ["address", "uint48"], [sa, 172800], "MeyFate"),
            ("QuestFragment", ["address", "address", "address", "string"], [sa, sa, sa, BASE_URI], "QuestFragment"),
        ]:
            initcode = _initcode(cname, types, args)
            addr = _create2(initcode)
            addrs[label] = addr
            if w3.eth.get_code(addr) and len(w3.eth.get_code(addr)) > 0:
                print(f"  {label}: {addr} (already deployed)")
            else:
                await send(EncodedCall(to=FACTORY, data="0x" + (SALT + initcode).hex(), value=0), f"deploy {label} -> {addr}")

        # Grant treasury MINTER + BURNER on MeyInfluence (it is DEFAULT_ADMIN)
        inf = addrs["MeyInfluence"]
        c = w3.eth.contract(address=inf, abi=GRANT_ABI)
        for role, name in [(MINTER_ROLE, "MINTER"), (BURNER_ROLE, "BURNER")]:
            if c.functions.hasRole(bytes.fromhex(role[2:]), sa).call():
                print(f"  MeyInfluence {name}: already granted")
            else:
                await send(FunctionCall(to=inf, abi=GRANT_ABI, function_name="grantRole", args=[role, sa]), f"grant {name} on MeyInfluence")

        print("\n=== ADDRESSES ===")
        for k, v in addrs.items():
            print(f"{k} = {v}")


if __name__ == "__main__":
    asyncio.run(main())
