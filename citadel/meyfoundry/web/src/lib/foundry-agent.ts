import {
  createSession,
  listAgents,
  listCommands,
  listModels,
  listProviders,
  loadOr,
  type AgentInfo,
  type CommandInfo,
  type ModelInfo,
  type ProviderInfo,
  type SessionInfo,
} from "@meymatrix/opencode";

/**
 * The costume-design agent is driven through the kit's typed OpenCode
 * client against a running OpenCode service (via /api/oc). The session
 * is pinned to this app directory; the model is chosen per run.
 *
 * NOTE: the session location is a local absolute path — the design
 * studio is a local-first tool (the OpenCode service must run on this
 * machine, same as MeyPrompt's local server).
 */
export const FOUNDRY_APP_DIR = "/mey/citadel/meyfoundry/web";
export const COSTUMER_AGENT = "foundry-costumer";

export interface ModelOption {
  id: string;
  name: string;
  providerID: string;
  providerName: string;
}

/** Runtime model payloads carry input modalities beyond the kit type. */
export function modelHasImageInput(model: ModelInfo): boolean {
  const caps = model.capabilities as
    | { input?: string[]; tools?: boolean }
    | undefined;
  return Array.isArray(caps?.input) && caps.input.includes("image");
}

export interface AgentBoot {
  providers: ProviderInfo[];
  models: ModelInfo[];
  modelOptions: ModelOption[];
  agents: AgentInfo[];
  commands: CommandInfo[];
  live: boolean;
}

export async function bootAgent(): Promise<AgentBoot> {
  const [prov, mods, ags, cmds] = await Promise.all([
    loadOr(() => listProviders(FOUNDRY_APP_DIR), []),
    loadOr(() => listModels(FOUNDRY_APP_DIR), []),
    loadOr(() => listAgents(), []),
    loadOr(() => listCommands(), []),
  ]);
  const providers = prov.data;
  const models = mods.data;
  const providerName = (pid?: string) =>
    providers.find((p) => p.id === pid)?.name ?? pid ?? "";
  return {
    providers,
    models,
    modelOptions: models.map((m) => ({
      id: m.modelID ?? m.id,
      name: m.name,
      providerID: m.providerID,
      providerName: providerName(m.providerID),
    })),
    agents: ags.data,
    commands: cmds.data,
    live: prov.live || mods.live,
  };
}

/** Prefer a previously chosen model, else a vision-capable default. */
export function pickDefaultModel(boot: AgentBoot): ModelOption | undefined {
  const stored =
    typeof window !== "undefined"
      ? localStorage.getItem("meyfoundry.design.model")
      : null;
  if (stored) {
    const hit = boot.modelOptions.find((o) => o.id === stored);
    if (hit) return hit;
  }
  const vision = boot.models.filter(modelHasImageInput);
  const byId = (id: string) =>
    boot.modelOptions.find((o) => o.id === id && vision.some((m) => (m.modelID ?? m.id) === id));
  return (
    byId("muse-ember-1.1-free") ??
    boot.modelOptions.find(
      (o) =>
        o.id.toLowerCase().includes("glm") &&
        vision.some((m) => (m.modelID ?? m.id) === o.id),
    ) ??
    boot.modelOptions.find((o) =>
      vision.some((m) => (m.modelID ?? m.id) === o.id),
    ) ??
    boot.modelOptions[0]
  );
}

export function rememberModel(id: string) {
  try {
    localStorage.setItem("meyfoundry.design.model", id);
  } catch {
    /* private mode */
  }
}

export async function startDesignSession(args: {
  characterName: string;
  agent: string;
  model: ModelOption;
}): Promise<SessionInfo> {
  return createSession({
    agent: args.agent,
    model: { id: args.model.id, providerID: args.model.providerID },
    location: { directory: FOUNDRY_APP_DIR },
    title: `Forge · ${args.characterName}`,
  });
}

/** Slugify a hero name into a characters/<name> directory-safe id. */
export function slugifyName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "hero";
}
