"use client";

import { MeyEye } from "@meygod/core";
import { getCult } from "@meycult/core";
import SiteShell from "./SiteShell";

export interface ControlShellProps {
  cult: string;
}

/**
 * ControlShell — thin placeholder for a cult's primary control route.
 * Enthrones the owning cult's eye via the owner tag; full control UIs
 * (Bazaar, Forge, Prophecies, Library, Oracle, Quests, Heroes) land
 * post-migration.
 */
export default function ControlShell({ cult }: ControlShellProps) {
  const canon = getCult(cult);
  return (
    <SiteShell cult={canon.id}>
      <section className="relative z-10 mx-auto flex w-full max-w-[800px] flex-col items-center px-6 py-32 text-center">
        <div className="w-[160px]">
          <MeyEye brand={canon.eye} fluid accent={canon.color} glow={canon.color} />
        </div>
        <p
          className="mt-6 uppercase tracking-[0.25em]"
          style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: canon.color }}
        >
          {canon.name} · {canon.verb}
        </p>
        <h1
          className="mt-2 text-4xl font-light uppercase tracking-[0.08em] text-white"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {canon.primary.label}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-text-muted">
          {canon.blurb}
        </p>
        <p className="mt-4 text-xs text-text-muted">
          The {canon.primary.label} control is still being forged. The {canon.secondary.label} follows after.
        </p>
      </section>
    </SiteShell>
  );
}
