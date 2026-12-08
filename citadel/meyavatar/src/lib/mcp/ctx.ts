/**
 * MeyAvatar MCP request context — the AsyncLocalStorage seam that carries
 * the verified session from the HTTP auth gate into every tool call. The
 * SDK's per-tool context proved unreliable across revisions, so the route
 * verifies the bearer token once, stashes the session here, and the tools
 * read it back — same async chain, no SDK coupling.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import type { MeyMcpSession } from "./tokens";

export interface MeyMcpRequestStore {
  /** The raw bearer token as presented, empty when none. */
  token: string;
  /** The verified session, empty user id when unauthenticated. */
  session: MeyMcpSession;
}

export const meyMcpRequestStore = new AsyncLocalStorage<MeyMcpRequestStore>();
