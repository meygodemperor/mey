/**
 * @meycult/mock — the client store.
 *
 * A subscribable singleton persisted to localStorage. Immutable updates mean
 * `getSnapshot()` returns a stable reference between changes, so it drops
 * straight into React's `useSyncExternalStore`. Framework-free by design; the
 * app wraps it in `useMeyMock`.
 */

import { COINS, PRICE_BY_CRYPTO, initialState } from "./seed";
import type { Coin, LedgerEntry, LedgerType, MeyMockState } from "./types";

const STORAGE_KEY = "meycult-mock-v2";

/** A stable snapshot for SSR / the first client paint (never mutated). */
const SERVER_SNAPSHOT: MeyMockState = initialState();

function load(): MeyMockState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as MeyMockState;
    if (!parsed || typeof parsed !== "object" || !parsed.balances || typeof parsed.usdc !== "number") {
      return initialState();
    }
    return parsed;
  } catch {
    return initialState();
  }
}

let state: MeyMockState = load();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full / disabled — mock still works in-memory */
  }
}

function set(next: MeyMockState): void {
  state = next;
  persist();
  for (const cb of listeners) cb();
}

export function getState(): MeyMockState {
  return state;
}

export function getServerSnapshot(): MeyMockState {
  return SERVER_SNAPSHOT;
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Reset the mock to its seeded state. */
export function resetMock(): void {
  set(initialState());
}

function pushLedger(
  s: MeyMockState,
  type: LedgerType,
  coin: string,
  amount: number,
  balanceAfter: number,
  note: string,
): LedgerEntry[] {
  const entry: LedgerEntry = {
    id: `tx-${Date.now()}`,
    at: new Date().toISOString(),
    type,
    coin,
    amount,
    balanceAfter,
    status: "settled",
    note,
  };
  return [entry, ...s.ledger];
}

/** Deposit USDC (mock on-ramp). */
export function depositUsdc(amount: number): void {
  const amt = Math.max(0, Math.round(amount));
  if (!amt) return;
  const usdc = state.usdc + amt;
  set({ ...state, usdc, ledger: pushLedger(state, "deposit", "USDC", amt, usdc, "USDC deposit on Base") });
}

/** Withdraw USDC (mock off-ramp). No-op if the balance is short. */
export function withdrawUsdc(amount: number): void {
  const amt = Math.max(0, Math.round(amount));
  if (!amt || amt > state.usdc) return;
  const usdc = state.usdc - amt;
  set({ ...state, usdc, ledger: pushLedger(state, "withdraw", "USDC", -amt, usdc, "USDC withdrawal to an external wallet") });
}

// --- Selectors (pure; take a snapshot so the React layer can memoize) -------

export interface BalanceRow {
  coin: Coin;
  amount: number;
  usd: number;
  value: number;
  change24h: number;
}

export function balanceRows(s: MeyMockState): BalanceRow[] {
  return COINS.map((coin) => {
    const amount = s.balances[coin.crypto] ?? 0;
    const price = PRICE_BY_CRYPTO[coin.crypto];
    const usd = price?.usd ?? 0;
    return { coin, amount, usd, value: amount * usd, change24h: price?.change24h ?? 0 };
  });
}

/** Total cult-coin value in USDC terms. */
export function holdingsValue(s: MeyMockState): number {
  return balanceRows(s).reduce((sum, r) => sum + r.value, 0);
}

/** Portfolio total: USDC + cult-coin holdings. */
export function totalUsd(s: MeyMockState): number {
  return s.usdc + holdingsValue(s);
}
