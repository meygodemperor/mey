/**
 * Manifest recipes — parameterized graph templates plus the pure mechanics
 * of instantiating and evolving them. Zero imports: the client manifest
 * lib (`manifest.ts`) and the MCP server (`mcp/data-quests.ts`) share this
 * one module, so a gift conjured by an AI over MCP is byte-identical to one
 * conjured on the phone.
 *
 * Instantiation MATERIALIZES a copy: labels are substituted with params at
 * mint time, and later param edits re-label from the template while node
 * completion states survive.
 */

export interface MeyManifestRecipeNode {
  id: string;
  label: string;
  x: number;
  y: number;
  widthPct: number;
  eye?: string;
}

export interface MeyManifestEdge {
  from: string;
  to: string;
}

export interface MeyManifestRecipe {
  id: string;
  name: string;
  kicker: string;
  eye: string;
  /** Param keys an instance fills, e.g. ["recipient", "gift"]. */
  paramFields: string[];
  rootId: string;
  nodes: MeyManifestRecipeNode[];
  edges: MeyManifestEdge[];
}

export interface MeyManifestNode extends MeyManifestRecipeNode {
  completed: boolean;
  mystery: boolean;
}

/** The stored shape (minus id/user/updated_at, which the sync layer owns). */
export interface MeyManifestationData {
  recipeId: string;
  name: string;
  eye: string;
  params: Record<string, string>;
  nodes: MeyManifestNode[];
  edges: MeyManifestEdge[];
  rootId: string;
  status: "active" | "completed";
}

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

export const MEY_MANIFEST_RECIPES: Record<string, MeyManifestRecipe> = {
  "meyavatar-festival": {
    id: "meyavatar-festival",
    name: "MeyAvatar Festival",
    kicker: "Recipe",
    eye: "sun",
    paramFields: [],
    rootId: "festival",
    nodes: [
      { id: "festival", label: "MeyAvatar Festival", x: 50, y: 22, widthPct: 21.7, eye: "sun" },
      { id: "venue", label: "Venue", x: 14, y: 50, widthPct: 7.7 },
      { id: "activities", label: "Activities", x: 27, y: 50, widthPct: 13 },
      { id: "market", label: "Market", x: 41, y: 50, widthPct: 8.9 },
      { id: "staff", label: "Staff", x: 55, y: 50, widthPct: 7.7 },
      { id: "entertainment", label: "Entertainment", x: 70, y: 50, widthPct: 16.3 },
      { id: "visitors", label: "Visitors", x: 87, y: 50, widthPct: 10.9 },
      { id: "games-competition", label: "Games competition", x: 9, y: 78, widthPct: 14 },
      { id: "cosplay-competition", label: "Cosplay competition", x: 24, y: 78, widthPct: 14 },
      { id: "vendors", label: "Vendors", x: 36.5, y: 78, widthPct: 9.9 },
      { id: "mey-vendors", label: "Meyvendors", x: 49, y: 78, widthPct: 13.1 },
      { id: "cleanup", label: "Cleanup", x: 61, y: 78, widthPct: 9.9 },
      { id: "security", label: "Security", x: 72, y: 78, widthPct: 10.9 },
      { id: "cosplayers", label: "Cosplayers", x: 84, y: 78, widthPct: 13.1 },
      { id: "kids", label: "Kids", x: 95, y: 78, widthPct: 6.9 },
    ],
    edges: [
      { from: "festival", to: "venue" },
      { from: "festival", to: "activities" },
      { from: "festival", to: "market" },
      { from: "festival", to: "staff" },
      { from: "festival", to: "entertainment" },
      { from: "festival", to: "visitors" },
      { from: "activities", to: "games-competition" },
      { from: "activities", to: "cosplay-competition" },
      { from: "market", to: "vendors" },
      { from: "market", to: "mey-vendors" },
      { from: "staff", to: "cleanup" },
      { from: "staff", to: "security" },
      { from: "visitors", to: "cosplayers" },
      { from: "visitors", to: "kids" },
    ],
  },
  "christmas-gift": {
    id: "christmas-gift",
    name: "Christmas Gift",
    kicker: "Recipe",
    eye: "earth",
    paramFields: ["recipient", "gift"],
    rootId: "gift-root",
    nodes: [
      { id: "gift-root", label: "{{gift}} for {{recipient}}", x: 50, y: 13, widthPct: 26, eye: "earth" },
      { id: "wrap", label: "Wrap", x: 50, y: 38, widthPct: 17 },
      { id: "create", label: "Create", x: 50, y: 63, widthPct: 17 },
      { id: "ideate", label: "Idea", x: 50, y: 87, widthPct: 17 },
    ],
    // Sequential craft flowing bottom → top: Idea → Create → Wrap → gift.
    // Edges point from dependent to prerequisite (unlock flows leaf-up), so
    // the chain is root → wrap → create → ideate: Wrap unlocks only after
    // Create, Create only after Idea, and the gift only after Wrap.
    edges: [
      { from: "gift-root", to: "wrap" },
      { from: "wrap", to: "create" },
      { from: "create", to: "ideate" },
    ],
  },
};

