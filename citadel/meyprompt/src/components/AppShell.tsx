"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import MeyPwaMount from "./pwa/MeyPwaMount";
import { TopBar } from "./TopBar";

/**
 * AppShell — OpenCode frame: a thin tab bar over an inset app card on the
 * pack ground (no MeyShell nav/footer chrome; the replica's own chrome
 * lives in the pages). The terminal pack voices everything inside.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell theme="terminal" frame="app" main={false} skipLink={false} pwa={<MeyPwaMount />}>
      <div className="oc-app">
        <TopBar />
        <div className="oc-card">{children}</div>
      </div>
    </MeyShell>
  );
}
