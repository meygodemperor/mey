"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { MeyNav, MeyShell, MeyWordmark } from "@meymatrix/ui";
import { meyPendingOps } from "@meymatrix/pwa/sync";
import MeyPwaMount from "@/components/pwa/MeyPwaMount";

/**
 * The app shell — one `sun` scope, mounted ONCE in the root layout, the
 * MeyAvatar way. The ONE difference the operator asked for: the ground is
 * the appliance's night palette (near-black, warm-white text, cut-out
 * white cards) — expressed as token overrides at the shell boundary, so
 * every kit component keeps its sun voice; nothing hand-rolled.
 */
const CHESS_NIGHT: CSSProperties = {
  "--background": "#12100f",
  "--foreground": "#f2e9dc",
  "--muted-foreground": "#a89880",
  "--border": "#816f65",
  "--secondary": "#221b16",
} as CSSProperties;

/** Archive sync dot — green when converged, red when rows are queued. */
function SyncDot() {
  const [state, setState] = useState<"green" | "red" | "hidden">("hidden");

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const ops = await meyPendingOps();
        if (!alive) return;
        const pending = ops.some((op) => op.store === "games" || op.store === "moves");
        setState(pending ? "red" : "green");
      } catch {
        if (alive) setState("hidden");
      }
    };
    void tick();
    const clock = setInterval(() => void tick(), 1000);
    window.addEventListener("mey-sync", () => void tick());
    return () => {
      alive = false;
      clearInterval(clock);
    };
  }, []);

  if (state === "hidden") return null;
  return (
    <span
      aria-label={state === "green" ? "Archive synced" : "Archive syncing"}
      className="inline-block h-3 w-3 rounded-full"
      style={{ background: state === "green" ? "var(--color-ch-good)" : "var(--color-ch-bad)" }}
    />
  );
}

const SEATS = [
  { label: "Live", href: "/" },
  { label: "Archive", href: "/games" },
  { label: "Play", href: "/play" },
  { label: "Stats", href: "/stats" },
];

export default function ChessShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <MeyShell
      theme="porcelain"
      cssVars={CHESS_NIGHT}
      pwa={<MeyPwaMount />}
      nav={() => (
        <div className="relative">
          <MeyNav
            element="sun"
            label="MeyChess"
            items={SEATS}
            isActive={(href) =>
              href === "/" ? pathname === "/" : pathname.startsWith(href)
            }
            logo={
              <Link href="/" aria-label="MeyChess — the live seat">
                <MeyWordmark element="sun" name="Chess" />
              </Link>
            }
            rightSlot={<SyncDot />}
            LinkComponent={Link}
          />
          {/* The dot survives the nav's mobile collapse: pinned beside the
              burger, above the collapsing links row. */}
          <span className="absolute right-14 top-4 z-50 sm:hidden">
            <SyncDot />
          </span>
        </div>
      )}
    >
      {children}
    </MeyShell>
  );
}
