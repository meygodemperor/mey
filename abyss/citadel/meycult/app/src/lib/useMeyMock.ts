"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  balanceRows,
  getServerSnapshot,
  getState,
  holdingsValue,
  subscribe,
  totalUsd,
  type BalanceRow,
  type MeyMockState,
} from "@meycult/mock";

export interface MeyMock {
  state: MeyMockState;
  balances: BalanceRow[];
  /** Cult-coin value in USDC terms. */
  holdings: number;
  /** USDC + holdings. */
  totalUsd: number;
}

/**
 * useMeyMock — subscribe the mock store to React. State persists in
 * localStorage; swapping to the real backend later means changing what backs
 * this hook, not the pages that consume it.
 */
export function useMeyMock(): MeyMock {
  const state = useSyncExternalStore(subscribe, getState, getServerSnapshot);
  return useMemo(
    () => ({
      state,
      balances: balanceRows(state),
      holdings: holdingsValue(state),
      totalUsd: totalUsd(state),
    }),
    [state],
  );
}
