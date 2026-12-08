/**
 * The authorization server's RFC 8414 metadata — PKCE-only public clients,
 * CIMD first, DCR as the fallback the spec keeps during its deprecation
 * window. MeyAvatar is both the resource and the authorization server, so
 * the issuer is its own origin.
 */
import { NextResponse } from "next/server";
import { meyMcpOrigin } from "@/lib/mcp/service";

export const runtime = "nodejs";

const origin = meyMcpOrigin();

const metadata = {
  issuer: origin,
  authorization_endpoint: `${origin}/mcp/authorize`,
  token_endpoint: `${origin}/api/mcp/token`,
  registration_endpoint: `${origin}/api/mcp/register`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  scopes_supported: ["meyavatar:full"],
  client_id_metadata_document_supported: true,
};

export async function GET() {
  return NextResponse.json(metadata, {
    headers: { "cache-control": "public, max-age=333" },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
    },
  });
}
