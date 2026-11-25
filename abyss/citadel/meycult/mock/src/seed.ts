/**
 * @meycult/mock — seed data.
 *
 * Coins derive from the canon (`@meycult/core/cults`) so there is a single
 * source of truth. Prices reuse the values already shown on the landing.
 * USDC is the settlement currency (held on Base). Everything here is
 * fictional demo state; the real backend replaces it.
 */

import { MEY_CULTS } from "@meycult/core/cults";
import type {
  Coin,
  InventoryItem,
  LedgerEntry,
  MeyMockState,
  Price,
  RelicItem,
  TarotItem,
  Wallet,
} from "./types";

export const COINS: Coin[] = MEY_CULTS.map((c) => ({
  crypto: c.crypto,
  cultId: c.id,
  name: c.name,
  color: c.color,
  element: c.element,
  eye: c.eye,
}));

export const COIN_BY_CRYPTO: Record<string, Coin> = Object.fromEntries(
  COINS.map((c) => [c.crypto, c]),
);

/** Mock USDT prices — the same figures the landing ticker shows. */
export const PRICES: Price[] = [
  { crypto: "MeyFire", usd: 4.2, change24h: 0.066 },
  { crypto: "MeyEarth", usd: 2.77, change24h: 0.011 },
  { crypto: "MeyWater", usd: 1.93, change24h: -0.008 },
  { crypto: "MeyAir", usd: 3.33, change24h: 0.033 },
  { crypto: "MeyAbyss", usd: 0.66, change24h: -0.066 },
  { crypto: "MeySky", usd: 5.55, change24h: 0.005 },
  { crypto: "MeySun", usd: 7.77, change24h: 0.077 },
];

export const PRICE_BY_CRYPTO: Record<string, Price> = Object.fromEntries(
  PRICES.map((p) => [p.crypto, p]),
);

/** The oracle's mock wallet. Ledger-simulated until the mainnet rite. */
export const WALLET: Wallet = {
  address: "0x7A9f4c2E1b88D3a56C0eF17b2D4a6938e5B0c1f2",
  chain: "Base",
  simulated: true,
};

/** Settlement-currency balance (USDC). */
const USDC_BALANCE = 500;

/** Starting cult-coin balances. Angel-number demo amounts. */
const BALANCES: Record<string, number> = {
  MeyAir: 222,
  MeyFire: 88,
  MeyEarth: 99,
  MeyWater: 111,
  MeyAbyss: 66,
  MeySky: 77,
  MeySun: 55,
};

/** Demo ledger, newest first. `balanceAfter` tracks the running coin balance. */
const LEDGER: LedgerEntry[] = [
  { id: "tx-01", at: "2026-10-14T19:22:00+02:00", type: "deposit", coin: "USDC", amount: 250, balanceAfter: 500, status: "settled", note: "USDC deposit on Base" },
  { id: "tx-02", at: "2026-10-14T18:40:00+02:00", type: "wager", coin: "MeyAir", amount: -25, balanceAfter: 222, status: "settled", note: "Prophecy wager — locked to MeyMandala" },
  { id: "tx-03", at: "2026-10-13T09:05:00+02:00", type: "reward", coin: "MeyAir", amount: 25, balanceAfter: 247, status: "settled", note: "Quest reward — a well-kept fragment" },
  { id: "tx-04", at: "2026-10-12T21:40:00+02:00", type: "wager", coin: "MeyAbyss", amount: -22, balanceAfter: 66, status: "settled", note: "Prophecy wager — locked to MeyCross" },
  { id: "tx-05", at: "2026-10-12T08:15:00+02:00", type: "swap", coin: "MeySky", amount: 12, balanceAfter: 77, status: "settled", note: "Bazaar — bought MeySky with USDC" },
  { id: "tx-06", at: "2026-10-11T18:02:00+02:00", type: "faucet", coin: "MeyWater", amount: 111, balanceAfter: 111, status: "settled", note: "Daily communion" },
  { id: "tx-07", at: "2026-10-11T12:00:00+02:00", type: "deposit", coin: "USDC", amount: 250, balanceAfter: 250, status: "settled", note: "USDC deposit on Base" },
  { id: "tx-08", at: "2026-10-10T14:48:00+02:00", type: "wager", coin: "MeySun", amount: -45, balanceAfter: 55, status: "settled", note: "Prophecy wager — locked to MeyGod" },
  { id: "tx-09", at: "2026-10-10T09:00:00+02:00", type: "reward", coin: "MeySun", amount: 100, balanceAfter: 100, status: "settled", note: "Quest cleared — first blood" },
  { id: "tx-10", at: "2026-10-09T12:30:00+02:00", type: "reward", coin: "MeyFire", amount: 66, balanceAfter: 88, status: "settled", note: "Relic turned at the Bazaar" },
  { id: "tx-11", at: "2026-10-09T08:00:00+02:00", type: "faucet", coin: "MeyAbyss", amount: 88, balanceAfter: 88, status: "settled", note: "Daily communion" },
  { id: "tx-12", at: "2026-10-08T19:00:00+02:00", type: "boon", coin: "MeyAir", amount: 222, balanceAfter: 222, status: "pending", note: "Early-access boon — granted when the veil lifts" },
  { id: "tx-13", at: "2026-10-08T15:00:00+02:00", type: "reward", coin: "MeyEarth", amount: 99, balanceAfter: 99, status: "settled", note: "Build well, build for all" },
];

