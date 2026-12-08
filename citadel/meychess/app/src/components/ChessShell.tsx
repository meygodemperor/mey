"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { meyPendingOps } from "@meymatrix/pwa/sync";
import { SITE } from "@/lib/site";

/**
 * Sun-voiced chrome: wordmark, the three seats, and the sync dot —
 * green when the archive has fully converged, red when rows are queued.
 * The dot reads the outbox on a clock and on the sync event; it never
 * blocks the page.
 */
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
  { href: "/", label: "Live" },
  { href: "/games", label: "Archive" },
  { href: "/play", label: "Play" },
  { href: "/stats", label: "Stats" },
];

export default function ChessShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/login" || pathname === "/offline") {
    return <main className="min-h-dvh">{children}</main>;
  }
  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-40 border-b border-ch-line/40 bg-ch-base/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-ch-accent text-[0.9rem] text-white">
              ♞
            </span>
            <span className="ch-kicker text-base">{SITE.name}</span>
          </Link>
          <span className="ml-auto" />
          <SyncDot />
        </div>
        <nav className="mx-auto flex max-w-2xl gap-1 px-2 pb-2">
          {SEATS.map((seat) => {
            const active =
              seat.href === "/" ? pathname === "/" : pathname.startsWith(seat.href);
            return (
              <Link
                key={seat.href}
                href={seat.href}
                className={`rounded px-3 py-1.5 text-sm font-medium ${
                  active
                    ? "bg-ch-accent text-white"
                    : "text-ch-text/80 hover:bg-ch-panel-hi hover:text-ch-text"
                }`}
              >
                {seat.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>
    </div>
  );
}
