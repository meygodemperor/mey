import type { ReactNode } from "react";
import { MeyEye, MeyHeroWordmark } from "@meymatrix/ui";

/**
 * DocumentHero — the founding-document header (Constitution and
 * Roadmap share it): the abyss eye over the hero lockup with the
 * MEYVANGD tag and BUILDING THE AWAKENING sticker, then the document
 * title in the lit gradient cut and its intro line.
 */
export default function DocumentHero({
  title,
  intro,
  gradient = false,
  children,
}: {
  title: string;
  intro: string;
  /** The Constitution's title runs the lit gradient cut; the Roadmap's is plain paper. */
  gradient?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-16 pb-10 text-center sm:pt-20">
      <div className="w-[260px] sm:w-[340px]" aria-hidden>
        <MeyEye element="abyss" fluid crop glow="#ff0066" label="MeyVanguard abyss eye — the sword" />
      </div>
      <div className="mt-2" style={{ fontSize: "clamp(2.4rem, 7vw, 4.25rem)" }}>
        <MeyHeroWordmark element="abyss" name="Vanguard" tag="MEYVANGD" caption="Building the Awakening" />
      </div>
      <h1
        className={`${gradient ? "struggle-gradient" : ""} mt-6 text-5xl font-bold sm:text-6xl md:text-7xl`}
        style={gradient ? undefined : { color: "var(--mey-text)" }}
      >
        {title}
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
        {intro}
      </p>
      {children}
    </header>
  );
}
