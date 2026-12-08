/**
 * The token endpoint — authorization_code (PKCE S256) and refresh_token
 * (rotating, with family revocation on reuse). Credentials are opaque random
 * strings issued once; the table only ever sees their hashes.
 */
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { meyMcpValidateClient } from "@/lib/mcp/client";
import { meyMcpOrigin, meyMcpResource } from "@/lib/mcp/service";
import { meyMcpConsumeCode, meyMcpIssueTokens, meyMcpRotateRefresh } from "@/lib/mcp/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MEY_MCP_TOKEN_HEADERS = { "cache-control": "no-store", pragma: "no-cache" };

function meyMcpTokenError(error: string, status = 400) {
  return NextResponse.json({ error }, { status, headers: MEY_MCP_TOKEN_HEADERS });
}

/** S256 only — base64url(SHA-256(verifier)) must equal the challenge. */
function meyMcpPkceMatch(verifier: string, challenge: string): boolean {
  if (verifier.length < 43 || verifier.length > 128) return false;
  return createHash("sha256").update(verifier).digest("base64url") === challenge;
}

/** RFC 8707 — tokens are bound to this resource; accept its canonical form,
 * with or without the path, case-insensitively, trailing slash tolerant. */
function meyMcpResourceMatch(resource: string): boolean {
  const canonical = resource.toLowerCase().replace(/\/+$/, "");
  return canonical === meyMcpResource() || canonical === meyMcpOrigin();
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return meyMcpTokenError("invalid_request");
  const grantType = String(form.get("grant_type") ?? "");

  if (grantType === "authorization_code") {
    const code = String(form.get("code") ?? "");
    const clientId = String(form.get("client_id") ?? "");
    const redirectUri = String(form.get("redirect_uri") ?? "");
    const verifier = String(form.get("code_verifier") ?? "");
    const resource = form.get("resource");
    if (!code || !clientId || !redirectUri || !verifier) return meyMcpTokenError("invalid_request");
    if (resource != null && !meyMcpResourceMatch(String(resource))) {
      return meyMcpTokenError("invalid_target");
    }
    const client = await meyMcpValidateClient(clientId, redirectUri);
    if (!client) return meyMcpTokenError("invalid_client", 401);
    const grant = await meyMcpConsumeCode(code, clientId, redirectUri);
    if (!grant) return meyMcpTokenError("invalid_grant");
    if (!meyMcpPkceMatch(verifier, grant.codeChallenge)) return meyMcpTokenError("invalid_grant");
    const issued = await meyMcpIssueTokens(grant.userId, clientId, grant.timezone);
    return NextResponse.json(
      {
        access_token: issued.accessToken,
        token_type: "Bearer",
        expires_in: issued.expiresIn,
        refresh_token: issued.refreshToken,
        scope: issued.scope,
      },
      { headers: MEY_MCP_TOKEN_HEADERS },
    );
  }

  if (grantType === "refresh_token") {
    const raw = String(form.get("refresh_token") ?? "");
    const clientId = String(form.get("client_id") ?? "");
    if (!raw || !clientId) return meyMcpTokenError("invalid_request");
    const rotated = await meyMcpRotateRefresh(raw, clientId);
    if (!rotated) return meyMcpTokenError("invalid_grant");
    return NextResponse.json(
      {
        access_token: rotated.issued.accessToken,
        token_type: "Bearer",
        expires_in: rotated.issued.expiresIn,
        refresh_token: rotated.issued.refreshToken,
        scope: rotated.issued.scope,
      },
      { headers: MEY_MCP_TOKEN_HEADERS },
    );
  }

  return meyMcpTokenError("unsupported_grant_type");
}
