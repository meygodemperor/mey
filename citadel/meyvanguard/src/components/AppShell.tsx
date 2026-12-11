"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import VanguardFooter from "./VanguardFooter";
import VanguardNav from "./VanguardNav";
import VanguardStage from "./VanguardStage";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one struggle theme scope for the whole app, mounted ONCE
 * in the root layout. The axial eye-row nav (fixed top on desktop,
 * bottom dock on mobile) owns navigation; the composite stage paints
 * behind everything; content clearance lives in globals.css.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="struggle"
      background={<VanguardStage />}
      pwa={<MeyPwaMount />}
      nav={() => <VanguardNav />}
      footer={() => <VanguardFooter />}
    >
      <div data-vanguard-content>{children}</div>
    </MeyShell>
  );
}
