/**
 * MeyAvatar MCP — server plumbing shared by the route, the OAuth endpoints
 * and the tools. MCP requests carry the user's access token, not a Supabase
 * session, so RLS never sees them: the service-role client does, and every
 * read and write funnels through `data.ts`, which forces the token's user id
 * into the query. The service key is server-only — never `NEXT_PUBLIC_*`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** The account-wide scope — full read and write for the signing-in user. */
export const MEY_MCP_SCOPE = "meyavatar:full";

/** The MCP origin — production by default; override with `MEY_MCP_ORIGIN`
 * for a local check. Never baked into the standing OpenCode entry, which
 * always points at production. */
export function meyMcpOrigin(): string {
  return process.env.MEY_MCP_ORIGIN ?? "https://meyavatar.meyempire.com";
}

/** The canonical MCP resource — what `resource` binds access tokens to. */
export function meyMcpResource(): string {
  return `${meyMcpOrigin()}/api/mcp`;
}

let serviceClient: SupabaseClient | null = null;

/** The service-role client — created once per server instance. */
export function meyMcpService(): SupabaseClient {
  if (serviceClient) return serviceClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const missing = [
    !url ? "NEXT_PUBLIC_SUPABASE_URL" : null,
    !key ? "SUPABASE_SERVICE_ROLE_KEY" : null,
  ].filter((value): value is string => value !== null);
  if (missing.length > 0) {
    throw new Error(
      `[meyavatar/mcp] missing ${missing.join(", ")} — copy them from citadel/.env.local into the app's own .env.local`,
    );
  }
  serviceClient = createClient(url as string, key as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return serviceClient;
}
