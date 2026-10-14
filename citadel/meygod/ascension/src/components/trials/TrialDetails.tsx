"use client";

import type { ElementMeta } from "@meygod/core/trials";
import { guideFor } from "@/lib/trials/guides";

/** TrialDetails — the fuller read below the card row: one landing-style
 * section per part of the practice. */
export default function TrialDetails({ meta }: { meta: ElementMeta }) {
  const guide = guideFor(meta.id);

  return (
    <div className="mx-auto max-w-3xl space-y-12">
      {guide.sections.map((s) => (
        <section key={s.title} className="text-center">
          <h3
            className="font-[family-name:var(--font-heading)] text-2xl font-bold uppercase tracking-wide sm:text-3xl"
            style={{ color: meta.color }}
          >
            {s.title}
          </h3>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[var(--color-text-muted)]">
            {s.body}
          </p>
        </section>
      ))}
    </div>
  );
}
