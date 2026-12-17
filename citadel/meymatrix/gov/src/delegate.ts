/**
 * @meymatrix/gov delegation resolution (PLAN §5.1, clause 32.3).
 *
 * resolveVotes walks each source voter's delegation chain to the ultimate
 * hero who voted directly, and emits one ResolvedVote per source voter with
 * that voter's own weight, the ultimate's choice, and the full path.
 *
 * Rules:
 * - A direct voter overrides their outgoing delegation edge (they vote self).
 * - A chain that ends at a non-voter (no direct vote, no outgoing edge) is
 *   unused: its weight sums into unusedWeight and the terminal hero is
 *   listed in unusedHeroIds.
 * - Cycles (strongly-connected components of size > 1, or a self-loop in the
 *   raw delegation graph): cycle members without a direct vote are unused —
 *   their weight sums into unusedWeight and the non-direct members are
 *   listed in unusedHeroIds. A direct voter inside a cycle carries only
 *   their own weight: edges inside the cycle are ignored, so no other cycle
 *   member's weight flows to them. (A non-cycle voter outside the cycle who
 *   delegates straight to that direct voter is not inside the cycle — their
 *   edge is not a cycle edge and their weight does flow.)
 * - If a hero has several outgoing edges, the first in input order wins.
 *
 * Delegated weight never multiplies: each source contributes exactly their
 * own computed weight to the ultimate's choice.
 */
import type { Choice, DelegationEdge, ResolvedVote } from "./types.ts";

export interface ResolveVotesInput {
  /** Per-hero computed weight (eligible voters). Missing heroes weigh 0. */
  weights: Record<string, number>;
  /** Direct choices; presence means the hero voted themselves. */
  directVotes: Record<string, Choice>;
  edges: DelegationEdge[];
}

export interface ResolveVotesResult {
  resolved: ResolvedVote[];
  unusedWeight: number;
  unusedHeroIds: string[];
}

/** Tarjan SCC over the raw graph; returns components in deterministic order. */
function stronglyConnectedComponents(nodes: string[], adjacency: Map<string, string[]>): string[][] {
  const indexOf = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const components: string[][] = [];
  let nextIndex = 0;

  function visit(v: string): void {
    indexOf.set(v, nextIndex);
    lowlink.set(v, nextIndex);
    nextIndex += 1;
    stack.push(v);
    onStack.add(v);
    for (const w of adjacency.get(v) ?? []) {
      if (!indexOf.has(w)) {
        visit(w);
        lowlink.set(v, Math.min(lowlink.get(v) ?? 0, lowlink.get(w) ?? 0));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v) ?? 0, indexOf.get(w) ?? 0));
      }
    }
    if (lowlink.get(v) === indexOf.get(v)) {
      const component: string[] = [];
      for (;;) {
        const w = stack.pop() as string;
        onStack.delete(w);
        component.push(w);
        if (w === v) break;
      }
      components.push(component);
    }
  }

  for (const node of nodes) {
    if (!indexOf.has(node)) visit(node);
  }
  return components;
}

export function resolveVotes(input: ResolveVotesInput): ResolveVotesResult {
  const { weights, directVotes, edges } = input;
  const hasDirect = (heroId: string) => Object.hasOwn(directVotes, heroId);
  const weightOf = (heroId: string) => weights[heroId] ?? 0;

  // Node universe: weighted voters, then direct voters, then edge endpoints.
  const nodes: string[] = [];
  const seenNode = new Set<string>();
  const addNode = (heroId: string) => {
    if (!seenNode.has(heroId)) {
      seenNode.add(heroId);
      nodes.push(heroId);
    }
  };
  for (const heroId of Object.keys(weights)) addNode(heroId);
  for (const heroId of Object.keys(directVotes)) addNode(heroId);
  for (const edge of edges) {
    addNode(edge.from);
    addNode(edge.to);
  }

  // Raw adjacency (every edge, for cycle detection) + first-edge-wins map.
  const adjacency = new Map<string, string[]>();
  const firstEdge = new Map<string, string>();
  for (const edge of edges) {
    const list = adjacency.get(edge.from) ?? [];
    list.push(edge.to);
    adjacency.set(edge.from, list);
    if (!firstEdge.has(edge.from)) firstEdge.set(edge.from, edge.to);
  }

  // Cycle members -> sorted member list of their cycle component.
  const cycleOf = new Map<string, string[]>();
  for (const component of stronglyConnectedComponents(nodes, adjacency)) {
    const isCycle =
      component.length > 1 ||
      component.some((heroId) => (adjacency.get(heroId) ?? []).includes(heroId));
    if (!isCycle) continue;
    const members = [...component].sort();
    for (const heroId of component) cycleOf.set(heroId, members);
  }

  const resolved: ResolvedVote[] = [];
  const unusedHeroIds: string[] = [];
  const seenUnused = new Set<string>();
  let unusedWeight = 0;
  const markUnused = (heroId: string) => {
    if (!seenUnused.has(heroId)) {
      seenUnused.add(heroId);
      unusedHeroIds.push(heroId);
    }
  };
  /** Non-direct members of a cycle component are the unused ultimates. */
  const markCycleUnused = (members: string[]) => {
    for (const member of members) {
      if (!hasDirect(member)) markUnused(member);
    }
  };

  // One resolution per source: every weighted hero, plus direct voters who
  // carry no weight entry (weight 0 but a recorded choice).
  const sources = [
    ...Object.keys(weights),
    ...Object.keys(directVotes).filter((heroId) => !Object.hasOwn(weights, heroId)),
  ];

  for (const source of sources) {
    const ownWeight = weightOf(source);

    // Source inside a cycle: direct voter carries only their own weight;
    // a non-direct cycle member's weight is unused.
    const ownCycle = cycleOf.get(source);
    if (ownCycle) {
      if (hasDirect(source)) {
        resolved.push({
          heroId: source,
          choice: directVotes[source],
          effectiveWeight: ownWeight,
          via: "self",
          path: [source],
        });
      } else {
        unusedWeight += ownWeight;
        markCycleUnused(ownCycle);
      }
      continue;
    }

    // Walk the chain: direct vote wins at any hop; otherwise the first
    // outgoing edge (a direct voter never follows one — handled above).
    const path: string[] = [source];
    const visited = new Set<string>([source]);
    let current = source;
    for (;;) {
      if (hasDirect(current)) {
        resolved.push({
          heroId: source,
          choice: directVotes[current],
          effectiveWeight: ownWeight,
          via: current === source ? "self" : "delegate",
          path: [...path],
        });
        break;
      }
      const cycle = cycleOf.get(current);
      if (cycle) {
        unusedWeight += ownWeight;
        markCycleUnused(cycle);
        break;
      }
      const next = firstEdge.get(current);
      if (next === undefined || visited.has(next)) {
        unusedWeight += ownWeight;
        markUnused(current);
        break;
      }
      visited.add(next);
      path.push(next);
      current = next;
    }
  }

  return { resolved, unusedWeight, unusedHeroIds };
}
