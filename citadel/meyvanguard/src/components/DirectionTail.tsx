import type { CSSProperties } from "react";
import type { DirectionPageSpec } from "@/lib/directions";
import { DoctrineStrip } from "./DirectionBlocks";
import { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "./DirectionHeader";
import MusterForm from "./MusterForm";

/**
 * DirectionTail — the close every direction page shares: the doctrine
 * strip quoting the Constitution clauses behind the seat, then the
 * muster roll. Scopes the seat's accent vars for both.
 */
export default function DirectionTail({ spec }: { spec: DirectionPageSpec }) {
  const doctrine = spec.blocks.find((b) => b.kind === "doctrine");
  const style = {
    "--dir-accent": ELEMENT_ACCENTS[spec.element] ?? "#ff0066",
    "--dir-accent-ink": ELEMENT_ACCENTS_INK[spec.element] ?? "#c4004d",
  } as CSSProperties;
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-14 px-6 pt-4 pb-24" style={style}>
      {doctrine?.kind === "doctrine" && (
        <DoctrineStrip heading={doctrine.heading} eyebrow={doctrine.eyebrow} clauseNs={doctrine.clauseNs} note={doctrine.note} />
      )}
      <MusterForm kind={spec.musterKind} title={spec.musterTitle} body={spec.musterBody} />
    </div>
  );
}
