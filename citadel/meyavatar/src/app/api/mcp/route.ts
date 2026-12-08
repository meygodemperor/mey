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
      "MeyAvatar MCP — the signed-in user's own MeyAvatar account: the Transcend daily board with its exercise and reading logs, the Enlighten journals and mandalas, and seat state. All reads and writes stay on the token's user.\n\n" +
      "The board marks twelve gateway eyes per day, each with a house name: wheel (Boulder), fire (Exercise), air (Meditation), earth (Labor), water (Read), cross (Sacrifice), sky (Transcend), sun (Trial), lightning (Inspiration), abyss (Failure), shadow (Celebrate), tree (Help). Users speak the house names — 'failure' means abyss, 'boulder' means wheel, 'trial' means sun, and so on; pass the ELEMENT name (wheel, fire, …) to tools.\n\n" +
      "A day is device-local and starts at 3am — small hours belong to yesterday; leave `day` off for today. Eye status is `done` or `off` (off means not completed; missing rows are off). The exercise and read logs are per-eye set lists for the day; configs set targets, exercise lists and book lists per eye. Journals are markdown entries with a title, day and eye. Mandalas are word maps seated per eye with a type of sun, lightning or way.\n\n" +
      "The daily score is the count of done eyes plus any banked quest bonus points (bonus points are device-local and may not be visible to this server — state the dones-based score when bonus is unknown). The letter grade for a score: 0 = F; 1 = D-; 2 = D; 3 = D+; 4 = C-; 5 = C; 6 = C+; 7 = B-; 8 = B; 9 = B+; 10 = A-; 11 = A; 12 = A+; 13–15 = S-; 16–20 = S; 21–30 = S+; 31 and up = S++. Answer grades straight from this scale — never look for it elsewhere.",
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
