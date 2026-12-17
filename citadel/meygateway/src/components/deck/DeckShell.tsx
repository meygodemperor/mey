"use client";

import { MeyShell } from "@meymatrix/ui";
import GatewayDeck from "./GatewayDeck";
import MeyPwaMount from "@/components/pwa/MeyPwaMount";

/** The deck's own shell — no site nav or footer, just the ambient stage.
 * Runs outside the (site) AppShell, so it mounts the PWA worker itself. */
export function DeckShell() {
  return (
    <MeyShell
      theme="way"
      main={false}
      skipLink={false}
      className="gw-deck-shell"
      pwa={<MeyPwaMount />}
    >
      <GatewayDeck />
    </MeyShell>
  );
}

export default DeckShell;
