"use client";

import { useEffect, useState } from "react";
import { MeyButton, MeyCard, MeyEye } from "@meymatrix/ui";
import { useMeyPwa } from "@meymatrix/pwa/react";
import ModeSwitcher from "@/components/ModeSwitcher";
import { expensesStore, stopsStore, tripsStore } from "@/lib/atlas-db";
import { SITE } from "@/lib/site";

const eyebrowCls = "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";

export default function SettingsPage() {
  const { canInstall, install, dismissInstall, online } = useMeyPwa();
  const [counts, setCounts] = useState<{ trips: number; stops: number; expenses: number } | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const [t, s, e] = await Promise.all([tripsStore.readAll(), stopsStore.readAll(), expensesStore.readAll()]);
      if (live) setCounts({ trips: t.length, stops: s.length, expenses: e.length });
      try {
        const { meyPendingOps } = await import("@meymatrix/pwa/sync");
        const ops = await meyPendingOps();
        if (live) setPending(ops.length);
      } catch {
        if (live) setPending(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [online]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-10 pb-20">
      <header>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          270° · Helm
        </p>
        <h1 className="font-heading m-0 mt-1 text-4xl font-semibold sm:text-5xl">Settings</h1>
        <p className="m-0 mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Light, lest the chart stays on this device, and what is aboard.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <MeyCard className="grid content-start gap-4 p-6">
          <div className="flex items-center gap-4">
            <MeyEye element="compass" size={56} crop label="MeyAtlas compass eye" />
            <div>
              <h2 className="font-heading m-0 text-xl font-semibold">Chart light</h2>
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Night chart (ink-teal and brass) or laid paper (warm sheet, ink-teal rules).
              </p>
            </div>
          </div>
          <ModeSwitcher />
        </MeyCard>

        <MeyCard className="grid content-start gap-4 p-6">
          <h2 className="font-heading m-0 text-xl font-semibold">On this device</h2>
          <dl className="m-0 grid grid-cols-2 gap-4">
            <div className="border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
              <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>Connection</dt>
              <dd className="m-0 mt-1 font-mono text-sm font-bold">{online ? "ONLINE" : "OFFLINE — CHART HELD LOCALLY"}</dd>
            </div>
            <div className="border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
              <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>Awaiting sync</dt>
              <dd className="m-0 mt-1 font-mono text-sm font-bold">{pending === null ? "—" : `${pending} ${pending === 1 ? "edit" : "edits"}`}</dd>
            </div>
            <div className="border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
              <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>Trips aboard</dt>
              <dd className="m-0 mt-1 font-mono text-sm font-bold">{counts ? counts.trips : "…"}</dd>
            </div>
            <div className="border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
              <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>Pins &amp; expenses</dt>
              <dd className="m-0 mt-1 font-mono text-sm font-bold">{counts ? `${counts.stops} pins · ${counts.expenses} logged` : "…"}</dd>
            </div>
          </dl>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            IndexedDB is the truth on this device; Supabase converges it. Reload
            with the connection down and every saved trip is still here.
          </p>
          {canInstall && (
            <div className="flex flex-wrap gap-2">
              <MeyButton size="sm" onClick={() => void install()}>Install {SITE.name}</MeyButton>
              <MeyButton size="sm" variant="ghost" onClick={dismissInstall}>Not now</MeyButton>
            </div>
          )}
        </MeyCard>
      </div>

      <MeyCard className="grid gap-3 p-6">
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>Instruments &amp; their ways</p>
        <ul className="m-0 grid list-none gap-2 p-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <li><strong style={{ color: "var(--mey-text)" }}>Nominatim</strong> — place search over OpenStreetMap. Debounced to respect the 1 req/s usage policy.</li>
          <li><strong style={{ color: "var(--mey-text)" }}>Open-Meteo</strong> — current weather plus four days at each pin, keyless.</li>
          <li><strong style={{ color: "var(--mey-text)" }}>Wikimedia Commons</strong> — photographs filed by place name, captioned from the file title.</li>
          <li><strong style={{ color: "var(--mey-text)" }}>REST Countries dataset</strong> — the v3.1 API is deprecated and v5 needs a key, so the same dataset is read from its keyless jsDelivr mirror.</li>
          <li><strong style={{ color: "var(--mey-text)" }}>Frankfurter (v1)</strong> — ECB reference rates for budget conversion; the rate and its date are printed on the purser's plate.</li>
        </ul>
        <p className="m-0 font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
          ANY INSTRUMENT DOWN MARKS ITS OWN PLATE — THE CHART NEVER CAPSIZES FOR ONE DEAD SOURCE.
        </p>
      </MeyCard>
    </div>
  );
}
