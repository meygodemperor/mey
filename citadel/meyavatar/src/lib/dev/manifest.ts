/**
 * MeyAvatar dev manifest bench — isolated, localStorage-only, no PWA sync.
 * Purely additive experiment under src/lib/dev: deleting src/app/dev,
 * src/lib/dev and src/components/dev removes it entirely.
 * Reuses the project's day helper (meyToday) and eye tags; the store itself
 * is plain localStorage.
 */
"use client";

import { useSyncExternalStore } from "react";
import type { MeyGatewayElement } from "@meymatrix/ui";
import { meyToday } from "@/lib/transcend";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";

export type { MeyGatewayElement };

export type MeyManifestStatus = "active" | "complete";

export interface MeyManifestStep {
  id: string;
  text: string;
  done: boolean;
}

export interface MeyManifestMilestone {
  id: string;
  name: string;
  mystery: boolean;
  declared: boolean;
  steps: MeyManifestStep[];
}

export type MeyManifestPivotKind = "add" | "remove" | "reorder" | "reveal" | "declare" | "reopen";

export interface MeyManifestPivot {
  kind: MeyManifestPivotKind;
  detail: string;
  day: string;
}

export interface MeyManifestRow {
  id: string;
  updated_at: string;
  name: string;
  eye: MeyGatewayElement;
  why: string;
  status: MeyManifestStatus;
  milestones: MeyManifestMilestone[];
  pivots: MeyManifestPivot[];
  createdDay: string;
  lastWorkedDay: string | null;
  declaredDay: string | null;
}

export interface MeyDevManifestMilestoneInput {
  name?: string;
  mystery?: boolean;
  steps?: string[];
}

/** Eye options — the same 12 eyes quests use. */
export const MEY_DEV_MANIFEST_EYES = Object.keys(GATEWAY_TAGS) as MeyGatewayElement[];

/** Backlog boundary in days — user-defined, load-bearing. Keep 7. */
export const MEY_DEV_MANIFEST_BACKLOG_DAYS = 7;

const STORAGE_KEY = "mey-dev-manifest-v1";
const SAMPLE_ID = "sample-meyavatar-manifest";

