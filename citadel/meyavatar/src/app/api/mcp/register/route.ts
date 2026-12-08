/**
 * Dynamic client registration — the spec's fallback while CIMD settles in.
 * Loopback and https redirects only. The consent screen still gates every
 * token, so a registered client is a name and a redirect, never access.
 */
import { NextResponse } from "next/server";
import { meyMcpRegisterClient } from "@/lib/mcp/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function meyMcpRedirectOk(uri: unknown): uri is string {
  if (typeof uri !== "string") return false;
  try {
    const url = new URL(uri);
    if (url.protocol === "https:") return true;
    return url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { client_name?: unknown; redirect_uris?: unknown }
    | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid_client_metadata" }, { status: 400 });
  }
  if (
    !Array.isArray(body.redirect_uris) ||
    body.redirect_uris.length === 0 ||
    !body.redirect_uris.every(meyMcpRedirectOk)
  ) {
    return NextResponse.json({ error: "invalid_redirect_uri" }, { status: 400 });
  }
  const name = typeof body.client_name === "string" && body.client_name ? body.client_name : "MCP client";
  const client = await meyMcpRegisterClient(name, body.redirect_uris as string[]);
  return NextResponse.json(
    {
      client_id: client.clientId,
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201 },
  );
}
