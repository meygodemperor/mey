"use client";

/**
 * HouseMenuGate — the members-area house menu is INFORMATION for adults
 * only: an explicit 18+ confirmation unlocks it, and the menu itself
 * states plainly that nothing is sold or supplied through MeyCitadel
 * in v1 — no prices, no quantities for sale. The gate state lives on
 * this device (localStorage), like the rest of the offline app.
 */
import { useEffect, useState } from "react";
import { MeyButton } from "@meymatrix/ui";

const GATE_KEY = "meycitadel-house-menu-18plus";

const MENU: Array<{ name: string; note: string }> = [
  {
    name: "House blend — sativa-leaning",
    note: "Bright and talkative on paper; the walking-cure register. Smell of citrus peel and green tea. Often chosen before the mountain walk.",
  },
  {
    name: "House blend — indica-leaning",
    note: "Low and slow; the night-sit register. Earthy, woody, quiet in the chest. Often chosen after supper, before the last sit.",
  },
  {
    name: "Cape Town landrace — dried flower",
    note: "Sun-grown under the mountain, cured in the house. Variable by harvest; the keeper can tell you which batch is on the table this week.",
  },
  {
    name: "Non-smoked options",
    note: "Teas and edibles appear on some weekends. Effects arrive slowly and last long — the house rule is half, wait an hour, then decide.",
  },
];

export default function HouseMenuGate() {
  const [confirmed, setConfirmed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setConfirmed(window.localStorage.getItem(GATE_KEY) === "yes");
    } catch {
      setConfirmed(false);
    }
    setReady(true);
  }, []);

  function confirm18() {
    try {
      window.localStorage.setItem(GATE_KEY, "yes");
    } catch {
      /* private mode — the gate still opens for this visit */
    }
    setConfirmed(true);
  }

  if (!ready) return null;

  if (!confirmed) {
    return (
      <div className="rounded border p-6" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line-strong)" }}>
        <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
          Members area · Adults only
        </p>
        <h2 className="mt-2 text-xl font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          The house menu is for adults.
        </h2>
        <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Cannabis is in the house at the Cape Town sanctuary for adult guests, in line with South
          African law on private adult use. This page is factual information only — read it only if
          you are 18 or older.
        </p>
        <MeyButton onClick={confirm18} className="mt-4">
          I am 18 or older — show the menu
        </MeyButton>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="rounded border p-5" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
        <p className="m-0 text-sm font-semibold" style={{ color: "var(--mey-text)" }}>
          Information only. Nothing is sold or supplied through MeyCitadel in v1.
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          There are no prices and no quantities for sale here, and no ordering. What follows is
          what the house keeps for adult guests in residence — ask the keeper in person. Keep to
          private spaces, never before training sessions, and never drive after using.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {MENU.map((item) => (
          <li key={item.name} className="rounded border p-4" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
            <h3 className="m-0 text-base" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              {item.name}
            </h3>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{item.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
