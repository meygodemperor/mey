"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import AvatarFooter from "./AvatarFooter";
import AvatarNav from "./AvatarNav";

export interface AvatarShellProps {
  children: ReactNode;
}

/**
 * The app shell — one `sun` scope, mounted ONCE in the root layout.
 *
 * The ambient background, mode provider, nav and footer all survive
 * navigation: only the page slot swaps. Per-page chrome (gateway viewport
 * lock, hidden nav, footer reveal, FAB clearance) is declared with
 * `MeyPageChrome` markers and applied via `:has()` CSS before first paint —
 * no provider remount, no background restart, no nav teardown.
 *
 * The axial nav is fixed (top bar on desktop, bottom dock on mobile), so the
 * content reserves its space: top padding clears the desktop bar, its
 * enthroned eye and centre plate, bottom padding keeps the mobile dock off
 * the footer.
 */
export function AvatarShell({ children }: AvatarShellProps) {
  return (
    <MeyShell
      element="sun"
      nav={() => (
        <div data-avatar-nav>
          <AvatarNav />
        </div>
      )}
      footer={() => (
        <div data-avatar-footer>
          <AvatarFooter />
        </div>
      )}
    >
      <div data-avatar-content>{children}</div>
    </MeyShell>
  );
}

export default AvatarShell;
