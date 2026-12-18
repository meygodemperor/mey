"use client";

import { MeySlideshowShell } from "@meymatrix/ui";
import GatewayDeck from "./GatewayDeck";
import MeyPwaMount from "@/components/pwa/MeyPwaMount";

/** The deck's own shell — kit MeySlideshowShell (no site nav or
 * footer, just the ambient stage). Runs outside the (site) AppShell,
 * so it mounts the PWA worker itself. */
export function DeckShell() {
  return (
    <MeySlideshowShell theme="way" className="gw-deck-shell" pwa={<MeyPwaMount />}>
      <GatewayDeck />
    </MeySlideshowShell>
  );
}

export default DeckShell;
