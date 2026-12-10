/**
 * MeyAvatar AI — the server-side seam to the primary OpenCode instance.
 *
 * Every `/api/ai/*` route funnels through here, so the OpenCode credentials
 * (env only, never the browser) live in exactly one place and the
 * experimental session API has exactly one adapter to fix if it churns.
 * The primary is always-on and hosts every in-app session; the laptop
 * OpenCode is only ever a delegation target (phase 2), configured here for
 * reachability status. Server-only by construction: route handlers import
 * this module, client components never do.
 */
import { NextResponse } from "next/server";

export interface MeyAiBackend {
  url: string;
  /** `opencode serve` password — sent as Basic `opencode:<password>`. */
  password: string;
}

export interface MeyAiSessionSummary {
  id: string;
  title: string;
  updated: number;
  directory: string;
}

export class MeyAiUpstreamError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function meyAiBackend(urlEnv: string, passwordEnv: string): MeyAiBackend | null {
  const url = process.env[urlEnv]?.trim().replace(/\/+$/, "");
  const password = process.env[passwordEnv]?.trim() ?? "";
  if (!url) return null;
  return { url, password };
}

/**
 * The always-on primary instance that hosts every in-app session. V2
 * `opencode serve` always requires a password and answers Basic auth with
 * the fixed username `opencode` — the Go/Console `oc_sk_` key is the
 * primary's own model provider credential, never this header.
 */
export function meyAiPrimary(): MeyAiBackend | null {
  return meyAiBackend("MEY_AI_OPENCODE_URL", "MEY_AI_OPENCODE_PASSWORD");
}

/** The laptop instance — delegation target (phase 2), status-only for now. */
export function meyAiLaptop(): MeyAiBackend | null {
  return meyAiBackend("MEY_AI_LAPTOP_URL", "MEY_AI_LAPTOP_PASSWORD");
}

/** Workspace directory new primary sessions are created in, host-configured. */
export function meyAiPrimaryDirectory(): string {
  return process.env.MEY_AI_OPENCODE_DIRECTORY?.trim() ?? "";
}

/** 503 body for routes when the primary env is not configured yet (phase 0). */
export function meyAiPrimaryMissing(): NextResponse {
  return NextResponse.json(
    { error: "The MeyAvatar AI primary is not configured on the server yet.", code: "primary_unconfigured" },
    { status: 503 },
  );
}

export function meyAiErrorResponse(error: unknown): NextResponse {
  if (error instanceof MeyAiUpstreamError) {
    return NextResponse.json({ error: error.message }, { status: error.status >= 400 && error.status < 600 ? error.status : 502 });
  }
  return NextResponse.json({ error: "The AI primary could not be reached." }, { status: 502 });
}

