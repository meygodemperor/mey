"use client";

import { MeyEye } from "@meygod/core";
import { MEY_CULTS } from "../cults";

/**
 * MeyCultIndex — the seven-seals strip. Eye chips with jump-links,
 * placed after the manifesto so the lost get a map and the decided
 * get a shortcut.
 */
export default function MeyCultIndex() {
  return (
    <nav
      aria-label="The seven cults"
      className="relative z-10 mx-auto w-full max-w-[1200px] px-6 pb-4 pt-2"
    >
      <div className="flex flex-wrap items-stretch justify-center gap-2 sm:gap-3">
        {MEY_CULTS.map((cult, i) => (
          <a
            key={cult.id}
            href={`#cult-${cult.id}`}
            className="meycult-landing-card flex min-w-[100px] flex-1 flex-col items-center gap-1.5 px-3 py-3 transition-transform hover:-translate-y-1"
          >
            <span className="block w-9">
              <MeyEye brand={cult.eye} fluid glow={false} label={cult.name} />
            </span>
            <span
              className="text-[10px] font-bold uppercase tracking-[0.15em] text-text-muted"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {String(i + 1).padStart(2, "0")} · {cult.primary.label}
            </span>
          </a>
        ))}
      </div>
    </nav>
  );
}
