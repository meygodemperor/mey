/**
 * MeyPrompt's client for the existing OpenCode server (no new backend).
 *
 * The server is a V2 OpenCode service (`/api/*`). Reads work with the
 * browser's cached tunnel credentials (`credentials: 'include'`); a
 * server password can also be stored in settings and sent as Basic auth.
 * When nothing answers, callers show connection errors — there is no
 * demo mode; MeyPrompt only ever shows real server data.
 */

/** Default transport: the same-origin proxy route (/api/oc) which holds
 * the MeyAI server credentials server-side. Settings can override with a
 * direct endpoint (tunnel/localhost) + password. */
export const DEFAULT_ENDPOINT = "/api/oc";
/** The original development tunnel for the local citadel server. */
export const TUNNEL_ENDPOINT = "https://94ef75741b38c214.opdej5eh6cvi.opentunnel.xyz";
const SETTINGS_KEY = "meymatrix.opencode.v1";
const LEGACY_SETTINGS_KEY = "meyprompt.server.v1";
const LIVE_KEY = "meymatrix.opencode.live.v1";

export interface ServerSettings {
  endpoint: string;
  username: string;
  password: string;
}

export function loadServerSettings(): ServerSettings {
  if (typeof window === "undefined") return { endpoint: DEFAULT_ENDPOINT, username: "opencode", password: "" };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ServerSettings>;
      return {
        endpoint: parsed.endpoint || DEFAULT_ENDPOINT,
        username: parsed.username || "opencode",
        password: parsed.password || "",
      };
    }
  } catch { /* private mode — defaults */ }
  return { endpoint: DEFAULT_ENDPOINT, username: "opencode", password: "" };
}

export function saveServerSettings(s: ServerSettings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* private mode */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event("meymatrix-opencode:settings"));
}

export function isLiveMode(): boolean {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem(LIVE_KEY) === "1"; } catch { return false; }
}

function markLive(live: boolean) {
  try { localStorage.setItem(LIVE_KEY, live ? "1" : "0"); } catch { /* ignore */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event("meymatrix-opencode:live"));
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function authHeader(): string | null {
  const s = loadServerSettings();
  if (!s.password) return null;
  return `Basic ${btoa(`${s.username || "opencode"}:${s.password}`)}`;
}

export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const settings = loadServerSettings();
  const base = settings.endpoint.replace(/\/+$/, "");
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  const auth = authHeader();
  if (auth) headers.set("authorization", auth);
  if (init.body && typeof init.body === "string") headers.set("content-type", "application/json");
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...init, headers, credentials: "include" });
  } catch (e) {
    markLive(false);
    throw new ApiError(0, `Network error reaching ${base} (${e instanceof Error ? e.message : String(e)})`);
  }
  markLive(res.ok);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(res.status, `${res.status} ${path}: ${text.slice(0, 200)}`);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Unwrap the V2 envelope `{data}` (some endpoints return bare arrays). */
export function unwrap<T>(value: unknown): T {
  if (value && typeof value === "object" && "data" in (value as Record<string, unknown>)) {
    return (value as { data: T }).data;
  }
  return value as T;
}

// ---------------------------------------------------------------- types

export interface SessionTokens {
  input: number;
  output: number;
  reasoning: number;
  cache: { read: number; write: number };
}

export interface SessionInfo {
  id: string;
  title: string;
  parentID?: string | null;
  projectID: string;
  agent?: string;
  model?: { id: string; providerID: string; variant?: string };
  cost?: number;
  tokens?: SessionTokens;
  outcome?: string;
  time: { created: number; updated: number; busy?: number; idle?: number; viewed?: number };
  location?: { directory: string };
}

export interface ToolPartState {
  status: string;
  input?: Record<string, unknown>;
  content?: Array<{ type?: string; text?: string }>;
  metadata?: Record<string, unknown>;
}

export interface MessagePart {
  type: string;
  text?: string;
  name?: string;
  id?: string;
  state?: ToolPartState;
  native?: Record<string, unknown>;
  time?: { created?: number; completed?: number };
}

export interface SessionMessage {
  id: string;
  type: string;
  time: { created: number; completed?: number; firstToken?: number };
  text?: string;
  files?: Array<{ uri?: string; name?: string; mime?: string; source?: string }>;
  agents?: Array<{ id?: string; name?: string }>;
  content?: MessagePart[];
  agent?: string;
  model?: { id: string; providerID: string; variant?: string };
}

export interface ProviderInfo {
  id: string;
  name: string;
  activation?: string;
  settings?: Record<string, unknown>;
}

export interface ModelInfo {
  id: string;
  modelID?: string;
  providerID: string;
  name: string;
  limit?: { context?: number; output?: number };
  capabilities?: { tools?: boolean };
}

export interface AgentInfo {
  id: string;
  name: string;
  description?: string;
  mode: string;
  hidden?: boolean;
}

export interface CommandInfo {
  name: string;
  description?: string;
}

export interface ProjectInfo {
  id: string;
  canonical: string;
  vcs?: string;
  sandboxes?: Array<{ directory?: string }>;
  time?: { updated?: number };
}

