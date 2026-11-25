"use client";

import { MeyShell } from "@meymatrix/ui";
import { FONT_VARS } from "@/lib/fontVars";
import GatewayDeck from "./GatewayDeck";

/** The deck's own shell — no site nav or footer, just the ambient stage. */
export function DeckShell() {
  return (
    <MeyShell
      element="way"
      main={false}
      skipLink={false}
      className="gw-deck-shell"
      cssVars={FONT_VARS}
    >
      <GatewayDeck />
    </MeyShell>
  );
}

export default DeckShell;