const TAROT: TarotItem[] = [
  { id: "t-ember", kind: "tarot", name: "Ember Tithe", element: "fire", tier: 1, rarity: "common", description: "Spend a little fire: +6% payout on your next wager." },
  { id: "t-cinder", kind: "tarot", name: "Cinder Pact", element: "fire", tier: 2, rarity: "rare", description: "Reclaim a quarter of a losing stake as cold ash." },
  { id: "t-ashlar", kind: "tarot", name: "True Ashlar", element: "earth", tier: 1, rarity: "common", description: "Load-bearing work: -4% loss on settled quests." },
  { id: "t-level", kind: "tarot", name: "Level Course", element: "earth", tier: 2, rarity: "uncommon", description: "Meet on the level: steadier odds across a long hold." },
  { id: "t-tide", kind: "tarot", name: "Tide Read", element: "water", tier: 1, rarity: "common", description: "Still water sees deepest: reveal one hidden quest effect." },
  { id: "t-yarrow", kind: "tarot", name: "Yarrow Cast", element: "water", tier: 2, rarity: "rare", description: "One sharp question, cast once: +10% on a single prophecy." },
  { id: "t-lantern", kind: "tarot", name: "Lantern Mark", element: "air", tier: 1, rarity: "uncommon", description: "Carry the light: +5% on quests you open before others." },
  { id: "t-owl", kind: "tarot", name: "Owl's Ledger", element: "air", tier: 2, rarity: "rare", description: "Name it truly: reveals an item's true rarity before the rite." },
  { id: "t-toll", kind: "tarot", name: "Toll Pass", element: "abyss", tier: 1, rarity: "common", description: "Skip one toll: survive a failed quest with your stake intact." },
  { id: "t-pyre", kind: "tarot", name: "Phoenix Feather", element: "abyss", tier: 3, rarity: "mythic", description: "Single-use rescue — return from a wipe, once." },
  { id: "t-dawn", kind: "tarot", name: "Dawn Rite", element: "sky", tier: 2, rarity: "uncommon", description: "Face the east: +8% on quests resolved after a level-up." },
  { id: "t-bridge", kind: "tarot", name: "Bridge Mark", element: "sky", tier: 3, rarity: "rare", description: "Man is a bridge: the next wipe still counts as progress." },
];

const RELICS: RelicItem[] = [
  { id: "r-lens", kind: "relic", name: "Horus Lens", element: "fire", slotType: "vision", tarotSlots: 2, rarity: "rare", description: "The watcher that never blinks. Two tarot fit beneath its gaze.", equippedOn: null },
  { id: "r-square", kind: "relic", name: "Square & Compass", element: "earth", slotType: "conduit", tarotSlots: 3, rarity: "uncommon", description: "Working tools of the lodge. Circumscribes desire within due bounds.", equippedOn: null },
  { id: "r-gate", kind: "relic", name: "River Gate", element: "water", slotType: "network", tarotSlots: 2, rarity: "common", description: "A gate that opens like breath; carries whispers both ways.", equippedOn: null },
  { id: "r-quincunx", kind: "relic", name: "Mandala Quincunx", element: "air", slotType: "data", tarotSlots: 3, rarity: "rare", description: "Four halls around the forbidden center. Stores knowledge that outlives fire.", equippedOn: null },
  { id: "r-key", kind: "relic", name: "Seven-Toll Key", element: "abyss", slotType: "anomaly", tarotSlots: 1, rarity: "mythic", description: "The door knows the password. One slot — but the toll is paid for you.", equippedOn: null },
  { id: "r-crown", kind: "relic", name: "Solar Crown", element: "sky", slotType: "capital", tarotSlots: 3, rarity: "uncommon", description: "Torch up, torch down. Opens only at the hour that matches you.", equippedOn: null },
];

export const INVENTORY: InventoryItem[] = [...TAROT, ...RELICS];

export function initialState(): MeyMockState {
  return {
    usdc: USDC_BALANCE,
    balances: { ...BALANCES },
    ledger: LEDGER.map((e) => ({ ...e })),
    inventory: INVENTORY.map((i) => ({ ...i })),
  };
}
