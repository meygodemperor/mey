import type { Metadata } from "next";
import {
  MeyButton,
  MeyCard,
  MeyConsole,
  MeyInput,
  MeyLabel,
  MeySelect,
  MeySourceView,
  MeySwitch,
  MeyTable,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTheme,
} from "@meymatrix/ui";
import "@meymatrix/ui/themes/base";
import "@meymatrix/ui/themes/neutral";
import "@meymatrix/ui/themes/porcelain";
import "@meymatrix/ui/themes/brutal";
import "@meymatrix/ui/themes/paper";
import "@meymatrix/ui/themes/signal";
import "@meymatrix/ui/themes/way";
import "@meymatrix/ui/themes/geist";
import "@meymatrix/ui/themes/darkplus";

export const metadata: Metadata = {
  title: "Pack preview matrix",
  description: "Every theme pack × mode × core component surface, for screenshot sign-off.",
  robots: { index: false, follow: false },
};

/**
 * Pack preview harness (loop round 7 investigation): renders the core
 * component matrix under every pack in every supported mode so a pack's
 * light/dark voices can be screenshot-reviewed in one place. Pack CSS is
 * imported here per-route; the docs site keeps its own wiring.
 */
const PACKS: { id: string; modes: ("dark" | "light")[] }[] = [
  { id: "neutral", modes: ["dark", "light"] },
  { id: "porcelain", modes: ["light"] },
  { id: "brutal", modes: ["dark"] },
  { id: "paper", modes: ["light", "dark"] },
  { id: "signal", modes: ["dark"] },
  { id: "way", modes: ["dark"] },
  { id: "geist", modes: ["dark", "light"] },
  { id: "darkplus", modes: ["dark", "light"] },
];

const SAMPLE_CODE = `import { useState } from "react";

// Crib note: preview fixture, not app code.
export function Fixture() {
  const [ready, setReady] = useState(false);
  return <button onClick={() => setReady(true)}>Go</button>;
}`;

function Matrix() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <MeyButton>Primary</MeyButton>
        <MeyButton variant="secondary">Secondary</MeyButton>
        <MeyButton variant="ghost">Ghost</MeyButton>
      </div>
      <MeyCard className="p-4">
        <p className="text-sm">Card surface — headline voice check.</p>
      </MeyCard>
      <div className="flex flex-col gap-2">
        <MeyLabel htmlFor="pp-input">Label</MeyLabel>
        <MeyInput id="pp-input" placeholder="Input placeholder" />
        <MeySelect aria-label="Select" defaultValue="a">
          <option value="a">Option A</option>
          <option value="b">Option B</option>
        </MeySelect>
        <label className="flex items-center gap-2 text-sm">
          <MeySwitch defaultChecked aria-label="Toggle" /> Toggle
        </label>
      </div>
      <MeyTabs defaultValue="one">
        <MeyTabsList>
          <MeyTabsTrigger value="one">One</MeyTabsTrigger>
          <MeyTabsTrigger value="two">Two</MeyTabsTrigger>
        </MeyTabsList>
        <MeyTabsContent value="one">First panel</MeyTabsContent>
        <MeyTabsContent value="two">Second panel</MeyTabsContent>
      </MeyTabs>
      <MeyTable
        caption="Fixture table"
        columns={[
          { key: "name", label: "Name" },
          { key: "state", label: "State" },
        ]}
        rows={[{ name: "alpha", state: "Ready" }, { name: "beta", state: "Queued" }]}
      />
      <MeyConsole
        label="Console"
        rows={[
          { id: "1", severity: "info", message: "Fixture booted." },
          { id: "2", severity: "warn", message: "Fixture is a demo." },
        ]}
      />
      <MeySourceView language="tsx" value={SAMPLE_CODE} label="Source fixture" className="rounded-md border" />
    </div>
  );
}

export default function PackPreviewPage() {
  return (
    <main data-pack-preview className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-semibold">Pack preview matrix</h1>
      <p className="mb-8 text-sm opacity-70">
        Every pack in every supported mode. Screenshot sign-off lives here — a pack is done when
        both modes have been looked at, not only when it validates.
      </p>
      <div className="flex flex-col gap-10">
        {PACKS.map((pack) => (
          <section key={pack.id} data-pack={pack.id}>
            <h2 className="mb-3 text-lg font-semibold">{pack.id}</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {pack.modes.map((mode) => (
                <div key={mode} data-pack-mode={`${pack.id}:${mode}`} className="overflow-hidden rounded-xl border">
                  <p className="border-b px-4 py-2 text-xs tracking-widest uppercase opacity-70">
                    {pack.id} — {mode}
                  </p>
                  <MeyTheme theme={pack.id} mode={mode}>
                    <Matrix />
                  </MeyTheme>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
