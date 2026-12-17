"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { AppSeatNav } from "./AppSeatNav";
import GatewayFooter from "./landing/GatewayFooter";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one `way` theme scope for the whole site app, mounted by
 * the (site) route-group layout. Identity (`way`) comes from the pack
 * metadata; the axial nav is the top-level chrome (desktop top bar,
 * mobile bottom dock), so content carries dock clearance on small
 * screens. The pitch deck runs outside this shell (its own chrome).
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="way"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav label="MeyGateway" />}
      footer={() => <GatewayFooter />}
    >
      {/* Axial clearance: the fixed eye row sits top-centre on sm+ and as
          a bottom dock on mobile (kit default posture). */}
      <div className="pb-28 sm:pb-0">{children}</div>
    </MeyShell>
  );
}

export default AppShell;
