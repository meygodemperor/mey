/**
 * @meycult/mock — frontend-only game types.
 *
 * These mirror the shape the real backend will serve, so control pages can be
 * built now and pointed at live data later without changing the UI.
 */

import type { MeyCoreElement } from "@meymatrix/ui/elements";
import type { MeyEyeBrand } from "@meygod/core";

/** The seven cult coins — derived from the canon (`@meycult/core/cults`). */
export interface Coin {
  /** Crypto name, e.g. "MeyFire". */
  crypto: string;
  /** Owning cult canon id, e.g. "illuminati". */
  cultId: string;
  /** Cult display name, e.g. "MeyIlluminati". */
  name: string;
  /** Eye accent color. */
  color: string;
  /** meymatrix element (its eye AND glyph). */
  element: MeyCoreElement;
  /** Sigil geometry — the coin's eye mark. */
  eye: MeyEyeBrand;
}

/** A live-ish price for one coin. */
export interface Price {
  crypto: string;
  /** USD (or USDT) value. */
  usd: number;
  /** 24h change, as a signed ratio (e.g. 0.066 = +6.6%). */
  change24h: number;
}

/** How an inventory item came to be / what it is. */
export type ItemKind = "tarot" | "relic";

export type Rarity = "common" | "uncommon" | "rare" | "mythic";

/** One entry in the wallet's transaction ledger. */
export type LedgerType =
  | "boon"
  | "faucet"
  | "deposit"
  | "withdraw"
  | "swap"
  | "wager"
  | "reward"
  | "trade";

export type LedgerStatus = "settled" | "pending";

export interface LedgerEntry {
  id: string;
  /** ISO timestamp. */
  at: string;
  type: LedgerType;
  /** Coin the entry moved, e.g. "MeyAir" (or "" when non-coin). */
  coin: string;
  /** Signed amount. */
  amount: number;
  /** Balance of that coin after the entry. */
  balanceAfter: number;
  status: LedgerStatus;
  note?: string;
}

/** The oracle's (mock) on-chain wallet. Ledger-simulated during early access. */
export interface Wallet {
  address: string;
  chain: string;
  /** True while balances live off-chain (early access). */
  simulated: boolean;
}

interface InventoryItemBase {
  id: string;
  kind: ItemKind;
  rarity: Rarity;
}

/** A tarot card — a support mod socketed into a relic. */
export interface TarotItem extends InventoryItemBase {
  kind: "tarot";
  name: string;
  element: MeyCoreElement;
  tier: 1 | 2 | 3;
  description: string;
}

/** A relic — the base a hero carries; decides how many tarot it can hold. */
export interface RelicItem extends InventoryItemBase {
  kind: "relic";
  name: string;
  element: MeyCoreElement;
  /** Equipment slot this relic occupies. */
  slotType: string;
  /** How many tarot cards socket into it. */
  tarotSlots: number;
  description: string;
  /** Hero id it is currently socketed on, if any. */
  equippedOn?: string | null;
}

export type InventoryItem = TarotItem | RelicItem;

/** The mock game state. */
export interface MeyMockState {
  /** USDC — the settlement currency, held on Base. */
  usdc: number;
  /** Cult-coin balances, keyed by crypto name. */
  balances: Record<string, number>;
  ledger: LedgerEntry[];
  inventory: InventoryItem[];
}
