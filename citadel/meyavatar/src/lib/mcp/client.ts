/**
 * MeyAvatar MCP clients — who is asking to connect. CIMD clients identify
 * with an https URL that serves their own metadata document (OpenCode
 * publishes one at opencode.ai); we fetch it SSRF-guarded — https only, no
 * loopback or private targets — and cache it for a few minutes. DCR clients
 * live in `meyavatar_mcp_clients`, registered once at `/api/mcp/register`.
 */
import { meyMcpService } from "./service";
import { meyMcpNewSecret } from "./tokens";

export interface MeyMcpClientMeta {
  clientId: string;
  name: string;
  redirectUris: string[];
}

const cimdCache = new Map<string, { doc: MeyMcpClientMeta; at: number }>();

/** Angel voice — a short cache, long enough to skip one redirect round-trip. */
const MEY_MCP_CIMD_TTL_MS = 333_000;

/** The SSRF guard — an https URL on a public name, never a private target. */
function meyMcpSsrfSafe(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    const [first, second] = host.split(".").map(Number);
    if (first === 0 || first === 10 || first === 127) return false;
    if (first === 169 && second === 254) return false;
    if (first === 172 && second >= 16 && second <= 31) return false;
    if (first === 192 && second === 168) return false;
  }
  return true;
}

/** CIMD's loopback rule — the document may name the callback without a
 * port, the client may present it with any port (RFC 8252). */
export function meyMcpRedirectAllowed(docUris: string[], redirectUri: string): boolean {
  if (docUris.includes(redirectUri)) return true;
  let target: URL;
  try {
    target = new URL(redirectUri);
  } catch {
    return false;
  }
  const loopback =
    target.protocol === "http:" && (target.hostname === "127.0.0.1" || target.hostname === "localhost");
  if (!loopback) return false;
  return docUris.some((uri) => {
    try {
      const doc = new URL(uri);
      return doc.protocol === target.protocol && doc.hostname === target.hostname && doc.pathname === target.pathname && doc.port === "";
    } catch {
      return false;
    }
  });
}

async function meyMcpFetchCimd(clientId: string): Promise<MeyMcpClientMeta | null> {
  let url: URL;
  try {
    url = new URL(clientId);
  } catch {
    return null;
  }
  if (!meyMcpSsrfSafe(url)) return null;
  const cached = cimdCache.get(clientId);
  if (cached && Date.now() - cached.at < MEY_MCP_CIMD_TTL_MS) return cached.doc;
  let response: Response;
  try {
    response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(3330),
      headers: { accept: "application/json" },
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;
  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    return null;
  }
  const doc = raw as { client_id?: unknown; client_name?: unknown; redirect_uris?: unknown };
  if (doc.client_id !== clientId) return null;
  if (!Array.isArray(doc.redirect_uris) || doc.redirect_uris.some((uri) => typeof uri !== "string")) {
    return null;
  }
  const meta: MeyMcpClientMeta = {
    clientId,
    name: typeof doc.client_name === "string" && doc.client_name ? doc.client_name : url.hostname,
    redirectUris: doc.redirect_uris as string[],
  };
  cimdCache.set(clientId, { doc: meta, at: Date.now() });
  return meta;
}

/** Validate the (client_id, redirect_uri) pair — CIMD first, the DCR
 * registry second. Returns the client's display name, or null when refused. */
export async function meyMcpValidateClient(
  clientId: string,
  redirectUri: string,
): Promise<MeyMcpClientMeta | null> {
  if (clientId.startsWith("https://")) {
    const doc = await meyMcpFetchCimd(clientId);
    if (doc && meyMcpRedirectAllowed(doc.redirectUris, redirectUri)) return doc;
    return null;
  }
  const { data, error } = await meyMcpService()
    .from("meyavatar_mcp_clients")
    .select("client_id, client_name, redirect_uris")
    .eq("client_id", clientId)
    .limit(1);
  if (error) throw error;
  const row = (data ?? [])[0] as
    | { client_id: string; client_name: string; redirect_uris: string[] }
    | undefined;
  if (!row || !Array.isArray(row.redirect_uris)) return null;
  if (!row.redirect_uris.includes(redirectUri)) return null;
  return { clientId: row.client_id, name: row.client_name || clientId, redirectUris: row.redirect_uris };
}

/** DCR — mint a registry row and return the client metadata document. */
export async function meyMcpRegisterClient(
  name: string,
  redirectUris: string[],
): Promise<MeyMcpClientMeta> {
  const clientId = `meyavatar-dcr-${meyMcpNewSecret().slice(0, 22)}`;
  const { error } = await meyMcpService()
    .from("meyavatar_mcp_clients")
    .insert({ client_id: clientId, client_name: name, redirect_uris: redirectUris });
  if (error) throw error;
  return { clientId, name, redirectUris };
}