let cache: MeyManifestRow[] | null = null;
let primed = false;
const listeners = new Set<() => void>();

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function readStorage(): MeyManifestRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MeyManifestRow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist(rows: MeyManifestRow[]): void {
  cache = rows;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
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

function getSnapshot(): MeyManifestRow[] | null {
  if (typeof window === "undefined") return null;
  prime();
  return cache ?? [];
}

function getServerSnapshot(): MeyManifestRow[] | null {
  return null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function mutate(next: MeyManifestRow[]): MeyManifestRow[] {
  persist(next);
  notify();
  return cache ?? [];
}

function withRow(id: string, fn: (row: MeyManifestRow) => MeyManifestRow): MeyManifestRow | null {
  prime();
  const rows = cache ?? [];
  const index = rows.findIndex((row) => row.id === id);
  if (index === -1) return null;
  const next = fn({ ...rows[index], milestones: rows[index].milestones.map((m) => ({ ...m, steps: [...m.steps] })) });
  next.updated_at = nowIso();
  const updated = [...rows];
  updated[index] = next;
  mutate(updated);
  return next;
}

function pushPivot(row: MeyManifestRow, kind: MeyManifestPivotKind, detail: string): void {
  row.pivots = [...row.pivots, { kind, detail, day: meyToday() }];
}

function hasAdjacentMystery(milestones: MeyManifestMilestone[], index: number): boolean {
  return milestones[index - 1]?.mystery === true || milestones[index + 1]?.mystery === true;
}

/** Any insertion or reorder that would seat two mysteries together is rejected. */
function assertNoAdjacentMystery(milestones: MeyManifestMilestone[]): void {
  for (let i = 0; i < milestones.length; i++) {
    if (milestones[i].mystery && milestones[i + 1]?.mystery) {
      throw new Error("Two mysteries can't sit together — name one first.");
    }
  }
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

export function useMeyDevManifests(): MeyManifestRow[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useMeyDevManifest(id: string): MeyManifestRow | null | undefined {
  const rows = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (rows === null) return undefined;
  return rows.find((row) => row.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export function readDevManifests(): MeyManifestRow[] {
  prime();
  return [...(cache ?? [])];
}

export function readDevManifest(id: string): MeyManifestRow | null {
  prime();
  return (cache ?? []).find((row) => row.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export function createDevManifest(input: {
  name: string;
  eye: MeyGatewayElement;
  why?: string;
  milestones: MeyDevManifestMilestoneInput[];
}): MeyManifestRow {
  prime();
  const day = meyToday();
  const milestones: MeyManifestMilestone[] = input.milestones.map((m) => ({
    id: newId("m"),
    name: m.mystery ? "" : (m.name ?? "").trim(),
    mystery: m.mystery ?? false,
    declared: false,
    steps: (m.steps ?? [])
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => ({ id: newId("s"), text, done: false })),
  }));
  if (milestones.length === 0) throw new Error("Give it at least one milestone — even a mystery counts.");
  assertNoAdjacentMystery(milestones);
  const row: MeyManifestRow = {
    id: `dev-${crypto.randomUUID()}`,
    updated_at: nowIso(),
    name: input.name.trim(),
    eye: input.eye,
    why: (input.why ?? "").trim(),
    status: "active",
    milestones,
    pivots: [],
    createdDay: day,
    lastWorkedDay: null,
    declaredDay: null,
  };
  mutate([...(cache ?? []), row]);
  return row;
}

export function updateDevManifestBasics(id: string, patch: { name?: string; eye?: MeyGatewayElement; why?: string }): void {
  withRow(id, (row) => {
    if (patch.name !== undefined) row.name = patch.name.trim();
    if (patch.eye !== undefined) row.eye = patch.eye;
    if (patch.why !== undefined) row.why = patch.why.trim();
    return row;
  });
}

export function addDevMilestone(id: string, input: { name?: string; mystery?: boolean }): void {
  withRow(id, (row) => {
    const mystery = input.mystery ?? false;
    if (mystery && row.milestones[row.milestones.length - 1]?.mystery) {
      throw new Error("Two mysteries can't sit together — name one first.");
    }
    const milestone: MeyManifestMilestone = {
      id: newId("m"),
      name: mystery ? "" : (input.name ?? "").trim(),
      mystery,
      declared: false,
      steps: [],
    };
    row.milestones = [...row.milestones, milestone];
    assertNoAdjacentMystery(row.milestones);
    pushPivot(row, "add", mystery ? "Added a mystery placeholder" : `Added '${milestone.name || "Untitled"}'`);
    return row;
  });
}

export function removeDevMilestone(id: string, milestoneId: string): void {
  withRow(id, (row) => {
    const target = row.milestones.find((m) => m.id === milestoneId);
    if (!target || target.declared) return row;
    row.milestones = row.milestones.filter((m) => m.id !== milestoneId);
    pushPivot(row, "remove", target.mystery ? "Removed a mystery placeholder" : `Removed '${target.name || "Untitled"}'`);
    return row;
  });
}

export function renameDevMilestone(id: string, milestoneId: string, name: string): void {
  withRow(id, (row) => {
    row.milestones = row.milestones.map((m) => (m.id === milestoneId ? { ...m, name: name.trim() } : m));
    return row;
  });
}

export function reorderDevMilestones(id: string, orderedIds: string[]): void {
  withRow(id, (row) => {
    const byId = new Map(row.milestones.map((m) => [m.id, m]));
    const next = orderedIds.map((mid) => byId.get(mid)).filter((m): m is MeyManifestMilestone => Boolean(m));
    if (next.length !== row.milestones.length) return row;
    assertNoAdjacentMystery(next);
    row.milestones = next;
    pushPivot(row, "reorder", "Reordered the path");
    return row;
  });
}

export function revealDevMystery(id: string, milestoneId: string, name: string): void {
  withRow(id, (row) => {
    row.milestones = row.milestones.map((m) =>
      m.id === milestoneId ? { ...m, mystery: false, name: name.trim() } : m,
    );
    assertNoAdjacentMystery(row.milestones);
    pushPivot(row, "reveal", `Revealed '${name.trim() || "Untitled"}'`);
    return row;
  });
}

export function declareDevMilestone(id: string, milestoneId: string): void {
  withRow(id, (row) => {
    const index = row.milestones.findIndex((m) => m.id === milestoneId);
    if (index === -1) return row;
    const target = row.milestones[index];
    if (target.declared || target.mystery) return row;
    const rest = row.milestones.filter((m) => m.id !== milestoneId);
    const declaredCount = rest.filter((m) => m.declared).length;
    const declared = { ...target, declared: true };
    rest.splice(declaredCount, 0, declared);
    row.milestones = rest;
    row.lastWorkedDay = meyToday();
    pushPivot(row, "declare", `Manifested '${target.name || "Untitled"}'`);
    return row;
  });
}

export function undeclareDevMilestone(id: string, milestoneId: string): void {
  withRow(id, (row) => {
    row.milestones = row.milestones.map((m) => (m.id === milestoneId ? { ...m, declared: false } : m));
    if (row.status === "complete") {
      row.status = "active";
      row.declaredDay = null;
    }
    pushPivot(row, "reopen", "Reopened a milestone");
    return row;
  });
}

export function addDevStep(id: string, milestoneId: string, text: string): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  withRow(id, (row) => {
    row.milestones = row.milestones.map((m) =>
      m.id === milestoneId && !m.mystery && !m.declared
        ? { ...m, steps: [...m.steps, { id: newId("s"), text: trimmed, done: false }] }
        : m,
    );
    return row;
  });
}

export function removeDevStep(id: string, milestoneId: string, stepId: string): void {
  withRow(id, (row) => {
    row.milestones = row.milestones.map((m) =>
      m.id === milestoneId ? { ...m, steps: m.steps.filter((s) => s.id !== stepId) } : m,
    );
    return row;
  });
}

export function toggleDevStep(id: string, milestoneId: string, stepId: string, done: boolean): void {
  withRow(id, (row) => {
    row.milestones = row.milestones.map((m) =>
      m.id === milestoneId
        ? { ...m, steps: m.steps.map((s) => (s.id === stepId ? { ...s, done } : s)) }
        : m,
    );
    if (done) row.lastWorkedDay = meyToday();
    return row;
  });
}

export function declareDevManifest(id: string): void {
  withRow(id, (row) => {
    if (row.status === "complete") return row;
    row.status = "complete";
    row.declaredDay = meyToday();
    row.lastWorkedDay = meyToday();
    pushPivot(row, "declare", "Manifested the whole");
    return row;
  });
}

export function undeclareDevManifest(id: string): void {
  withRow(id, (row) => {
    if (row.status !== "complete") return row;
    row.status = "active";
    row.declaredDay = null;
    return row;
  });
}

export function deleteDevManifest(id: string): void {
  prime();
  mutate((cache ?? []).filter((row) => row.id !== id));
}

// ---------------------------------------------------------------------------
// Selectors (pure — the UI's only "scoring")
// ---------------------------------------------------------------------------

export function manifestProgress(row: MeyManifestRow): { declared: number; total: number } {
  return { declared: row.milestones.filter((m) => m.declared).length, total: row.milestones.length };
}

export function manifestStepsLeft(row: MeyManifestRow): number {
  return row.milestones.reduce((sum, m) => sum + m.steps.filter((s) => !s.done).length, 0);
}

export function manifestNextStep(row: MeyManifestRow): string | null {
  const first = row.milestones.find((m) => !m.declared && !m.mystery);
  const step = first?.steps.find((s) => !s.done);
  return step?.text ?? null;
}

export function manifestWorkedToday(row: MeyManifestRow): boolean {
  return row.lastWorkedDay === meyToday();
}

function dayDiff(a: string, b: string): number {
  const ms = Date.parse(`${a}T00:00:00`) - Date.parse(`${b}T00:00:00`);
  return Number.isFinite(ms) ? Math.round(ms / 86_400_000) : 99;
}

export function daysSinceWork(row: MeyManifestRow): number {
  return dayDiff(meyToday(), row.lastWorkedDay ?? row.createdDay);
}

export function manifestIsActive(row: MeyManifestRow): boolean {
  return row.status === "active" && daysSinceWork(row) <= MEY_DEV_MANIFEST_BACKLOG_DAYS;
}

export function byRecentlyWorked(a: MeyManifestRow, b: MeyManifestRow): number {
  return (b.lastWorkedDay ?? b.createdDay).localeCompare(a.lastWorkedDay ?? a.createdDay);
}

export function mysteryAdjacent(milestones: MeyManifestMilestone[], index: number): boolean {
  return hasAdjacentMystery(milestones, index);
}

export function lastWorkedLabel(row: MeyManifestRow): string {
  const days = daysSinceWork(row);
  if (row.lastWorkedDay === null) return "Not worked yet";
  if (days <= 0) return "Last worked today";
  if (days === 1) return "Last worked yesterday";
  return `Last worked ${days} days ago`;
}

// ---------------------------------------------------------------------------
// Sample bench (loaded on demand, never auto-written)
// ---------------------------------------------------------------------------

function sampleMilestone(name: string, steps: string[] = []): MeyManifestMilestone {
  return {
    id: newId("m"),
    name,
    mystery: false,
    declared: false,
    steps: steps.map((text) => ({ id: newId("s"), text, done: false })),
  };
}

export function loadSampleBench(): void {
  prime();
  if ((cache ?? []).some((row) => row.id === SAMPLE_ID)) {
    notify();
    return;
  }
  const day = meyToday();
  const sample: MeyManifestRow = {
    id: SAMPLE_ID,
    updated_at: nowIso(),
    name: "MeyAvatar",
    eye: "sun",
    why: "The interface for real transcendence as a game — this app itself.",
    status: "active",
    milestones: [
      sampleMilestone("Sun seat — the daily transcend board"),
      sampleMilestone("Manifest bench — this page", [
        "Bench list live",
        "Multipart forge",
        "Vertical path detail",
        "Drag pivoting",
      ]),
      { id: newId("m"), name: "", mystery: true, declared: false, steps: [] },
      sampleMilestone("Festival launch — Bellville, Saturday 30 January 2027"),
    ],
    pivots: [],
    createdDay: day,
    lastWorkedDay: null,
    declaredDay: null,
  };
  mutate([...(cache ?? []), sample]);
}

export function resetDevManifests(): void {
  mutate([]);
}
