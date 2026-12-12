/**
 * Skill graphs — front-end storage for one word page's graph. Local
 * only for now (localStorage per slug, written live on every change);
 * the Supabase sync table comes later without changing the shapes.
 */
import type { MeyGraphEditorEdge, MeyGraphEditorNode } from "@meymatrix/ui";

export interface SkillGraphData {
  nodes: MeyGraphEditorNode[];
  edges: MeyGraphEditorEdge[];
}

const EMPTY: SkillGraphData = { nodes: [], edges: [] };

function storageKey(slug: string): string {
  return `mey-skill-graph:${slug}`;
}

export function loadSkillGraph(slug: string): SkillGraphData {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<SkillGraphData>;
    return {
      nodes: Array.isArray(parsed.nodes) ? (parsed.nodes as MeyGraphEditorNode[]) : [],
      edges: Array.isArray(parsed.edges) ? (parsed.edges as MeyGraphEditorEdge[]) : [],
    };
  } catch {
    return EMPTY;
  }
}

export function saveSkillGraph(slug: string, graph: SkillGraphData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(graph));
  } catch {
    // Storage full/blocked — the graph still lives in page state.
  }
}