export interface DiffFile {
  file: string;
  patch?: string;
  before?: string;
  after?: string;
  additions?: number;
  deletions?: number;
}

export interface UsageInfo {
  estimatedTotal?: number;
  window?: {
    measured?: number;
    limit?: number;
    lastOutput?: number;
    lastReasoning?: number;
  };
  cache?: {
    last?: { input?: number; cacheRead?: number; cacheWrite?: number };
    session?: { input?: number; cacheRead?: number; cacheWrite?: number };
  };
}

export interface FormField {
  key: string;
  type: string;
  title?: string;
  description?: string;
  required?: boolean;
  custom?: boolean;
  options?: Array<{ value: string; label: string; description?: string }>;
  default?: unknown;
}

export interface FormInfo {
  id: string;
  title: string;
  fields: FormField[];
  state?: { status: string; answer?: Record<string, unknown>; message?: string };
}

export interface PermissionRequest {
  id: string;
  sessionID: string;
  action: string;
  resources: string[];
  message?: string;
}

export interface ServerInfo {
  version: string;
  pid: number;
  hostname: string;
  urls: string[];
}

// ---------------------------------------------------------------- calls

export async function getServerInfo(): Promise<ServerInfo> {
  return apiFetch<ServerInfo>("/api/info");
}

export async function listSessions(opts: { parentID?: string | null; limit?: number } = {}): Promise<SessionInfo[]> {
  const params = new URLSearchParams({
    limit: String(Math.min(opts.limit ?? 200, 200)),
    order: "desc",
    parentID: String(opts.parentID ?? "null"),
  });
  return unwrap<SessionInfo[]>(await apiFetch(`/api/session?${params}`));
}

export async function getSession(id: string): Promise<SessionInfo> {
  return unwrap<SessionInfo>(await apiFetch(`/api/session/${id}`));
}

export async function listMessages(id: string, opts: { limit?: number; order?: "asc" | "desc" } = {}): Promise<SessionMessage[]> {
  const params = new URLSearchParams({ limit: String(Math.min(opts.limit ?? 200, 200)), order: opts.order ?? "asc" });
  return unwrap<SessionMessage[]>(await apiFetch(`/api/session/${id}/message?${params}`));
}

export async function createSession(body: {
  parentID?: string;
  title?: string;
  agent?: string;
  model?: { id: string; providerID: string; variant?: string };
  location?: { directory: string };
}): Promise<SessionInfo> {
  return unwrap<SessionInfo>(await apiFetch("/api/session", { method: "POST", body: JSON.stringify(body) }));
}

export async function renameSession(id: string, title: string): Promise<void> {
  await apiFetch(`/api/session/${id}`, { method: "PATCH", body: JSON.stringify({ title }) });
}

export async function deleteSession(id: string): Promise<void> {
  await apiFetch(`/api/session/${id}`, { method: "DELETE" });
}

export interface PromptFile {
  uri: string;
  name?: string;
}

export async function promptSession(
  id: string,
  body: { text: string; files?: PromptFile[]; delivery?: "steer" | "queue"; resume?: boolean },
): Promise<unknown> {
  return apiFetch(`/api/session/${id}/prompt`, { method: "POST", body: JSON.stringify(body) });
}

export async function interruptSession(id: string): Promise<void> {
  await apiFetch(`/api/session/${id}/interrupt`, { method: "POST" });
}

export async function setSessionAgent(id: string, agent: string): Promise<void> {
  await apiFetch(`/api/session/${id}/agent`, { method: "POST", body: JSON.stringify({ agent }) });
}

export async function setSessionModel(id: string, model: { id: string; providerID: string }): Promise<void> {
  await apiFetch(`/api/session/${id}/model`, { method: "POST", body: JSON.stringify({ model }) });
}

export async function runSessionCommand(id: string, name: string, text: string): Promise<void> {
  await apiFetch(`/api/session/${id}/command`, { method: "POST", body: JSON.stringify({ name, text }) });
}

export async function listActiveSessions(): Promise<Record<string, { type: string }>> {
  return unwrap<Record<string, { type: string }>>(await apiFetch("/api/session/active"));
}

export async function listSessionDiff(id: string): Promise<DiffFile[]> {
  return unwrap<DiffFile[]>(await apiFetch(`/api/session/${id}/diff`));
}

export async function getSessionUsage(id: string): Promise<UsageInfo> {
  return unwrap<UsageInfo>(await apiFetch(`/api/experimental/session/${id}/context/usage`));
}

export async function listForms(id: string): Promise<FormInfo[]> {
  return unwrap<FormInfo[]>(await apiFetch(`/api/session/${id}/form`));
}

export async function replyForm(id: string, formID: string, answer: Record<string, unknown>): Promise<void> {
  await apiFetch(`/api/session/${id}/form/${formID}/reply`, { method: "POST", body: JSON.stringify({ answer }) });
}

export async function listPermissions(id: string): Promise<PermissionRequest[]> {
  return unwrap<PermissionRequest[]>(await apiFetch(`/api/session/${id}/permission`));
}

