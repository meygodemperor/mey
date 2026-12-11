"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import GatewayFooter from "./landing/GatewayFooter";
import GatewayNav from "./landing/GatewayNav";

/** The landing shell — one `way` scope, nav, footer, ambient stage. */
export function GatewayShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="way"
      nav={() => <GatewayNav />}
      footer={() => <GatewayFooter />}
    >
      {children}
    </MeyShell>
  );
}

export default GatewayShell;
