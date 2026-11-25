import re

PATTERNS: list[tuple[re.Pattern, str, dict | None]] = [
    (re.compile(r"\bBitcoin\b|BTC\b", re.I), "Bitcoin", {"ticker": "BTC", "chain": "bitcoin", "token_type": "layer1"}),
    (re.compile(r"\bEthereum\b|ETH\b", re.I), "Ethereum", {"ticker": "ETH", "chain": "ethereum", "token_type": "layer1"}),
    (re.compile(r"\bSolana\b|SOL\b", re.I), "Solana", {"ticker": "SOL", "chain": "solana", "token_type": "layer1"}),
    (re.compile(r"\bCardano\b|ADA\b", re.I), "Cardano", {"ticker": "ADA", "chain": "cardano", "token_type": "layer1"}),
    (re.compile(r"\bXRP\b|Ripple\b", re.I), "XRP", {"ticker": "XRP", "chain": "ripple", "token_type": "layer1"}),
    (re.compile(r"\bPolkadot\b|DOT\b", re.I), "Polkadot", {"ticker": "DOT", "chain": "polkadot", "token_type": "layer1"}),
    (re.compile(r"\bDogecoin\b|DOGE\b", re.I), "Dogecoin", {"ticker": "DOGE", "chain": "dogecoin", "token_type": "meme"}),
    (re.compile(r"\bAvalanche\b|AVAX\b", re.I), "Avalanche", {"ticker": "AVAX", "chain": "avalanche", "token_type": "layer1"}),
    (re.compile(r"\bChainlink\b|LINK\b", re.I), "Chainlink", {"ticker": "LINK", "chain": "ethereum", "token_type": "oracle"}),
    (re.compile(r"\bPolygon\b|MATIC\b|POL\b", re.I), "Polygon", {"ticker": "POL", "chain": "polygon", "token_type": "layer2"}),
    (re.compile(r"\bArbitrum\b|ARB\b", re.I), "Arbitrum", {"ticker": "ARB", "chain": "arbitrum", "token_type": "layer2"}),
    (re.compile(r"\bOptimism\b|OP\b", re.I), "Optimism", {"ticker": "OP", "chain": "optimism", "token_type": "layer2"}),
    (re.compile(r"\bBase\b", re.I), "Base", {"ticker": "BASE", "chain": "base", "token_type": "layer2"}),
    (re.compile(r"\bUniswap\b|UNI\b", re.I), "Uniswap", {"ticker": "UNI", "chain": "ethereum", "token_type": "defi"}),
    (re.compile(r"\bLido\b|LDO\b", re.I), "Lido", {"ticker": "LDO", "chain": "ethereum", "token_type": "defi"}),
    (re.compile(r"\bAave\b|AAVE\b", re.I), "Aave", {"ticker": "AAVE", "chain": "ethereum", "token_type": "defi"}),
    (re.compile(r"\bMakerDAO\b|MKR\b", re.I), "MakerDAO", {"ticker": "MKR", "chain": "ethereum", "token_type": "defi"}),
    (re.compile(r"\bSui\b|SUI\b", re.I), "Sui", {"ticker": "SUI", "chain": "sui", "token_type": "layer1"}),
    (re.compile(r"\bAptos\b|APT\b", re.I), "Aptos", {"ticker": "APT", "chain": "aptos", "token_type": "layer1"}),
    (re.compile(r"\bToncoin\b|TON\b", re.I), "Toncoin", {"ticker": "TON", "chain": "ton", "token_type": "layer1"}),
]
