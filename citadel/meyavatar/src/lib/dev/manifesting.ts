/**
 * MeyAvatar dev manifesting bench (v3) — isolated, localStorage-only, no
 * PWA sync. The act of manifestating is transformation; manifestations are
 * the elements; manifesting is the process.
 *
 * A manifesting takes n element manifestations toward m possible ones. It
 * never promises a result. Eyes are optional: an element starts unseated
 * and you seat it yourself whenever you want.
 *
 * Purely additive experiment under src/lib/dev: deleting src/app/dev,
 * src/lib/dev and src/components/dev removes it entirely.
 */
"use client";

import { useSyncExternalStore } from "react";
import type { MeyGatewayElement } from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";

export type { MeyGatewayElement };

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

export type MeyElementKind =
  | "target"
  | "input"
  | "step"
  | "outcome"
  | "condition"
  | "manifesting"
  | "attempt"
  | "observation"
  | "hypothesis"
  | "unknown"
  | "prediction"
  | "lesson";

export type MeyLikelihood = "long-shot" | "unlikely" | "even-odds" | "likely" | "almost-sure" | "unknown";
export type MeyConfidence = "low" | "medium" | "high" | "unknown";
export type MeyOutcomeKind = "intended" | "byproduct" | "waste" | "hazard" | "surprise";
export type MeyMaturity = "probe" | "routine";
export type MeyStepCertainty = "known" | "uncertain" | "unknown";
export type MeyInputRole = "ingredient" | "tool";

export const MEY_MANIFESTING_KINDS: MeyElementKind[] = [
  "target",
  "input",
  "step",
  "outcome",
  "condition",
  "manifesting",
  "attempt",
  "observation",
  "hypothesis",
  "unknown",
  "prediction",
  "lesson",
];

/** Short game-UI labels — tiles, not sentences. */
export const MEY_KIND_LABEL: Record<MeyElementKind, string> = {
  target: "target",
  input: "resource",
  step: "process",
  outcome: "craft",
  condition: "condition",
  manifesting: "manifestation",
  attempt: "run",
  observation: "note",
  hypothesis: "hunch",
  unknown: "mystery",
  prediction: "call",
  lesson: "loot",
};

export const MEY_LIKELIHOODS: MeyLikelihood[] = ["long-shot", "unlikely", "even-odds", "likely", "almost-sure", "unknown"];

/** 0–5 meter fill per likelihood. "don't know" shows empty. */
export const MEY_LIKELIHOOD_PIPS: Record<MeyLikelihood, number> = {
  "long-shot": 1,
  unlikely: 2,
  "even-odds": 3,
  likely: 4,
  "almost-sure": 5,
  unknown: 0,
};

export const MEY_LIKELIHOOD_LABEL: Record<MeyLikelihood, string> = {
  "long-shot": "long shot",
  unlikely: "unlikely",
  "even-odds": "even odds",
  likely: "likely",
  "almost-sure": "almost sure",
  unknown: "don't know",
};

export const MEY_CONFIDENCES: MeyConfidence[] = ["low", "medium", "high", "unknown"];

export const MEY_CONFIDENCE_PIPS: Record<MeyConfidence, number> = {
  low: 1,
  medium: 2,
  high: 3,
  unknown: 0,
};

export const MEY_OUTCOME_KINDS: MeyOutcomeKind[] = ["intended", "byproduct", "waste", "hazard", "surprise"];

export const MEY_OUTCOME_KIND_LABEL: Record<MeyOutcomeKind, string> = {
  intended: "craft",
  byproduct: "side",
  waste: "scrap",
  hazard: "risk",
  surprise: "???",
};

export const MEY_STEP_CERTAINTIES: MeyStepCertainty[] = ["known", "uncertain", "unknown"];

export const MEY_STEP_PIPS: Record<MeyStepCertainty, number> = {
  known: 3,
  uncertain: 2,
  unknown: 0,
};

export const MEY_INPUT_ROLES: MeyInputRole[] = ["ingredient", "tool"];

/** Eye options for seating an element — unseated until you choose. */
export const MEY_DEV_MANIFESTING_EYES = Object.keys(GATEWAY_TAGS) as MeyGatewayElement[];

/**
 * Counts below this are "too few to tell". Load-bearing: a rate from one
 * or two runs reads as knowledge when it is not.
 */
