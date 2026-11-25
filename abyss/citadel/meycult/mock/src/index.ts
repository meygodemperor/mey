/**
 * @meycult/mock — frontend-only MeyCult game data.
 *
 * USDC settlement balance + the seven cult coins, prices, the oracle's
 * wallet/ledger/inventory, and a localStorage-backed store. No backend; the
 * real data layer replaces this module without the UI changing.
 */

export type {
  Coin,
  Price,
  LedgerEntry,
  LedgerType,
  LedgerStatus,
  Wallet,
  Rarity,
  ItemKind,
  TarotItem,
  RelicItem,
  InventoryItem,
  MeyMockState,
} from "./types";

export {
  COINS,
  COIN_BY_CRYPTO,
  PRICES,
  PRICE_BY_CRYPTO,
  WALLET,
  INVENTORY,
  initialState,
} from "./seed";

export {
  getState,
  getServerSnapshot,
  subscribe,
  resetMock,
  depositUsdc,
  withdrawUsdc,
  balanceRows,
  holdingsValue,
  totalUsd,
  type BalanceRow,
} from "./store";
