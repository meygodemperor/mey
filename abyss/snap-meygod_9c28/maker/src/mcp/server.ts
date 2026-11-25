/** Maker MCP bridge — JSON-RPC 2.0 over stdio (localhost, no TCP).
 * File-driven: layers mutate via `projects/*.json` (atomic tmp+rename),
 * which the editor hot-reloads. Renders resolve to PNG + sidecar JSON for
 * the GIMP handoff. Security: stdio inherits the caller's user — no network
 * surface; file writes are jailed to PROJECTS_DIR / EXPORTS_DIR.
 *
 * Wire: { jsonrpc:"2.0", id, method, params } per line →
 *       { jsonrpc:"2.0", id, result } | { jsonrpc:"2.0", id, error:{code,message} }
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";

export const MAKER_MCP_TOOLS = [
  "list_templates",
  "get_template",
  "update_layer",
  "create_render",
  "get_render_status",
  "get_preview",
] as const;

const PROJECTS_DIR = resolve(process.cwd(), "projects");
const EXPORTS_DIR = resolve(process.cwd(), "exports");

function jail(dir: string, name: string): string {
  const p = resolve(dir, name);
  if (!p.startsWith(dir + "/") && p !== dir) throw new Error("path escapes jail");
  return p;
}

// --- schemas (frozen contract; the editor validates the same way) ---

export const ListTemplatesInput = z.object({
  query: z.string().optional(),
  limit: z.number().int().max(50).default(10),
});

export const GetTemplateInput = z.object({
  templateId: z.string().min(1),
  includeLayers: z.boolean().default(true),
});

export const UpdateLayerInput = z.object({
  templateId: z.string().min(1),
  layerId: z.string().min(1),
  patch: z.record(z.unknown()),
  validateOnly: z.boolean().default(false),
});

export const CreateRenderInput = z.object({
  templateId: z.string().min(1),
  format: z.enum(["png"]).default("png"),
  scale: z.number().min(0.25).max(4).default(1),
});

export const RenderIdInput = z.object({ renderId: z.string().min(1) });

// --- handlers ---

export function listTemplates(params: unknown) {
  const { query, limit } = ListTemplatesInput.parse(params ?? {});
  mkdirSync(PROJECTS_DIR, { recursive: true });
  const out = readdirSync(PROJECTS_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const raw = JSON.parse(readFileSync(join(PROJECTS_DIR, f), "utf8"));
      return {
        id: f.replace(/\.json$/, ""),
        name: raw.title ?? f,
        preset: raw.preset ?? "unknown",
      };
    })
    .filter((t) => !query || t.name.includes(query) || t.id.includes(query))
    .slice(0, limit);
  return { templates: out };
}

export function getTemplate(params: unknown) {
  const { templateId, includeLayers } = GetTemplateInput.parse(params);
  const raw = JSON.parse(readFileSync(jail(PROJECTS_DIR, `${templateId}.json`), "utf8"));
  if (raw.version !== 1) throw new Error(`unsupported project version ${raw.version}`);
  return includeLayers ? raw : { ...raw, layers: undefined };
}

export function updateLayer(params: unknown) {
  const { templateId, layerId, patch, validateOnly } = UpdateLayerInput.parse(params);
  const file = jail(PROJECTS_DIR, `${templateId}.json`);
  const raw = JSON.parse(readFileSync(file, "utf8"));
  if (raw.version !== 1) throw new Error(`unsupported project version ${raw.version}`);
  const layer = (raw.layers as unknown[]).find(
    (l) => (l as { id: string }).id === layerId
  ) as { locked?: boolean } | undefined;
  if (!layer) throw new Error(`layer ${layerId} not found`);
  if (layer.locked) throw new Error(`layer ${layerId} is locked`);
  if (Object.keys(patch).includes("id") || Object.keys(patch).includes("kind")) {
    throw new Error("patch may not change id/kind");
  }
  const next = {
    ...raw,
    layers: (raw.layers as unknown[]).map((l) =>
      (l as { id: string }).id === layerId ? { ...(l as object), ...patch } : l
    ),
    updatedAt: new Date().toISOString(),
  };
  if (validateOnly) return { ok: true, validated: true };
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(next, null, 2));
  renameSync(tmp, file);
  return { ok: true, templateId, layerId };
}

type RenderJob = { status: string; templateId: string; scale: number; createdAt: string };
const jobs = new Map<string, RenderJob>();

export function createRender(params: unknown) {
  const { templateId, scale } = CreateRenderInput.parse(params);
  // Render executes in the editor (stage snapshot); the bridge queues + tracks.
  const renderId = `r-${Date.now().toString(36)}`;
  jobs.set(renderId, {
    status: "queued",
    templateId,
    scale,
    createdAt: new Date().toISOString(),
  });
  mkdirSync(EXPORTS_DIR, { recursive: true });
  return { renderId, status: "queued" };
}

export function getRenderStatus(params: unknown) {
  const { renderId } = RenderIdInput.parse(params);
  const job = jobs.get(renderId);
  if (!job) {
    return existsSync(jail(EXPORTS_DIR, `${renderId}.png`))
      ? { renderId, status: "done" }
      : { renderId, status: "unknown" };
  }
  return { renderId, ...job };
}

export function getPreview(params: unknown) {
  const { renderId } = RenderIdInput.parse(params);
  const file = jail(EXPORTS_DIR, `${renderId}.png`);
  if (!existsSync(file)) throw new Error(`no preview for ${renderId} yet`);
  return { renderId, path: file };
}

const METHODS: Record<string, (p: unknown) => unknown> = {
  list_templates: listTemplates,
  get_template: getTemplate,
  update_layer: updateLayer,
  create_render: createRender,
  get_render_status: getRenderStatus,
  get_preview: getPreview,
};

// --- stdio loop ---

if (process.argv[1]?.endsWith("server.ts")) {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk: string) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      let msg: { id?: unknown; method?: string; params?: unknown };
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      const id = msg.id ?? null;
      try {
        const fn = msg.method ? METHODS[msg.method] : undefined;
        if (!fn) throw new Error(`unknown method ${msg.method}`);
        const result = fn(msg.params);
        process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
      } catch (err) {
        process.stdout.write(
          `${JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32000, message: (err as Error).message } })}\n`
        );
      }
    }
  });
}