export async function replyPermission(id: string, requestID: string, decision: "once" | "always" | "reject"): Promise<void> {
  await apiFetch(`/api/session/${id}/permission/${requestID}/reply`, {
    method: "POST",
    body: JSON.stringify({ decision }),
  });
}

export async function listInbox(id: string): Promise<Array<{ id: string; type?: string; payload?: { text?: string } }>> {
  return unwrap<Array<{ id: string; type?: string; payload?: { text?: string } }>>(await apiFetch(`/api/session/${id}/inbox`));
}

export async function removeInboxItem(id: string, inboxID: string): Promise<void> {
  await apiFetch(`/api/session/${id}/inbox/${inboxID}`, { method: "DELETE" });
}

export async function listProviders(directory?: string): Promise<ProviderInfo[]> {
  const q = directory ? `?location%5Bdirectory%5D=${encodeURIComponent(directory)}` : "";
  return unwrap<ProviderInfo[]>(await apiFetch(`/api/provider${q}`));
}

export async function listModels(directory?: string): Promise<ModelInfo[]> {
  const q = directory ? `?location%5Bdirectory%5D=${encodeURIComponent(directory)}` : "";
  return unwrap<ModelInfo[]>(await apiFetch(`/api/model${q}`));
}

export async function listAgents(): Promise<AgentInfo[]> {
  return unwrap<AgentInfo[]>(await apiFetch("/api/agent"));
}

export async function listCommands(): Promise<CommandInfo[]> {
  return unwrap<CommandInfo[]>(await apiFetch("/api/command"));
}

export async function listProjects(): Promise<ProjectInfo[]> {
  return unwrap<ProjectInfo[]>(await apiFetch("/api/project"));
}

export async function getVcs(directory: string): Promise<{ branch?: { current?: string; default?: string } }> {
  return unwrap<{ branch?: { current?: string; default?: string } }>(
    await apiFetch(`/api/vcs?location%5Bdirectory%5D=${encodeURIComponent(directory)}`),
  );
}

export async function getConfigDocuments(): Promise<Array<{ path?: string; info?: Record<string, unknown> }>> {
  const data = await apiFetch<unknown>("/api/config");
  return Array.isArray(data) ? (data as Array<{ path?: string; info?: Record<string, unknown> }>) : unwrap(data) as Array<{ path?: string; info?: Record<string, unknown> }>;
}

export async function listAutomations(): Promise<unknown[]> {
  return unwrap<unknown[]>(await apiFetch("/api/experimental/automation"));
}

export async function exportSession(id: string): Promise<unknown> {
  return apiFetch(`/api/experimental/session/${id}/export`);
}

/**
 * Subscribe to the SSE event stream; returns an unsubscribe function.
 * Note: through serverless proxies (e.g. the /api/oc route on Vercel)
 * SSE may buffer — callers should also poll on an interval (MeyPrompt
 * polls every 4s and treats SSE as a latency optimization only).
 */
export function subscribeEvents(onEvent: (event: { type?: string }) => void): () => void {
  const settings = loadServerSettings();
  const base = settings.endpoint.replace(/\/+$/, "");
  const controller = new AbortController();
  const auth = authHeader();
  (async () => {
    try {
      const res = await fetch(`${base}/api/event`, {
        headers: { accept: "text/event-stream", ...(auth ? { authorization: auth } : {}) },
        credentials: "include",
        signal: controller.signal,
      });
      if (!res.ok || !res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          try { onEvent(JSON.parse(line.slice(5).trim())); } catch { /* keep-alive frames */ }
        }
      }
    } catch { /* aborted or unreachable — polling fallback covers it */ }
  })();
  return () => controller.abort();
}

/** Run a live loader; on failure return the empty fallback and live:false so callers show a connection error. */
export async function loadOr<T>(loader: () => Promise<T>, fallback: T): Promise<{ data: T; live: boolean }> {
  try {
    return { data: await loader(), live: true };
  } catch {
    return { data: fallback, live: false };
  }
}

// ---------------------------------------------------------------- prefs

const PREFS_KEY = "meymatrix.opencode.prefs.v1";
const LEGACY_PREFS_KEY = "meyprompt.prefs.v1";

export interface OpenCodePrefs {
  followUpBehavior: "steer" | "queue";
  showAgent: boolean;
  autoAcceptPermissions: boolean;
  wrapLines: boolean;
  keepSidePanel: boolean;
}

/** Back-compat alias (MeyPrompt era name). */
export type MeyPromptPrefs = OpenCodePrefs;

export const DEFAULT_PREFS: OpenCodePrefs = {
  followUpBehavior: "steer",
  showAgent: true,
  autoAcceptPermissions: false,
  wrapLines: true,
  keepSidePanel: false,
};

export function loadPrefs(): OpenCodePrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_KEY) ?? localStorage.getItem(LEGACY_PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<OpenCodePrefs>) };
  } catch { /* ignore */ }
  return DEFAULT_PREFS;
}

export function savePrefs(prefs: OpenCodePrefs) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
}