export const MEY_DEV_MIN_RUNS_FOR_RATE = 3;

const STORAGE_KEY = "mey-dev-manifesting-v1";

// ---------------------------------------------------------------------------
// Nodes — every node is a manifestation (an element)
// ---------------------------------------------------------------------------

export interface MeyElementBase {
  id: string;
  name: string;
  note: string;
  /** Null = unseated. Seat it yourself, per element, whenever you want. */
  eye: MeyGatewayElement | null;
  createdAt: string;
  updatedAt: string;
}

export interface MeyTargetNode extends MeyElementBase {
  kind: "target";
}

export interface MeyInputNode extends MeyElementBase {
  kind: "input";
  role: MeyInputRole;
}

export interface MeyStepNode extends MeyElementBase {
  kind: "step";
  certainty: MeyStepCertainty;
}

export interface MeyOutcomeNode extends MeyElementBase {
  kind: "outcome";
  outcomeKind: MeyOutcomeKind;
  likelihood: MeyLikelihood;
}

export interface MeyConditionNode extends MeyElementBase {
  kind: "condition";
}

export interface MeyManifestingNode extends MeyElementBase {
  kind: "manifesting";
  targetId: string | null;
  inputIds: string[];
  stepIds: string[];
  outcomeIds: string[];
  conditionIds: string[];
  unknownIds: string[];
  /** Manifestings about other manifestings — the meta move. */
  metaIds: string[];
  maturity: MeyMaturity;
  derivedFrom: string[];
  revises: string | null;
}

export interface MeyPredictionNode extends MeyElementBase {
  kind: "prediction";
  outcomeId: string | null;
  likelihood: MeyLikelihood;
  frozenAt: string | null;
}

export interface MeyAttemptNode extends MeyElementBase {
  kind: "attempt";
  manifestingId: string | null;
  predictionIds: string[];
  observationIds: string[];
  outcomeIds: string[];
  conditionIds: string[];
  deviations: string;
  affordableLoss: string;
  surprise: string;
  startedAt: string;
  finishedAt: string | null;
}

export interface MeyObservationNode extends MeyElementBase {
  kind: "observation";
  attemptId: string | null;
  at: string;
}

export interface MeyHypothesisNode extends MeyElementBase {
  kind: "hypothesis";
  claim: string;
  likelihood: MeyLikelihood;
  confidence: MeyConfidence;
  rivalIds: string[];
  history: Array<{ at: string; likelihood: MeyLikelihood; confidence: MeyConfidence; because: string }>;
}

export interface MeyUnknownNode extends MeyElementBase {
  kind: "unknown";
  question: string;
  aboutIds: string[];
  resolvedBy: string[];
}

export interface MeyLessonNode extends MeyElementBase {
  kind: "lesson";
  scope: string;
  evidenceIds: string[];
}

export type MeyElementNode =
  | MeyTargetNode
  | MeyInputNode
  | MeyStepNode
  | MeyOutcomeNode
  | MeyConditionNode
  | MeyManifestingNode
  | MeyPredictionNode
  | MeyAttemptNode
  | MeyObservationNode
  | MeyHypothesisNode
  | MeyUnknownNode
  | MeyLessonNode;

export type MeyNodeOfKind<K extends MeyElementKind> = Extract<MeyElementNode, { kind: K }>;

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

interface MeyBenchFile {
  version: 1;
  nodes: MeyElementNode[];
}

let cache: MeyElementNode[] | null = null;
let primed = false;
const listeners = new Set<() => void>();

function nowIso(): string {
  return new Date().toISOString();
}

let fallbackCounter = 0;

/**
 * Random IDs without requiring a secure context: iPhones on plain-http LAN
 * have no crypto.randomUUID, and the bench must not die there.
 */
