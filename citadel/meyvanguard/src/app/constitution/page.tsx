import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MeyWordmark } from "@meymatrix/ui";
import DocumentHero from "@/components/DocumentHero";
import { CONSTITUTION_PARTS, CONSTITUTION_PREAMBLE } from "@/lib/constitution-data";
import { CONSTITUTION_CORE, CONSTITUTION_STATUS_BANNER, CONSTITUTION_SYMBOLIC } from "@/lib/constitution-core";

export const metadata: Metadata = {
  title: "The Constitution",
  description:
    "Power to the people, by its heroes. Adopted as the founding law of the movement — the authority structure, the Agencies, the Platform, and the stewardship that holds every office in trust.",
  alternates: { canonical: "/constitution" },
};

/**
 * Inline brand mark inside clause text — the live .const-mark: "Mey"
 * in the logo face, "Vanguard" in the hero face and pink, at text size.
 * Splits item copy on the full brand name so every mention renders
 * as the two-tone wordmark, never plain text.
 */
function MarkedText({ text }: { text: string }) {
  const parts = text.split("MeyVanguard");
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && (
            <span style={{ fontSize: "1em" }}>
              <MeyWordmark element="abyss" name="Vanguard" />
            </span>
          )}
        </span>
      ))}
    </>
  );
}

/** Split a clause item into its blush mono marker + body text. */
function splitMarker(item: string): { marker: string; body: ReactNode } {
  const numbered = item.match(/^(\d+\.)\s+(.*)$/s);
  if (numbered) return { marker: numbered[1], body: <MarkedText text={numbered[2]} /> };
  const bulleted = item.match(/^·\s+(.*)$/s);
  if (bulleted) return { marker: "·", body: <MarkedText text={bulleted[1]} /> };
  return { marker: "", body: <MarkedText text={item} /> };
}

const CONTENTS = [
  { id: "preamble", numeral: "", title: "Preamble" },
  ...CONSTITUTION_PARTS.map((p) => ({ id: p.id, numeral: p.numeral, title: p.title })),
];

/**
 * The Constitution — recreated 1:1 from the live page (measured):
 * 240px contents rail + 920px text column (1200px wrap, 40px gap);
 * the Preamble alone sits in a glass panel (Oswald paper text); part
 * heads are caption-mono label + Unbounded title; clauses are bare
 * text blocks (hairline between them) — Unbounded one-line heading,
 * blush mono markers, muted items with inline wordmarks.
 */
export default function ConstitutionPage() {
  return (
    <div className="pb-24">
      <DocumentHero
        gradient
        title="The Constitution"
        intro="Power to the people, by its heroes. Adopted as the founding law of the movement — the authority structure, the Agencies, the Platform, and the stewardship that holds every office in trust."
      />

      <div className="const-body">
        <aside className="const-toc" aria-label="Constitution contents">
          <nav className="const-toc-inner" aria-label="Constitution contents">
            <p className="const-toc-title">Contents</p>
            <ol>
              {CONTENTS.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`}>
                    {c.numeral && <span className="const-toc-part">{c.numeral}</span>}
                    {c.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="const-doc">
          <section id="core" className="scroll-mt-40" aria-label="The constitution core">
            <div className="const-part-head">
              <span className="const-part-label">The Core</span>
              <h2>What the platform runs on</h2>
            </div>
            <p className="mb-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {CONSTITUTION_STATUS_BANNER}
            </p>
            {CONSTITUTION_CORE.map((c) => (
              <div key={c.clause} className="const-clause">
                <h3>
                  Clause {c.clause} {c.label}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{c.text}</p>
              </div>
            ))}
            <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Published as founding text, symbolic in the app:{" "}
              {CONSTITUTION_SYMBOLIC.map((s) => `clauses ${s.clauses} (${s.label})`).join(" · ")}.
              The Avatar seat holds no powers in the platform — no veto, no solo amendment, no fund control.
              The full founding text follows; where the core above and the text differ, the renegotiation
              happens in the open, clause by clause.
            </p>
          </section>

          <section id="preamble" className="scroll-mt-40" aria-label="Preamble">
            <div className="const-preamble">
              {CONSTITUTION_PREAMBLE.map((para, i) => (
                <p key={i} className={i === CONSTITUTION_PREAMBLE.length - 1 ? "const-preamble-last" : undefined}>
                  <MarkedText text={para} />
                </p>
              ))}
            </div>
          </section>

          {CONSTITUTION_PARTS.map((part) => (
            <section key={part.id} id={part.id} className="const-part scroll-mt-40" aria-label={`${part.numeral}: ${part.title}`}>
              <div className="const-part-head">
                <span className="const-part-label">{part.numeral}</span>
                <h2>{part.title}</h2>
              </div>
              {part.clauses.map((clause, ci) => (
                <div key={clause.n ?? clause.title} className="const-clause" data-first={ci === 0 ? "" : undefined}>
                  <h3>
                    Clause {clause.n} {clause.title}
                  </h3>
                  <ul>
                    {clause.items.map((item, i) => {
                      const { marker, body } = splitMarker(item);
                      return (
                        <li key={i}>
                          <span className="const-marker" aria-hidden={marker === ""}>
                            {marker}
                          </span>
                          <span>{body}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
