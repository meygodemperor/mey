from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    supabase_jwt_secret: str
    sync_secret: str
    deepseek_api_key: str
    llm_model: str = "deepseek-v4-flash"
    llm_batch_size: int = 10
    sync_cooldown_minutes: int = 55
    admin_user_id: str = "d4edd7d1-6795-40ee-a13e-720c8f9eee62"
    activate_confidence_threshold: int = 60

    # Chain / treasury (Base Sepolia testnet)
    chain_id: int = 84532
    base_rpc: str = "https://sepolia.base.org"
    fate_contract: str = "0x12f73B5878AE512C52f9BE303fd3F9a051F56246"
    influence_contract: str = "0x984cbC98e081f234A2FB250FB090C5690F6A6567"
    treasury_address: str = ""
    treasury_private_key: str = ""
    fee_bps: int = 500  # 5%
    redemption_min_fate: int = 50  # sweepstakes minimum ($50)
    usdc_contract: str = "0x036CbD53842c5426634e7929541eC2318f3dCF7e"  # Base Sepolia USDC
    usdc_decimals: int = 6
    amoe_daily_fate: float = 1.0     # legacy (unused)
    amoe_daily_influence: float = 1000.0  # free daily Influence (AMOE, play token)
    house_wallet: str = ""           # receives withdrawn fee revenue (USDC)

    # Treasury execution backend: "eoa" (raw key) or "cdp" (ERC-4337 smart account + Paymaster)
    treasury_mode: str = "eoa"
    cdp_api_key_id: str = ""
    cdp_api_key_secret: str = ""
    cdp_wallet_secret: str = ""
    cdp_paymaster_url: str = ""
    cdp_network: str = "base-sepolia"   # "base-sepolia" | "base"
    cdp_smart_account_name: str = "meycult-treasury"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
