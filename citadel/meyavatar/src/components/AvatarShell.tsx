"use client";

import { useEffect, type ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import AvatarFooter from "./AvatarFooter";
import AvatarNav from "./AvatarNav";
import MeyPwaMount from "./pwa/MeyPwaMount";

export interface AvatarShellProps {
  children: ReactNode;
}

/** UA token the MeyCrucifix wallpaper player appends to its WebKit view. */
export const MEY_WALLPAPER_UA_TOKEN = "MeyWallpaper";

/**
 * The app shell — one `sun` scope, mounted ONCE in the root layout.
 *
 * The ambient background, mode provider, nav and footer all survive
 * navigation: only the page slot swaps. Per-page chrome (gateway viewport
 * lock, hidden nav, footer reveal, FAB clearance) is declared with
 * `MeyPageChrome` markers and applied via `:has()` CSS before first paint —
 * no provider remount, no background restart, no nav teardown.
 *
 * The axial nav is fixed (top bar on desktop, bottom dock on mobile) and
 * overlays the content at all times — content is never pushed below it
 * (no top reservation in globals.css); only scroll-end bottom padding
 * keeps the mobile dock off the footer.
 */
export function AvatarShell({ children }: AvatarShellProps) {
  // Wallpaper detection: the MeyCrucifix tray player appends `MeyWallpaper`
  // to its WebKit UA. Flag the shell so CSS reserves the taskbar strip on
  // every page — no URL param, no cookies, nothing to lose on navigation.
  useEffect(() => {
    try {
      if (typeof navigator === "undefined") return;
      const shell = document.querySelector("[data-mey-shell]");
      if (!shell) return;
      if (navigator.userAgent.includes(MEY_WALLPAPER_UA_TOKEN)) {
        shell.setAttribute("data-mey-wallpaper", "");
      }
      // The iOS Safari bottom-bar backing now lives in the kit
      // (MeyAxialNav voices.css, WebKit-gated) — no app flag needed.
    } catch {
      // Non-browser render — normal site, no spacing needed.
    }
  }, []);

  return (
    <>
      <div className="av-dots" aria-hidden="true">
        <div className="av-dots__pool av-dots__pool--1">
          <span className="av-dots__field" />
        </div>
        <div className="av-dots__pool av-dots__pool--2">
          <span className="av-dots__field" />
        </div>
        <div className="av-dots__pool av-dots__pool--3">
          <span className="av-dots__field" />
        </div>
        <div className="av-dots__pool av-dots__pool--4">
          <span className="av-dots__field" />
        </div>
      </div>
      <MeyShell
        navClearance={false}
        theme="flare"
        pwa={<MeyPwaMount />}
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
        {/* No MeyScrollbar mount (owner: the 18px comic bar read broken
            in inner scroll regions) — native scrollbars styled by the
            flare pack's ::-webkit-scrollbar voice + scrollbar-color. */}
        <div data-avatar-content>{children}</div>
      </MeyShell>
    </>
  );
}

export default AvatarShell;
