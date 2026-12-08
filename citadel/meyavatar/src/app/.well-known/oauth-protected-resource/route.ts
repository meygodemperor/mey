/**
 * The protected resource metadata — RFC 9728. It names this MCP endpoint as
 * the resource and MeyAvatar itself as the authorization server: same origin,
 * same app, one domain.
 */
import { metadataCorsOptionsRequestHandler, protectedResourceHandler } from "mcp-handler";
import { meyMcpOrigin, meyMcpResource } from "@/lib/mcp/service";

export const runtime = "nodejs";

const handler = protectedResourceHandler({
  authServerUrls: [meyMcpOrigin()],
  resourceUrl: meyMcpResource(),
});

const corsHandler = metadataCorsOptionsRequestHandler();

export { handler as GET, corsHandler as OPTIONS };
