/**
 * @meymatrix/academy types — the guidance library (PLAN §5.4).
 * App-owned guide registries (versioned in git) register Guide values here;
 * the engine only matches and assembles — it never gates access.
 */

/** Guide (read-through) vs reference (look-it-up) content. */
export type GuideKind = "guide" | "reference";

/** One body block of guide content. */
export type GuideBlock = { type: "p"; text: string } | { type: "list"; items: string[] };

/** One guidance entry in an app-owned registry. */
export interface Guide {
  /** Namespaced id, e.g. "meyvanguard/your-weight-explained". */
  id: string;
  title: string;
  summary: string;
  /** Reading time in minutes. */
  minutes: number;
  kind: GuideKind;
  body: GuideBlock[];
  /** Surfaces this guide belongs on; empty means it never matches a context. */
  surfaces: string[];
  tags: string[];
  /** Constitution clause numbers this guide explains, where real. */
  clauseRefs?: number[];
  version: number;
}

/** The surface (and optional interest tags) a reader is standing on. */
export interface GuideContext {
  surface: string;
  tags?: string[];
}

/**
 * A compiled explainer for one matter/opportunity: the matched guides with
 * their ids and the deduped union of their clause references.
 */
export interface Dossier {
  title: string;
  summary: string;
  affected?: string;
  guideIds: string[];
  clauseRefs: number[];
  explainer: Guide[];
}
