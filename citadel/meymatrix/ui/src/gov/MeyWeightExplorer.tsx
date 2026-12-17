import type { CSSProperties } from "react";
import { cn } from "../cn";
import "./gov.css";

/**
 * The weight factor breakdown, spelled out in primitives.
 *
 * Structurally identical to the `@meymatrix/gov` engine's `WeightFactors`:
 * `@meymatrix/ui` stays dependency-free of the pure engine packages, and an
 * app may pass an engine `WeightFactors` value directly (structural typing).
 * The engine owns the math (`computeWeight` / `WEIGHT_POLICY_V1`); this
 * component only renders a finished breakdown.
 */
export interface MeyWeightFactors {
  base: number;
  stakeMultiplier: number;
  competenceMultiplier: number;
  /** National-scope compression toward equality was applied. */
  compressed: boolean;
  /** Party-realm equal vote: every voter carries the same weight. */
  partyEqual: boolean;
  weight: number;
}

export interface MeyWeightExplorerProps {
  /** Finished factor breakdown (see MeyWeightFactors). */
  factors: MeyWeightFactors;
  /** Whose weight this is (e.g. a hero handle); defaults to a generic heading. */
  voterLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyWeightExplorer — "base × stake × competence = weight" for one voter on
 * one matter, with plain notes when party-equal or compressed shaping
 * applied. Server-safe presentational; no policy lives here.
 */
export function MeyWeightExplorer({ factors, voterLabel, className, style }: MeyWeightExplorerProps) {
  const { base, stakeMultiplier, competenceMultiplier, compressed, partyEqual, weight } = factors;
  return (
    <section className={cn("mey-gov-weight", className)} style={style} data-mey-weight-explorer aria-label="Vote weight breakdown">
      <h3 className="mey-gov-weight__title">{voterLabel ? `Weight for ${voterLabel}` : "Vote weight"}</h3>
      <p className="mey-gov-weight__equation" aria-label={`Base ${base}, times stake ${stakeMultiplier}, times competence ${competenceMultiplier}, equals weight ${weight}`}>
        <span aria-hidden="true">
          <strong>{base}</strong> base <span className="mey-gov-weight__op">×</span> <strong>{stakeMultiplier}</strong> stake{" "}
          <span className="mey-gov-weight__op">×</span> <strong>{competenceMultiplier}</strong> competence{" "}
          <span className="mey-gov-weight__op">=</span> <strong className="mey-gov-weight__result">{weight}</strong>
        </span>
      </p>
      {partyEqual ? (
        <p className="mey-gov-weight__note">Party-equal: one hero, one vote — every voter carries the same weight on this matter.</p>
      ) : null}
      {compressed ? (
        <p className="mey-gov-weight__note">Compressed toward equality for this scope, then clamped.</p>
      ) : null}
    </section>
  );
}