export function getMeyManifestRecipe(recipeId: string): MeyManifestRecipe | null {
  return MEY_MANIFEST_RECIPES[recipeId] ?? null;
}

// ---------------------------------------------------------------------------
// Parameter substitution
// ---------------------------------------------------------------------------

function paramDisplay(key: string, params: Record<string, string>): string {
  const value = (params[key] ?? "").trim();
  if (value !== "") return value;
  if (key === "gift") return "Gift";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function substituteManifestLabel(label: string, params: Record<string, string>): string {
  return label.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => paramDisplay(key, params));
}

/** Re-label instantiated nodes from their template; states survive. */
export function relabelManifestNodes(
  recipe: MeyManifestRecipe,
  nodes: MeyManifestNode[],
  params: Record<string, string>,
): MeyManifestNode[] {
  const template = new Map(recipe.nodes.map((node) => [node.id, node] as const));
  return nodes.map((node) => {
    const source = template.get(node.id);
    return source ? { ...node, label: substituteManifestLabel(source.label, params) } : node;
  });
}

export function manifestationName(
  recipe: MeyManifestRecipe,
  params: Record<string, string>,
): string {
  const root = recipe.nodes.find((node) => node.id === recipe.rootId);
  return root ? substituteManifestLabel(root.label, params) : recipe.name;
}

// ---------------------------------------------------------------------------
// Instantiation + node mechanics (pure)
// ---------------------------------------------------------------------------

export function instantiateManifestationData(
  recipeId: string,
  params: Record<string, string>,
): MeyManifestationData | null {
  const recipe = getMeyManifestRecipe(recipeId);
  if (!recipe) return null;
  return {
    recipeId: recipe.id,
    name: manifestationName(recipe, params),
    eye: recipe.eye,
    params: { ...params },
    nodes: recipe.nodes.map((node) => ({
      ...node,
      label: substituteManifestLabel(node.label, params),
      completed: false,
      mystery: false,
    })),
    edges: recipe.edges.map((edge) => ({ ...edge })),
    rootId: recipe.rootId,
    status: "active",
  };
}

export function nodeSatisfied(node: MeyManifestNode | undefined): boolean {
  return !!node && (node.completed || node.mystery);
}

export function childrenOf(edges: MeyManifestEdge[], nodeId: string): string[] {
  return edges.filter((edge) => edge.from === nodeId).map((edge) => edge.to);
}

export type MeyManifestNodeState = "completed" | "mystery" | "available" | "locked";

/** completed/mystery win; available when every child is satisfied; else locked. */
export function manifestNodeState(
  nodes: MeyManifestNode[],
  edges: MeyManifestEdge[],
  nodeId: string,
): MeyManifestNodeState {
  const node = nodes.find((n) => n.id === nodeId);
  if (!node) return "locked";
  if (node.mystery) return "mystery";
  if (node.completed) return "completed";
  const byId = new Map(nodes.map((n) => [n.id, n] as const));
  return childrenOf(edges, nodeId).every((kid) => nodeSatisfied(byId.get(kid)))
    ? "available"
    : "locked";
}

export type MeyManifestNodeMode = "completed" | "mystery" | "clear";

/** Apply a node-state change; returns fresh nodes + derived status. */
export function applyManifestNodeState(
  nodes: MeyManifestNode[],
  rootId: string,
  nodeId: string,
  mode: MeyManifestNodeMode,
): { nodes: MeyManifestNode[]; status: "active" | "completed" } {
  const next = nodes.map((node) => {
    if (node.id !== nodeId) return node;
    if (mode === "completed") return { ...node, completed: true, mystery: false };
    if (mode === "mystery") return node.completed ? node : { ...node, mystery: true, completed: false };
    return { ...node, completed: false, mystery: false };
  });
  const root = next.find((n) => n.id === rootId);
  return { nodes: next, status: root?.completed ? "completed" : "active" };
}

export function isRootCompleted(data: Pick<MeyManifestationData, "nodes" | "rootId">): boolean {
  return !!data.nodes.find((n) => n.id === data.rootId)?.completed;
}
