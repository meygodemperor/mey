"use client";

import { MeyShell } from "@meymatrix/ui";
import GatewayDeck from "./GatewayDeck";

/** The deck's own shell — no site nav or footer, just the ambient stage. */
export function DeckShell() {
  return (
    <MeyShell
      theme="way"
      main={false}
      skipLink={false}
      className="gw-deck-shell"
    >
      <GatewayDeck />
    </MeyShell>
  );
}

export default DeckShell;
