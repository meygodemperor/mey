/**
 * MeyAvatar MCP credentials — hashed rows in `meyavatar_mcp_tokens`. Raw
 * credentials exist only at the moment of issuance; the table holds their
 * SHA-256 digest, so a leak of the table leaks nothing usable. Authorization
 * codes are single-use and deleted on first exchange. Refresh tokens rotate:
 * each exchange mints a fresh pair and revokes the parent, and presenting a
 * revoked refresh token revokes its whole family — reuse is theft, never a
 * retry.
 */
import { createHash, randomBytes } from "node:crypto";
import { MEY_MCP_SCOPE, meyMcpService } from "./service";

/** Angel voice — the magic defaults are ours to choose. */
export const MEY_MCP_ACCESS_TTL_S = 111 * 60;
export const MEY_MCP_REFRESH_TTL_S = 99 * 24 * 60 * 60;
export const MEY_MCP_CODE_TTL_S = 111;
export const MEY_MCP_PERSONAL_TTL_S = 333 * 24 * 60 * 60;

function meyMcpDigest(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** A new raw credential — shown once, hashed forever after. */
export function meyMcpNewSecret(): string {
  return randomBytes(32).toString("base64url");
}

export interface MeyMcpCodeSeed {
  userId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  timezone: string;
}

/** Mint a single-use authorization code, bound to its client, redirect and
 * PKCE challenge. Returns the raw code. */
export async function meyMcpCreateCode(seed: MeyMcpCodeSeed): Promise<string> {
  const code = meyMcpNewSecret();
  const { error } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .insert({
      user_id: seed.userId,
      kind: "code",
      token_hash: meyMcpDigest(code),
      client_id: seed.clientId,
      redirect_uri: seed.redirectUri,
      code_challenge: seed.codeChallenge,
      timezone: seed.timezone,
      scopes: MEY_MCP_SCOPE,
      expires_at: new Date(Date.now() + MEY_MCP_CODE_TTL_S * 1000).toISOString(),
    });
  if (error) throw error;
  return code;
}

export interface MeyMcpCodeGrant {
  userId: string;
  timezone: string | null;
  codeChallenge: string;
}

/** Consume an authorization code — exactly once, unexpired, and only for the
 * client and redirect it was minted for. The challenge comes back with it. */
export async function meyMcpConsumeCode(
  raw: string,
  clientId: string,
  redirectUri: string,
): Promise<MeyMcpCodeGrant | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .delete()
    .eq("kind", "code")
    .eq("token_hash", meyMcpDigest(raw))
    .eq("client_id", clientId)
    .eq("redirect_uri", redirectUri)
    .gt("expires_at", new Date().toISOString())
    .select("user_id, timezone, code_challenge");
  if (error) throw error;
  const row = (data ?? [])[0] as
    | { user_id: string; timezone: string; code_challenge: string }
    | undefined;
  if (!row) return null;
  return { userId: row.user_id, timezone: row.timezone || null, codeChallenge: row.code_challenge };
}

export interface MeyMcpIssued {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  scope: string;
}

/** Issue an access/refresh pair. New grants open a fresh family; rotations
 * carry the parent's family id so a stolen replay can be cut down whole. */
export async function meyMcpIssueTokens(
  userId: string,
  clientId: string,
  timezone: string | null,
  familyId?: string,
): Promise<MeyMcpIssued> {
  const accessToken = meyMcpNewSecret();
  const refreshToken = meyMcpNewSecret();
  const now = Date.now();
  const { error } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .insert([
      {
        user_id: userId,
        kind: "access",
        token_hash: meyMcpDigest(accessToken),
        client_id: clientId,
        scopes: MEY_MCP_SCOPE,
        timezone: timezone ?? "",
        family_id: familyId,
        expires_at: new Date(now + MEY_MCP_ACCESS_TTL_S * 1000).toISOString(),
      },
      {
        user_id: userId,
        kind: "refresh",
        token_hash: meyMcpDigest(refreshToken),
        client_id: clientId,
        scopes: MEY_MCP_SCOPE,
        timezone: timezone ?? "",
        family_id: familyId,
        expires_at: new Date(now + MEY_MCP_REFRESH_TTL_S * 1000).toISOString(),
      },
    ]);
  if (error) throw error;
  return { accessToken, refreshToken, expiresIn: MEY_MCP_ACCESS_TTL_S, scope: MEY_MCP_SCOPE };
}

