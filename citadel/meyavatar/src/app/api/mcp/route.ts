/**
 * The MeyAvatar MCP endpoint — Streamable HTTP at `/api/mcp`. Stateless by
 * design (mcp-handler 2.x): no sessions, no Redis, nothing to wedge across
 * cold starts or redeploys. Auth is verified once at the gate and the
 * session rides `AsyncLocalStorage` into every tool — the SDK's per-tool
 * context is not relied on. Unauthenticated requests answer 401 with the
 * RFC 9728 challenge; tools ride the store's user id and consent-time
 * timezone.
 */
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { meyMcpRequestStore, type MeyMcpRequestStore } from "@/lib/mcp/ctx";
import { meyMcpVerifyAccess } from "@/lib/mcp/tokens";
import { meyMcpRegisterTools } from "@/lib/mcp/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handler = createMcpHandler(
  (server) => {
    meyMcpRegisterTools(server);
  },
  {
    serverInfo: { name: "meyavatar", version: "0.1.0" },
    instructions:
      "MeyAvatar MCP — the signed-in user's own MeyAvatar account: the Transcend board with its exercise and read logs, the Enlighten journals and mandalas, and seat state. All reads and writes stay on the token's user. Days are device-local and start at 3am; leave `day` off for today.",
  },
);

const verifyToken = async (_req: Request, bearerToken?: string): Promise<AuthInfo | undefined> => {
  const store = meyMcpRequestStore.getStore();
  if (!store?.session.userId || !bearerToken || store.token !== bearerToken) return undefined;
  return {
    token: bearerToken,
    clientId: store.session.clientId,
    scopes: [store.session.scope],
    extra: { userId: store.session.userId, timezone: store.session.timezone ?? "" },
  };
};

const authHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  requiredScopes: ["meyavatar:full"],
  resourceMetadataPath: "/.well-known/oauth-protected-resource",
});

const emptyStore: MeyMcpRequestStore = {
  token: "",
  session: { userId: "", clientId: "", scope: "", timezone: null },
};

async function meyMcpServe(req: Request): Promise<Response> {
  const bearer = req.headers.get("authorization")?.split(" ")[1] ?? "";
  const session = bearer ? await meyMcpVerifyAccess(bearer) : null;
  return meyMcpRequestStore.run(
    session ? { token: bearer, session } : emptyStore,
    () => authHandler(req),
  );
}

export { meyMcpServe as GET, meyMcpServe as POST };