async function meyAiFetch(
  backend: MeyAiBackend,
  path: string,
  init: RequestInit = {},
  timeoutMs = 15_000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = !init.signal && timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(`${backend.url}${path}`, {
      ...init,
      signal: init.signal ?? controller.signal,
      headers: {
        ...(backend.password
          ? { authorization: `Basic ${Buffer.from(`opencode:${backend.password}`).toString("base64")}` }
          : {}),
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new MeyAiUpstreamError(502, "The AI primary could not be reached.");
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function meyAiJson<T>(backend: MeyAiBackend, path: string, init: RequestInit = {}, timeoutMs?: number): Promise<T> {
  const response = await meyAiFetch(backend, path, init, timeoutMs);
  const text = await response.text();
  if (!response.ok) {
    throw new MeyAiUpstreamError(response.status, `The AI primary answered ${response.status}.`);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new MeyAiUpstreamError(502, "The AI primary answered with non-JSON.");
  }
}

/** Reachability probe for the status route — boolean only, never leaks config. */
export async function meyAiPing(backend: MeyAiBackend | null): Promise<boolean> {
  if (!backend) return false;
  try {
    const response = await meyAiFetch(backend, "/api/info", {}, 3_000);
    return response.ok;
  } catch {
    return false;
  }
}

function meyAiRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function meyAiDataArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const data = meyAiRecord(value).data;
  return Array.isArray(data) ? data : [];
}

/** Session list on the primary, newest first, trimmed to what the page needs. */
export async function meyAiListSessions(backend: MeyAiBackend): Promise<MeyAiSessionSummary[]> {
  const raw = await meyAiJson<unknown>(backend, "/api/session?order=desc&archived=false&limit=50");
  const directory = meyAiPrimaryDirectory();
  return meyAiDataArray(raw).flatMap((item) => {
    const session = meyAiRecord(item);
    const id = typeof session.id === "string" ? session.id : "";
    if (!id) return [];
    const time = meyAiRecord(session.time);
    const location = meyAiRecord(session.location);
    /* App-only list: when the primary shares a host with other OpenCode
       work, only sessions created in the app workspace are shown. */
    if (directory && location.directory !== directory) return [];
    return [{
      id,
      title: typeof session.title === "string" && session.title ? session.title : "Untitled session",
      updated: typeof time.updated === "number" ? time.updated : 0,
      directory: typeof location.directory === "string" ? location.directory : "",
    }];
  });
}

/** Create a session on the primary, in the host-configured workspace. */
export async function meyAiCreateSession(backend: MeyAiBackend): Promise<unknown> {
  const directory = meyAiPrimaryDirectory();
  const body = directory ? { location: { directory } } : {};
  const raw = await meyAiJson<unknown>(backend, "/api/session", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return meyAiRecord(raw).data ?? raw;
}

/** Raw messages for one session — the page shapes them for display. */
export async function meyAiGetMessages(backend: MeyAiBackend, sessionID: string): Promise<unknown> {
  return meyAiJson<unknown>(backend, `/api/session/${encodeURIComponent(sessionID)}/message?order=asc&limit=100`);
}

/** Queue/send one prompt into a primary session. */
export async function meyAiPrompt(backend: MeyAiBackend, sessionID: string, text: string): Promise<unknown> {
  const raw = await meyAiJson<unknown>(backend, `/api/session/${encodeURIComponent(sessionID)}/prompt`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
  return meyAiRecord(raw).data ?? raw;
}

/** Delete a primary session. */
export async function meyAiDeleteSession(backend: MeyAiBackend, sessionID: string): Promise<unknown> {
  return meyAiJson<unknown>(backend, `/api/session/${encodeURIComponent(sessionID)}`, { method: "DELETE" });
}

/** Interrupt the running step of a primary session. */
export async function meyAiInterrupt(backend: MeyAiBackend, sessionID: string): Promise<unknown> {
  return meyAiJson<unknown>(backend, `/api/session/${encodeURIComponent(sessionID)}/interrupt`, { method: "POST" });
}

/**
 * Location query for project-scoped routes (agents, models, permissions):
 * on a dedicated primary these answer per-location, and the location is
 * the host-configured sessions workspace.
 */
function meyAiLocationQuery(): string {
  const directory = meyAiPrimaryDirectory();
  return directory ? `?location[directory]=${encodeURIComponent(directory)}` : "";
}

/** Agent list on the primary (names the page offers on new sessions). */
export async function meyAiListAgents(backend: MeyAiBackend): Promise<unknown[]> {
  return meyAiDataArray(await meyAiJson<unknown>(backend, `/api/agent${meyAiLocationQuery()}`));
}

/** Model list on the primary. */
export async function meyAiListModels(backend: MeyAiBackend): Promise<unknown[]> {
  return meyAiDataArray(await meyAiJson<unknown>(backend, `/api/model${meyAiLocationQuery()}`));
}

/** Pending permission requests across the primary (the page filters by session). */
export async function meyAiListPermissions(backend: MeyAiBackend): Promise<unknown[]> {
  return meyAiDataArray(await meyAiJson<unknown>(backend, `/api/permission/request${meyAiLocationQuery()}`));
}

/** Reply to one pending permission request: once / always / reject. */
export async function meyAiReplyPermission(
  backend: MeyAiBackend,
  sessionID: string,
  requestID: string,
  decision: string,
): Promise<unknown> {
  return meyAiJson<unknown>(
    backend,
    `/api/session/${encodeURIComponent(sessionID)}/permission/${encodeURIComponent(requestID)}/reply`,
    { method: "POST", body: JSON.stringify({ decision }) },
  );
}

function meyAiAssistantText(messagesRaw: unknown): { joined: string; count: number } {
  const texts: string[] = [];
  let count = 0;
  for (const item of meyAiDataArray(messagesRaw)) {
    const message = meyAiRecord(item);
    if (message.type !== "assistant") continue;
    count += 1;
    const content = Array.isArray(message.content) ? message.content : [];
    for (const entry of content) {
      const part = meyAiRecord(entry);
      if (part.type === "text" && typeof part.text === "string" && part.text.trim()) texts.push(part.text.trim());
    }
  }
  return { joined: texts.join("\n\n"), count };
}

/**
 * Delegate one task to the laptop OpenCode as a subagent (phase 2): create a
 * laptop session at `/mey`, prompt it, and poll until the transcript stands
 * still. The primary session stays the one the user sees; this only returns
 * the outcome. Laptop unreachable → error the primary can report and carry
 * on without. Timeout returns whatever partial answer exists plus the
 * laptop session id so the primary can follow up later.
 */
/** Collect images from a laptop session's messages — screenshots the
 *  subagent produced, as blob references or inline data URIs. */
function meyAiCollectImages(messagesRaw: unknown): Array<{ src: string; caption?: string }> {
  const found = new Map<string, string | undefined>();
  const visit = (value: unknown, depth: number): void => {
    if (depth > 12 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    const row = value as Record<string, unknown>;
    const mime =
      typeof row.mimeType === "string"
        ? row.mimeType
        : typeof row.mediaType === "string"
          ? row.mediaType
          : typeof row.mime === "string"
            ? row.mime
            : "";
    const fname = typeof row.filename === "string" ? row.filename : typeof row.name === "string" ? row.name : "";
    const uri = typeof row.uri === "string" ? row.uri : "";
    if (uri.startsWith("data:image/") && !found.has(uri)) {
      found.set(uri, fname || undefined);
      return;
    }
    const rawData = typeof row.data === "string" ? row.data : "";
    if (mime.startsWith("image/") && rawData && !rawData.startsWith("data:") && rawData.length > 100) {
      const src = `data:${mime};base64,${rawData}`;
      if (!found.has(src)) found.set(src, fname || undefined);
      return;
    }
    const isImage = mime.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(fname);
    if (isImage) {
      const id = [row.blobId, row.blobID, row.blob_id, row.hash, row.id].find(
        (candidate): candidate is string => typeof candidate === "string" && /^[A-Za-z0-9_-]{4,}$/.test(candidate),
      );
      if (id) {
        const src = `/api/ai/laptop-blob/${id}`;
        if (!found.has(src)) found.set(src, fname || undefined);
      }
    }
    Object.values(row).forEach((entry) => visit(entry, depth + 1));
  };
  visit(messagesRaw, 0);
  return [...found.entries()].slice(0, 4).map(([src, caption]) => ({ src, caption }));
}

/**
 * Store inline screenshot data URIs into the laptop blob store and return
 * short same-origin references instead — a 150kChar data URI must never
 * travel through the agent's context or the ticket fence.
 */
async function meyAiStoreImagesAsBlobs(
  laptop: MeyAiBackend,
  images: Array<{ src: string; caption?: string }>,
): Promise<Array<{ src: string; caption?: string }>> {
  return Promise.all(
    images.map(async (image) => {
      if (!image.src.startsWith("data:image/")) return image;
      const comma = image.src.indexOf(",");
      if (comma < 0) return image;
      const mime = image.src.slice(5, image.src.indexOf(";"));
      const bytes = Buffer.from(image.src.slice(comma + 1), "base64");
      if (bytes.length === 0 || bytes.length > 10_000_000) return image;
      try {
        const response = await fetch(`${laptop.url}/api/experimental/blob`, {
          method: "POST",
          headers: {
            ...(laptop.password
              ? { authorization: `Basic ${Buffer.from(`opencode:${laptop.password}`).toString("base64")}` }
              : {}),
            "content-type": mime || "image/png",
          },
          body: bytes,
          cache: "no-store",
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) return image;
        const body = (await response.json().catch(() => ({}))) as { data?: { id?: string } };
        const id = body.data?.id;
        return id ? { src: `/api/ai/laptop-blob/${id}`, caption: image.caption } : image;
      } catch {
        return image;
      }
    }),
  );
}

export async function meyAiDelegateToLaptop(
  task: string,
  timeoutMs = 300_000,
): Promise<{ laptopSessionID: string; summary: string; timedOut: boolean; images: Array<{ src: string; caption?: string }> }> {
  const laptop = meyAiLaptop();
  if (!laptop) throw new MeyAiUpstreamError(503, "Laptop subagent is not configured.");
  const created = meyAiRecord(
    await meyAiJson<unknown>(laptop, "/api/session", {
      method: "POST",
      body: JSON.stringify({ location: { directory: "/mey" } }),
    }),
  );
  const session = meyAiRecord(created.data ?? created);
  const sessionID = typeof session.id === "string" ? session.id : "";
  if (!sessionID) throw new MeyAiUpstreamError(502, "The laptop subagent did not return a session id.");
  await meyAiPrompt(
    laptop,
    sessionID,
    `[Delegated from MeyAvatar AI] ${task}\n\nReport back a concise summary of what you did and anything the user should check. Always provide PNG proof of your change using the browse tool against the dev server at http://localhost:1111: check whether it is already responding first, and only start it if it is not running already (never start a second instance when one is up). Take a browser screenshot of the result (do not generate image files into the repo, and never dump screenshots at the repo root) so the image itself is included in your reply for the ticket's subagent section.`,
  );
  const deadline = Date.now() + timeoutMs;
  let stable = 0;
  let last = "";
  let joined = "";
  let lastMessages: unknown = null;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    const messages = await meyAiGetMessages(laptop, sessionID);
    lastMessages = messages;
    const snapshot = meyAiAssistantText(messages);
    joined = snapshot.joined;
    /* A long tool call (e.g. a browser screenshot) can sit silent for many
       seconds — never call it stable while any tool is still running. */
    const hasRunningTool = meyAiDataArray(messages).some((entry) => {
      const message = meyAiRecord(entry);
      const content = Array.isArray(message.content) ? message.content : [];
      return content.some((partEntry) => {
        const part = meyAiRecord(partEntry);
        const state = meyAiRecord(part.state);
        return part.type === "tool" && (state.status === "running" || state.status === "pending");
      });
    });
    if (hasRunningTool) stable = 0;
    else if (snapshot.joined && snapshot.joined === last) stable += 1;
    else stable = 0;
    last = snapshot.joined;
    if (stable >= 2 && snapshot.count > 0) {
      return {
        laptopSessionID: sessionID,
        summary: joined,
        timedOut: false,
        images: await meyAiStoreImagesAsBlobs(laptop, meyAiCollectImages(messages)),
      };
    }
  }
  return {
    laptopSessionID: sessionID,
    summary: joined || "The laptop subagent is still working; no answer yet.",
    timedOut: true,
    images: await meyAiStoreImagesAsBlobs(laptop, meyAiCollectImages(lastMessages)),
  };
}

/**
 * Live event stream passthrough from the primary. Long-lived by design —
 * no client timeout here; the route aborts upstream when the browser leaves.
 */
export async function meyAiEvents(backend: MeyAiBackend, signal: AbortSignal): Promise<Response> {
  const response = await meyAiFetch(backend, "/api/event", { signal }, 0);
  if (!response.ok || !response.body) {
    throw new MeyAiUpstreamError(response.status || 502, "The AI primary event stream is unavailable.");
  }
  return new Response(response.body, {
    headers: {
      "content-type": response.headers.get("content-type") ?? "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
