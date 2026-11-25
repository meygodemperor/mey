"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MeyNav, MeyShell } from "@meymatrix/ui";

function PrototypeNav() {
  return (
    <MeyNav
      element="fire"
      label="MeyAgency Prototype"
      items={[
        { label: "Forge", href: "/" },
        { label: "Full screen", href: "/play" },
        { label: "Account", href: "/login" },
      ]}
      LinkComponent={Link}
    />
  );
}

function PrototypeFooter() {
  return (
    <footer className="gp-container py-8 text-center text-sm text-gp-ash-faint">
      MeyAgency Godot prototype — the app and the game, one fire-lit world.
    </footer>
  );
}

/**
 * The prototype shell — one `fire` scope. The kit resolves the MeyAgency
 * ambient background automatically; the app supplies nav and footer.
 */
export function PrototypeShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell element="fire" nav={() => <PrototypeNav />} footer={() => <PrototypeFooter />}>
      <div className="pb-16">{children}</div>
    </MeyShell>
  );
}

export default PrototypeShell;