export interface MeyMcpSession {
  userId: string;
  clientId: string;
  scope: string;
  timezone: string | null;
}

/** Verify a bearer token — the hash lookup behind `withMcpAuth`. */
export async function meyMcpVerifyAccess(bearer: string): Promise<MeyMcpSession | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .select("id, user_id, client_id, scopes, timezone")
    .eq("kind", "access")
    .eq("token_hash", meyMcpDigest(bearer))
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .limit(1);
  if (error) throw error;
  const row = (data ?? [])[0] as
    | { id: string; user_id: string; client_id: string; scopes: string; timezone: string }
    | undefined;
  if (!row) return null;
  void meyMcpService()
    .from("meyavatar_mcp_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", row.id)
    .then(
      () => {},
      () => {},
    );
  return { userId: row.user_id, clientId: row.client_id, scope: row.scopes, timezone: row.timezone || null };
}

export interface MeyMcpRotated {
  issued: MeyMcpIssued;
  session: MeyMcpSession;
}

/** Mint a personal access token from the /mcp seat — no OAuth dance, no
 * browser, no redirect. One raw reveal on the seat; the table keeps the
 * hash. Long-lived by design: 333 days, revocable from the same seat.
 * The timezone rides the mint request from the seat's own browser, so
 * "today" on the board matches that device's 3am-shifted day. */
export async function meyMcpCreatePersonalToken(
  userId: string,
  timezone = "",
): Promise<{ token: string; expiresAt: string }> {
  const token = meyMcpNewSecret();
  const expiresAt = new Date(Date.now() + MEY_MCP_PERSONAL_TTL_S * 1000).toISOString();
  const { error } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .insert({
      user_id: userId,
      kind: "access",
      token_hash: meyMcpDigest(token),
      client_id: "meyavatar-seat",
      scopes: MEY_MCP_SCOPE,
      timezone,
      expires_at: expiresAt,
    });
  if (error) throw error;
  return { token, expiresAt };
}

/** Rotate a refresh token — revoke the presented one, issue its successor.
 * A revoked refresh token presented again revokes the whole family. */
export async function meyMcpRotateRefresh(
  raw: string,
  clientId: string,
): Promise<MeyMcpRotated | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .select("id, user_id, client_id, scopes, timezone, family_id, revoked_at, expires_at")
    .eq("kind", "refresh")
    .eq("token_hash", meyMcpDigest(raw))
    .limit(1);
  if (error) throw error;
  const row = (data ?? [])[0] as
    | {
        id: string;
        user_id: string;
        client_id: string;
        scopes: string;
        timezone: string;
        family_id: string;
        revoked_at: string | null;
        expires_at: string;
      }
    | undefined;
  if (!row) return null;
  if (row.revoked_at) {
    // Reuse of a rotated refresh token — revoke the family it came from.
    if (row.family_id) {
      await meyMcpService()
        .from("meyavatar_mcp_tokens")
        .update({ revoked_at: new Date().toISOString() })
        .eq("family_id", row.family_id)
        .is("revoked_at", null);
    }
    return null;
  }
  if (row.client_id !== clientId) return null;
  const { error: revokeError } = await meyMcpService()
    .from("meyavatar_mcp_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", row.id);
  if (revokeError) throw revokeError;
  if (new Date(row.expires_at) <= new Date()) return null;
  const issued = await meyMcpIssueTokens(row.user_id, row.client_id, row.timezone || null, row.family_id);
  return {
    issued,
    session: { userId: row.user_id, clientId: row.client_id, scope: row.scopes, timezone: row.timezone || null },
  };
}