function newId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `fallback-${Date.now().toString(36)}-${(fallbackCounter++).toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
  return `${prefix}-${rand}`;
}

function readStorage(): MeyElementNode[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<MeyBenchFile>;
    return Array.isArray(parsed.nodes) ? parsed.nodes : [];
  } catch {
    return [];
  }
}

function persist(nodes: MeyElementNode[]): void {
  cache = nodes;
  if (typeof window !== "undefined") {
    try {
      const file: MeyBenchFile = { version: 1, nodes };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(file));
    } catch {
      // Quota or privacy mode — the in-memory cache still works for the session.
    }
  }
}

function prime(): void {
  if (primed) return;
  primed = true;
  cache = readStorage();
}

function notify(): void {
  for (const listener of listeners) listener();
}

function getSnapshot(): MeyElementNode[] | null {
  if (typeof window === "undefined") return null;
  prime();
  return cache ?? [];
}

function getServerSnapshot(): MeyElementNode[] | null {
  return null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function mutate(next: MeyElementNode[]): MeyElementNode[] {
  persist(next);
  notify();
  return cache ?? [];
}

function base<K extends MeyElementKind>(
  kind: K,
  name: string,
  note = "",
  eye: MeyGatewayElement | null = null,
): MeyElementBase & { kind: K } {
  const at = nowIso();
  return { id: newId(kind), kind, name: name.trim(), note: note.trim(), eye, createdAt: at, updatedAt: at };
}

function addNodes(nodes: MeyElementNode[]): MeyElementNode[] {
  prime();
  return mutate([...(cache ?? []), ...nodes]);
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

export function useMeyBench(): MeyElementNode[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useMeyBenchNode(id: string): MeyElementNode | null | undefined {
  const nodes = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (nodes === null) return undefined;
  return nodes.find((node) => node.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export function readBench(): MeyElementNode[] {
  prime();
  return [...(cache ?? [])];
}

export function readBenchNode(id: string): MeyElementNode | null {
  prime();
  return (cache ?? []).find((node) => node.id === id) ?? null;
}

export function nameOf(nodes: MeyElementNode[], id: string | null): string {
  if (!id) return "—";
  return nodes.find((node) => node.id === id)?.name ?? "missing";
}

export function eyeOf(node: MeyElementNode): MeyGatewayElement {
  return node.eye ?? "sun";
}

export function nodesOfKind<K extends MeyElementKind>(nodes: MeyElementNode[], kind: K): Array<MeyNodeOfKind<K>> {
  return nodes.filter((node): node is MeyNodeOfKind<K> => node.kind === kind);
}

export function countByKind(nodes: MeyElementNode[]): Record<MeyElementKind, number> {
  const counts = Object.fromEntries(MEY_MANIFESTING_KINDS.map((kind) => [kind, 0])) as Record<
    MeyElementKind,
    number
  >;
  for (const node of nodes) counts[node.kind] += 1;
  return counts;
}

/** Every manifesting that uses this element in any slot. */
export function manifestingsUsing(nodes: MeyElementNode[], id: string): MeyManifestingNode[] {
  return nodesOfKind(nodes, "manifesting").filter(
    (m) =>
      m.targetId === id ||
      m.inputIds.includes(id) ||
      m.stepIds.includes(id) ||
      m.outcomeIds.includes(id) ||
      m.conditionIds.includes(id) ||
      m.unknownIds.includes(id) ||
      m.metaIds.includes(id),
  );
}

export function manifestingRuns(nodes: MeyElementNode[], manifestingId: string): MeyAttemptNode[] {
  return nodesOfKind(nodes, "attempt")
    .filter((attempt) => attempt.manifestingId === manifestingId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** Track record as pips, never a bare rate. */
export function manifestingRecord(
  nodes: MeyElementNode[],
  manifestingId: string,
): { runs: number; hits: number; tooFew: boolean; lastRun: string | null } {
  const runs = manifestingRuns(nodes, manifestingId);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const hits = runs.filter((attempt) =>
    attempt.outcomeIds.some((id) => {
      const node = byId.get(id);
      return node?.kind === "outcome" && node.outcomeKind === "intended";
    }),
  ).length;
  return { runs: runs.length, hits, tooFew: runs.length < MEY_DEV_MIN_RUNS_FOR_RATE, lastRun: runs[0]?.startedAt ?? null };
}

export function manifestingForks(nodes: MeyElementNode[], manifestingId: string): MeyManifestingNode[] {
  return nodesOfKind(nodes, "manifesting").filter((m) => m.revises === manifestingId);
}

export function runPredictions(nodes: MeyElementNode[], attempt: MeyAttemptNode): MeyPredictionNode[] {
  return attempt.predictionIds
    .map((id) => nodes.find((node) => node.id === id))
    .filter((node): node is MeyPredictionNode => node?.kind === "prediction");
}

export function runObservations(nodes: MeyElementNode[], attempt: MeyAttemptNode): MeyObservationNode[] {
  return attempt.observationIds
    .map((id) => nodes.find((node) => node.id === id))
    .filter((node): node is MeyObservationNode => node?.kind === "observation");
}

export function runOutcomes(nodes: MeyElementNode[], attempt: MeyAttemptNode): MeyOutcomeNode[] {
  return attempt.outcomeIds
    .map((id) => nodes.find((node) => node.id === id))
    .filter((node): node is MeyOutcomeNode => node?.kind === "outcome");
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export interface MeyNewManifestingInput {
  name: string;
  note?: string;
  eye?: MeyGatewayElement | null;
  target: { id: string } | { name: string };
  inputs: Array<{ name: string; role: MeyInputRole }>;
  steps: Array<{ name: string; certainty: MeyStepCertainty }>;
  outcomes: Array<{ name: string; outcomeKind: MeyOutcomeKind; likelihood: MeyLikelihood }>;
  conditions: Array<{ name: string }>;
  unknowns: Array<{ question: string }>;
  metaIds: string[];
}

/** Compose a manifesting and shelve it as a probe. Returns the manifesting. */
export function craftManifesting(input: MeyNewManifestingInput): MeyManifestingNode {
  prime();
  const fresh: MeyElementNode[] = [];
  const eye = input.eye ?? null;

  const targetNode: MeyTargetNode = "id" in input.target
    ? (readBenchNode(input.target.id) as MeyTargetNode)
    : ({ ...base("target", input.target.name, "", eye), kind: "target" } as MeyTargetNode);
  if (!("id" in input.target)) fresh.push(targetNode);

  const inputs: MeyInputNode[] = input.inputs
    .filter((row) => row.name.trim())
    .map((row) => ({ ...base("input", row.name, "", eye), kind: "input", role: row.role }));

  const steps: MeyStepNode[] = input.steps
    .filter((row) => row.name.trim())
    .map((row) => ({ ...base("step", row.name, "", eye), kind: "step", certainty: row.certainty }));

  const outcomes: MeyOutcomeNode[] = input.outcomes
    .filter((row) => row.name.trim())
    .map((row) => ({
      ...base("outcome", row.name, "", eye),
      kind: "outcome",
      outcomeKind: row.outcomeKind,
      likelihood: row.likelihood,
    }));

  const conditions: MeyConditionNode[] = input.conditions
    .filter((row) => row.name.trim())
    .map((row) => ({ ...base("condition", row.name, "", eye), kind: "condition" }));

  const unknowns: MeyUnknownNode[] = input.unknowns
    .filter((row) => row.question.trim())
    .map((row) => ({
      ...base("unknown", row.question, "", eye),
      kind: "unknown",
      question: row.question.trim(),
      aboutIds: [],
      resolvedBy: [],
    }));

  const manifesting: MeyManifestingNode = {
    ...base("manifesting", input.name, input.note ?? "", eye),
    kind: "manifesting",
    targetId: targetNode.id,
    inputIds: inputs.map((node) => node.id),
    stepIds: steps.map((node) => node.id),
    outcomeIds: outcomes.map((node) => node.id),
    conditionIds: conditions.map((node) => node.id),
    unknownIds: unknowns.map((node) => node.id),
    metaIds: input.metaIds,
    maturity: "probe",
    derivedFrom: [],
    revises: null,
  };

  addNodes([...fresh, ...inputs, ...steps, ...outcomes, ...conditions, ...unknowns, manifesting]);
  return manifesting;
}

export interface MeyNewRunInput {
  manifestingId: string;
  predictions: Array<{ outcomeId: string; likelihood: MeyLikelihood }>;
  yieldedOutcomeIds: string[];
  conditions: string[];
  observation: string;
  surprise: string;
  deviations: string;
  affordableLoss: string;
}

/** Log one run. Predictions freeze here and are never editable afterwards. */
export function logRun(input: MeyNewRunInput): MeyAttemptNode {
  prime();
  const at = nowIso();
  const predictions: MeyPredictionNode[] = input.predictions.map((row) => ({
    ...base("prediction", "call", "", "sun"),
    kind: "prediction",
    outcomeId: row.outcomeId,
    likelihood: row.likelihood,
    frozenAt: at,
  }));

  const observations: MeyObservationNode[] = input.observation.trim()
    ? [
        {
          ...base("observation", "note", "", "sun"),
          kind: "observation",
          attemptId: null,
          at,
          note: input.observation.trim(),
        },
      ]
    : [];

  const attempt: MeyAttemptNode = {
    ...base("attempt", "run", "", "sun"),
    kind: "attempt",
    manifestingId: input.manifestingId,
    predictionIds: predictions.map((node) => node.id),
    observationIds: [],
    outcomeIds: input.yieldedOutcomeIds,
    conditionIds: input.conditions,
    deviations: input.deviations.trim(),
    affordableLoss: input.affordableLoss.trim(),
    surprise: input.surprise.trim(),
    startedAt: at,
    finishedAt: at,
  };

  for (const observation of observations) observation.attemptId = attempt.id;
  attempt.observationIds = observations.map((node) => node.id);

  addNodes([...predictions, ...observations, attempt]);
  return attempt;
}

/** Seat one element on its eye. */
export function seatElement(id: string, eye: MeyGatewayElement | null): void {
  prime();
  mutate(
    (cache ?? []).map((node) =>
      node.id === id ? { ...node, eye, updatedAt: nowIso() } : node,
    ),
  );
}

/** Copy a manifesting as an adapted fork; the original keeps its record. */
export function forkManifesting(id: string): MeyManifestingNode | null {
  prime();
  const original = (cache ?? []).find((node): node is MeyManifestingNode => node.id === id && node.kind === "manifesting");
  if (!original) return null;
  const fork: MeyManifestingNode = {
    ...original,
    ...base("manifesting", `${original.name} (fork)`, original.note, original.eye),
    kind: "manifesting",
    targetId: original.targetId,
    inputIds: [...original.inputIds],
    stepIds: [...original.stepIds],
    outcomeIds: [...original.outcomeIds],
    conditionIds: [...original.conditionIds],
    unknownIds: [...original.unknownIds],
    metaIds: [...original.metaIds],
    maturity: "probe",
    derivedFrom: [],
    revises: original.id,
  };
  addNodes([fork]);
  return fork;
}

export function deleteNode(id: string): void {
  prime();
  mutate((cache ?? []).filter((node) => node.id !== id));
}

// ---------------------------------------------------------------------------
// Sample bench (loaded on demand, never auto-written)
// ---------------------------------------------------------------------------

const SEED_AT = "2026-12-08T10:00:00.000Z";

function seedBase(name: string, note = ""): MeyElementBase {
  return { id: "", name, note, eye: null, createdAt: SEED_AT, updatedAt: SEED_AT };
}

export const MEY_SEED_WALL = "sample-m-wall";
export const MEY_SEED_LOOP = "sample-m-loop";
export const MEY_SEED_AUTH = "sample-m-auth";
export const MEY_SEED_ESSAY = "sample-m-essay";
export const MEY_SEED_SIT = "sample-m-sit";
export const MEY_SEED_BEDS = "sample-m-beds";
export const MEY_SEED_APP = "sample-m-app";

export function sampleExists(nodes: MeyElementNode[]): boolean {
  return nodes.some((node) => node.id === MEY_SEED_WALL);
}

function seedTarget(id: string, name: string, note = ""): MeyTargetNode {
  return { ...seedBase(name, note), id, kind: "target" };
}

function seedInput(id: string, name: string, role: MeyInputRole): MeyInputNode {
  return { ...seedBase(name), id, kind: "input", role };
}

function seedStep(id: string, name: string, certainty: MeyStepCertainty): MeyStepNode {
  return { ...seedBase(name), id, kind: "step", certainty };
}

function seedOutcome(id: string, name: string, outcomeKind: MeyOutcomeKind, likelihood: MeyLikelihood): MeyOutcomeNode {
  return { ...seedBase(name), id, kind: "outcome", outcomeKind, likelihood };
}

function seedCondition(id: string, name: string): MeyConditionNode {
  return { ...seedBase(name), id, kind: "condition" };
}

function seedUnknown(id: string, question: string, aboutIds: string[]): MeyUnknownNode {
  return { ...seedBase(question), id, kind: "unknown", question, aboutIds, resolvedBy: [] };
}

function seedManifesting(
  id: string, name: string, note: string, targetId: string,
  inputIds: string[], stepIds: string[], outcomeIds: string[],
  conditionIds: string[], unknownIds: string[], metaIds: string[],
  derivedFrom: string[],
): MeyManifestingNode {
  return {
    ...seedBase(name, note), id, kind: "manifesting", targetId,
    inputIds, stepIds, outcomeIds, conditionIds, unknownIds, metaIds,
    maturity: "probe", derivedFrom, revises: null,
  };
}

export function loadSampleBench(): void {
  prime();
  if (sampleExists(cache ?? [])) {
    ensureAppSample();
    notify();
    return;
  }

  const T = seedTarget;
  const I = seedInput;
  const S = seedStep;
  const O = seedOutcome;
  const C = seedCondition;
  const U = seedUnknown;
  const M = seedManifesting;

  const nodes: MeyElementNode[] = [
    // ——— building ———
    T("s-t-wall", "the wall stands plumb"),
    I("s-i-timber", "timber", "ingredient"),
    I("s-i-level", "level", "tool"),
    S("s-s-cut", "measure and cut", "known"),
    S("s-s-raise", "stand the frame", "uncertain"),
    O("s-o-wall", "standing wall", "intended", "likely"),
    O("s-o-offcut", "offcuts", "waste", "likely"),
    O("s-o-wobble", "wobble", "hazard", "unlikely"),
    O("s-o-else-wall", "a surprise", "surprise", "unknown"),
    C("s-c-dry", "dry day"),
    U("s-u-ground", "is the ground level?", ["s-i-timber"]),
    M(MEY_SEED_WALL, "raise the stage wall", "timber, fasteners, a level — one wall",
      "s-t-wall", ["s-i-timber", "s-i-level"], ["s-s-cut", "s-s-raise"],
      ["s-o-wall", "s-o-offcut", "s-o-wobble", "s-o-else-wall"],
      ["s-c-dry"], ["s-u-ground"], [], ["s-run-wall"]),
    // ——— engineering ———
    T("s-t-loop", "deploy in one command"),
    I("s-i-script", "build script", "tool"),
    I("s-i-pipeline", "broken build", "ingredient"),
    S("s-s-cache", "clear the stale cache", "uncertain"),
    O("s-o-green", "green build", "intended", "even-odds"),
    O("s-o-flake", "a new way to fail", "surprise", "unlikely"),
    O("s-o-else-loop", "a surprise", "surprise", "unknown"),
    U("s-u-flake", "which step flakes?", ["s-i-pipeline"]),
    M(MEY_SEED_LOOP, "cut the dev loop", "a manifesting about the build itself",
      "s-t-loop", ["s-i-script", "s-i-pipeline"], ["s-s-cache"],
      ["s-o-green", "s-o-flake", "s-o-else-loop"], [], ["s-u-flake"], [MEY_SEED_AUTH], []),
    // ——— software ———
    T("s-t-auth", "login works end to end"),
    I("s-i-sessions", "session store", "tool"),
    I("s-i-errlog", "error log", "ingredient"),
    S("s-s-repro", "reproduce it locally", "known"),
    S("s-s-token", "trace the token", "uncertain"),
    O("s-o-login", "working login", "intended", "likely"),
    O("s-o-newbug", "new bug", "byproduct", "even-odds"),
    C("s-c-staging", "staging access"),
    U("s-u-device", "does it fail only on device?", ["s-i-errlog"]),
    M(MEY_SEED_AUTH, "ship the auth flow", "sessions and errors",
      "s-t-auth", ["s-i-sessions", "s-i-errlog"], ["s-s-repro", "s-s-token"],
      ["s-o-login", "s-o-newbug"], ["s-c-staging"], ["s-u-device"], [], []),
    // ——— philosophy ———
    T("s-t-essay", "a draft that argues"),
    I("s-i-notes", "notes", "ingredient"),
    I("s-i-para", "stuck paragraph", "ingredient"),
    S("s-s-outline", "outline it", "known"),
    S("s-s-steel", "argue against myself", "uncertain"),
    O("s-o-draft", "draft", "intended", "even-odds"),
    O("s-o-question", "a better question", "byproduct", "likely"),
    O("s-o-confusion", "useful confusion", "surprise", "even-odds"),
    U("s-u-claim", "what am I actually claiming?", ["s-i-para"]),
    M(MEY_SEED_ESSAY, "the essay holds together", "notes into an argument",
      "s-t-essay", ["s-i-notes", "s-i-para"], ["s-s-outline", "s-s-steel"],
      ["s-o-draft", "s-o-question", "s-o-confusion"], [], ["s-u-claim"], [], []),
    // ——— meditation ———
    T("s-t-still", "stillness without fighting"),
    I("s-i-cushion", "cushion", "tool"),
    I("s-i-timer", "timer", "tool"),
    S("s-s-settle", "sit down", "known"),
    S("s-s-breath", "come back to the breath", "uncertain"),
    O("s-o-still", "stillness", "intended", "even-odds"),
    O("s-o-restless", "restlessness", "byproduct", "likely"),
    O("s-o-insight", "insight", "surprise", "unlikely"),
    C("s-c-morning", "early morning"),
    C("s-c-quiet", "quiet house"),
    U("s-u-posture", "does posture matter?", ["s-i-cushion"]),
    M(MEY_SEED_SIT, "sit twenty minutes", "cushion, timer, breathe",
      "s-t-still", ["s-i-cushion", "s-i-timer"], ["s-s-settle", "s-s-breath"],
      ["s-o-still", "s-o-restless", "s-o-insight"], ["s-c-morning", "s-c-quiet"], ["s-u-posture"], [], ["s-run-sit"]),
    // ——— farming ———
    T("s-t-beds", "seedlings planted"),
    I("s-i-seedling", "seedlings", "ingredient"),
    I("s-i-compost", "compost", "ingredient"),
    I("s-i-fork", "fork", "tool"),
    S("s-s-turn", "turn the beds", "known"),
    S("s-s-transplant", "transplant", "known"),
    O("s-o-planted", "planted beds", "intended", "likely"),
    O("s-o-stem", "broken stems", "waste", "unlikely"),
    C("s-c-rain", "rain window"),
    C("s-c-soil", "soil warmth"),
    U("s-u-frost", "will the frost hold off?", []),
    M(MEY_SEED_BEDS, "beds in before rain", "seedlings, compost, one window",
      "s-t-beds", ["s-i-seedling", "s-i-compost", "s-i-fork"], ["s-s-turn", "s-s-transplant"],
      ["s-o-planted", "s-o-stem"], ["s-c-rain", "s-c-soil"], ["s-u-frost"], [], []),
    // ——— runs ———
    {
      ...seedBase("call"), id: "s-pred-wall", kind: "prediction",
      outcomeId: "s-o-wall", likelihood: "likely", frozenAt: "2026-11-21T17:00:00.000Z",
    },
    {
      ...seedBase("note", "two studs short; the frame leaned east"),
      id: "s-obs-wall", kind: "observation", attemptId: "s-run-wall", at: "2026-11-21T19:40:00.000Z",
    },
    {
      ...seedBase("run"), id: "s-run-wall", kind: "attempt", manifestingId: MEY_SEED_WALL,
      predictionIds: ["s-pred-wall"], observationIds: ["s-obs-wall"],
      outcomeIds: ["s-o-wobble", "s-o-offcut"], conditionIds: ["s-c-dry"],
      deviations: "used green timber", affordableLoss: "a Saturday",
      surprise: "the frame leaned east", startedAt: "2026-11-21T15:00:00.000Z", finishedAt: "2026-11-21T19:00:00.000Z",
    },
    {
      ...seedBase("call"), id: "s-pred-sit", kind: "prediction",
      outcomeId: "s-o-still", likelihood: "even-odds", frozenAt: "2026-12-05T05:30:00.000Z",
    },
    {
      ...seedBase("note", "restless until minute twelve, then quiet"),
      id: "s-obs-sit", kind: "observation", attemptId: "s-run-sit", at: "2026-12-05T06:05:00.000Z",
    },
    {
      ...seedBase("run"), id: "s-run-sit", kind: "attempt", manifestingId: MEY_SEED_SIT,
      predictionIds: ["s-pred-sit"], observationIds: ["s-obs-sit"],
      outcomeIds: ["s-o-restless", "s-o-insight"], conditionIds: ["s-c-morning", "s-c-quiet"],
      deviations: "", affordableLoss: "twenty minutes",
      surprise: "the answer to the essay arrived uninvited", startedAt: "2026-12-05T05:40:00.000Z", finishedAt: "2026-12-05T06:00:00.000Z",
    },
  ];

  mutate([...(cache ?? []), ...nodes]);
  ensureAppSample();
}

/**
 * The real one: the manifesting that builds this bench, compiled fully —
 * target, elements, moves, crafts, field, unknowns, recipe, call, run,
 * note, hunch, and lesson. Appended to any bench that lacks it, so older
 * sample benches pick it up the next time samples load.
 */
export function ensureAppSample(): void {
  prime();
  if ((cache ?? []).some((node) => node.id === MEY_SEED_APP)) return;
  const T = seedTarget;
  const I = seedInput;
  const S = seedStep;
  const O = seedOutcome;
  const C = seedCondition;
  const U = seedUnknown;
  const M = seedManifesting;
  const batch: MeyElementNode[] = [
    T("s-t-app", "the bench is live"),
    I("s-i-notebook", "the notebook", "tool"),
    I("s-i-icons", "icon set", "tool"),
    I("s-i-sample", "sample da data", "tool"),
    I("s-i-server", "dev server", "tool"),
    I("s-i-evening", "one evening", "ingredient"),
    S("s-s-model", "name the twelve kinds", "known"),
    S("s-s-kill", "kill the dark theme", "known"),
    S("s-s-passes", "polish it five times", "uncertain"),
    S("s-s-verify", "check it on my phone", "unknown"),
    O("s-o-shipped", "live bench", "intended", "likely"),
    O("s-o-leftover", "deleted words", "waste", "likely"),
    O("s-o-iconset", "icon suite", "byproduct", "even-odds"),
    O("s-o-wedge", "a frozen dev server", "hazard", "even-odds"),
    O("s-o-shots", "screenshots that show up", "surprise", "even-odds"),
    C("s-c-devonly", "dev-only route"),
    C("s-c-phone", "phone nearby"),
    U("s-u-shots", "will inline shots render on iOS?", []),
    M(MEY_SEED_APP, "ship this bench", "the bench describes itself",
      "s-t-app", ["s-i-notebook", "s-i-icons", "s-i-sample", "s-i-server", "s-i-evening"],
      ["s-s-model", "s-s-kill", "s-s-passes", "s-s-verify"],
      ["s-o-shipped", "s-o-leftover", "s-o-iconset", "s-o-wedge", "s-o-shots"],
      ["s-c-devonly", "s-c-phone"], ["s-u-shots"], [], ["s-run-app"]),
    {
      ...seedBase("call"), id: "s-pred-app", kind: "prediction",
      outcomeId: "s-o-shipped", likelihood: "likely", frozenAt: "2026-12-08T09:00:00.000Z",
    },
    {
      ...seedBase("note", "light bench reads clean, dark theme is gone"),
      id: "s-obs-app", kind: "observation", attemptId: "s-run-app", at: "2026-12-08T12:00:00.000Z",
    },
    {
      ...seedBase("run"), id: "s-run-app", kind: "attempt", manifestingId: MEY_SEED_APP,
      predictionIds: ["s-pred-app"], observationIds: ["s-obs-app"],
      outcomeIds: ["s-o-shipped", "s-o-iconset", "s-o-wedge"], conditionIds: ["s-c-devonly", "s-c-phone"],
      deviations: "extra icon pass; server froze twice", affordableLoss: "a few evenings",
      surprise: "", startedAt: "2026-12-08T09:10:00.000Z", finishedAt: "2026-12-08T12:00:00.000Z",
    },
    {
      ...seedBase("hunch", "only inline screenshots reach my phone"),
      id: "s-h-inline", kind: "hypothesis",
      claim: "only inline screenshots reach my phone",
      likelihood: "even-odds", confidence: "medium", rivalIds: [], history: [],
    },
    {
      ...seedBase("loot", "send it inline or it didn't happen"),
      id: "s-les-inline", kind: "lesson",
      scope: "my bench, my phone", evidenceIds: ["s-run-app"],
    },
  ];
  mutate([...(cache ?? []), ...batch]);
}

export function resetBench(): void {
  mutate([]);
}
