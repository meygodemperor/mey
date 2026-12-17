import type { Metadata } from "next";
import { MeyEye } from "@meymatrix/ui";
import { FactoryTabs } from "@/components/seat/FactoryTabs";

export const metadata: Metadata = {
  title: "Factory Shelves",
  description: "Pick a factory shelf — catalogue, workshop, materials, loadout or the 3D forge.",
  alternates: { canonical: "/shelves" },
};

/**
 * The selector page (Avatar seat ritual): the expanded mandala owns
 * the screen between the nav bars; picking an eye routes to that
 * shelf. The header is a compact plate above the stage (z-90, like
 * Avatar's slug header) — kept short so every shelf eye stays clear
 * of it at phone width.
 */
export default function ShelvesPage() {
  return (
    <main data-factory-selector="" className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-6 sm:pt-40">
      <div
        className="relative z-[90] flex items-start gap-4 rounded-2xl border p-4 backdrop-blur sm:p-5"
        style={{
          borderColor: "var(--mey-line-strong)",
          background: "color-mix(in srgb, var(--mey-bg) 82%, transparent)",
        }}
      >
        <MeyEye element="earth" size={44} />
        <div>
          <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.18em]" style={{ color: "var(--mey-accent)" }}>
            Earth · Haven · Pick a shelf
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold leading-tight sm:text-4xl">Factory Shelves</h1>
          <p className="mt-2 hidden max-w-xl text-sm leading-relaxed sm:block" style={{ color: "var(--mey-text-muted)" }}>
            The mandala below is the shelf picker. Tap an eye — or use the axial row — to walk
            the factory floor.
          </p>
        </div>
      </div>
      <FactoryTabs />
    </main>
  );
}
