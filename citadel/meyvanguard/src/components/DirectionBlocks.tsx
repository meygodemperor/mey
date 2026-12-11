import type { CSSProperties } from "react";
import Link from "next/link";
import { MeyCard } from "@meymatrix/ui";
import { CONSTITUTION_PARTS, type ConstitutionClause } from "@/lib/constitution-data";
import type { DirectionBlock } from "@/lib/directions";

const muted: CSSProperties = { color: "var(--mey-text-muted)" };
const ink: CSSProperties = { color: "var(--mey-text)" };

/** Resolve a clause number to the clause + its part (for the doctrine link). */
function findClause(n: number): { clause: ConstitutionClause; partId: string; numeral: string } | null {
  for (const part of CONSTITUTION_PARTS) {
    const clause = part.clauses.find((c) => c.n === n);
    if (clause) return { clause, partId: part.id, numeral: part.numeral };
  }
  return null;
}

/**
 * DoctrineStrip — what the Constitution actually says, quoted from the
 * structured content file: clause title + its opening items, with a
 * link into the full text. This is the authority every direction
 * page stands on.
 */
export function DoctrineStrip({
  heading,
  eyebrow,
  clauseNs,
  note,
}: {
  heading?: string;
  eyebrow?: string;
  clauseNs: number[];
  note?: string;
}) {
  const found = clauseNs.map(findClause).filter((f) => f !== null);
  if (!found.length) return null;
  return (
    <div className="mx-auto w-full max-w-4xl">
      {eyebrow && (
        <p className="mb-2 text-center font-mono text-[11px] uppercase tracking-[0.25em]" style={muted}>
          {eyebrow}
        </p>
      )}
      {heading && (
        <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl" style={ink}>
          {heading}
        </h2>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {found.map(({ clause, partId, numeral }) => (
          <MeyCard key={clause.n} className="p-6 text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--dir-accent, var(--mey-accent))" }}>
              Clause {clause.n} · {numeral}
            </p>
            <h3 className="mt-2 font-semibold" style={ink}>
              {clause.title}
            </h3>
            {clause.items.slice(0, 2).map((item, i) => (
              <p key={i} className="mt-2 text-sm leading-relaxed" style={muted}>
                {item}
              </p>
            ))}
            <Link href={`/constitution#${partId}`} className="vg-doctrine-link mt-4 inline-block text-sm font-medium">
              Read {numeral} in the Constitution →
            </Link>
          </MeyCard>
        ))}
      </div>
      {note && (
        <p className="mx-auto mt-5 max-w-2xl text-center text-sm leading-relaxed" style={muted}>
          {note}
        </p>
      )}
    </div>
  );
}

/** Renders one spec block (paragraphs / cards / list / doctrine). */
export function DirectionBlockView({ block }: { block: DirectionBlock }) {
  if (block.kind === "doctrine") {
    return <DoctrineStrip heading={block.heading} eyebrow={block.eyebrow} clauseNs={block.clauseNs} note={block.note} />;
  }
  if (block.kind === "paras") {
    return (
      <div className="mx-auto w-full max-w-3xl">
        {block.heading && (
          <h2 className="mb-4 text-center text-2xl font-bold sm:text-3xl" style={ink}>
            {block.heading}
          </h2>
        )}
        <div className="grid gap-4">
          {block.paragraphs.map((p, i) => (
            <p key={i} className="leading-relaxed" style={muted}>
              {p}
            </p>
          ))}
        </div>
      </div>
    );
  }
  if (block.kind === "cards") {
    return (
      <div className="mx-auto w-full max-w-4xl">
        {block.eyebrow && (
          <p className="mb-2 text-center font-mono text-[11px] uppercase tracking-[0.25em]" style={muted}>
            {block.eyebrow}
          </p>
        )}
        {block.heading && (
          <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl" style={ink}>
            {block.heading}
          </h2>
        )}
        <div className={`grid gap-4 ${block.cols === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
          {block.cards.map((c) => (
            <MeyCard key={c.title} className="p-5 text-left sm:p-6">
              <h3 className="font-semibold" style={ink}>
                {c.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed" style={muted}>
                {c.body}
              </p>
              {c.meta && (
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--dir-accent, var(--mey-accent))" }}>
                  {c.meta}
                </p>
              )}
            </MeyCard>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-4xl">
      {block.eyebrow && (
        <p className="mb-2 text-center font-mono text-[11px] uppercase tracking-[0.25em]" style={muted}>
          {block.eyebrow}
        </p>
      )}
      {block.heading && (
        <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl" style={ink}>
          {block.heading}
        </h2>
      )}
      <MeyCard className="p-2 text-left sm:p-3">
        {block.items.map((item, i) => (
          <div key={item.title} className="px-4 py-3" style={i > 0 ? { borderTop: "1px solid var(--mey-line)" } : undefined}>
            <p className="text-sm font-semibold" style={ink}>
              {item.title}
            </p>
            <p className="mt-0.5 text-sm leading-relaxed" style={muted}>
              {item.body}
            </p>
          </div>
        ))}
      </MeyCard>
    </div>
  );
}
