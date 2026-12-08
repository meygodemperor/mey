/**
 * The MeyAvatar MCP endpoint — Streamable HTTP at `/api/mcp`. Stateless by
 * design (mcp-handler 2.x): no sessions, no Redis, nothing to wedge across
 * cold starts or redeploys. `withMcpAuth` verifies the bearer token by hash
 * and answers 401 with the RFC 9728 challenge; tools ride
 * `ctx.http.authInfo.extra`, which carries the user id and the consent-time
 * timezone.
 */
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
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
  if (!bearerToken) return undefined;
  const session = await meyMcpVerifyAccess(bearerToken);
  if (!session) return undefined;
  return {
    token: bearerToken,
    clientId: session.clientId,
    scopes: [session.scope],
    extra: { userId: session.userId, timezone: session.timezone ?? "" },
  };
};

const authHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  requiredScopes: ["meyavatar:full"],
  resourceMetadataPath: "/.well-known/oauth-protected-resource",
});

export { authHandler as GET, authHandler as POST };
