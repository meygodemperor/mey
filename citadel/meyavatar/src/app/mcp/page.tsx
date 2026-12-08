/**
 * The MeyAvatar MCP seat — connect agents without a browser dance: mint a
 * personal token, paste it into OpenCode as a header. OAuth sign-in remains
 * for clients that do it natively; every credential lands here, hashed, and
 * revokes from this seat. Rows come through the session client, so RLS
 * scopes them.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@meymatrix/auth/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { MeyPageChrome } from "@meymatrix/ui";
import MeyMcpTokenForge from "@/components/mcp/MeyMcpTokenForge";

export const metadata: Metadata = {
  title: "MeyAvatar MCP",
  description: "The agents connected to this MeyAvatar account.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface MeyMcpTokenRow {
  id: string;
  kind: string;
  client_id: string;
  scopes: string;
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

async function meyMcpRevokeAction(formData: FormData): Promise<void> {
  "use server";
  const user = await getSessionUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const client = await createServerSupabaseClient();
  await client
    .from("meyavatar_mcp_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("revoked_at", null);
  revalidatePath("/mcp");
}

function meyMcpTokenState(row: MeyMcpTokenRow): string {
  if (row.revoked_at) return "revoked";
  if (new Date(row.expires_at) <= new Date()) return "expired";
  return "active";
}

export default async function MeyMcpSeatPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=%2Fmcp");
  const client = await createServerSupabaseClient();
  const { data } = await client
    .from("meyavatar_mcp_tokens")
    .select("id, kind, client_id, scopes, created_at, expires_at, last_used_at, revoked_at")
    .eq("user_id", user.id)
    .in("kind", ["access", "refresh"])
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as MeyMcpTokenRow[];
  const active = rows.filter((row) => meyMcpTokenState(row) === "active").length;

  return (
    <>
      <MeyPageChrome />
      <main className="mx-auto min-h-dvh w-full max-w-2xl px-6 py-12">
        <p className="text-xs font-bold uppercase tracking-widest opacity-60">MeyAvatar MCP</p>
        <h1 className="font-heading mt-2 text-2xl font-bold">Agents at your account</h1>
        <p className="mt-2 text-sm opacity-80">
          {active === 0
            ? "Nothing connected yet. The forge below is the easy way — a token, a header, done."
            : `${active} active credential${active === 1 ? "" : "s"}. Revoking takes effect on the next tool call.`}
        </p>

        <section className="mt-8 grid content-start gap-3">
          <h2 className="font-heading text-lg font-bold">Mint a personal token</h2>
          <MeyMcpTokenForge />
          <div className="rounded-lg border border-av-line p-3">
            <p className="m-0 text-xs font-bold uppercase tracking-wider opacity-60">OpenCode</p>
            <p className="m-0 mt-1 text-xs opacity-70">
              Your MEY_MCP_TOKEN env carries it. If you add the server by hand instead:
            </p>
            <code className="mt-1 block overflow-x-auto font-mono text-xs">
              opencode mcp add meyavatar --url https://meyavatar.meyempire.com/api/mcp --header
              &apos;Authorization: Bearer {"{env:MEY_MCP_TOKEN}"}&apos;
            </code>
          </div>
        </section>

        <section className="mt-10 grid content-start gap-3">
          <h2 className="font-heading text-lg font-bold">Credentials</h2>
          {rows.length === 0 ? (
            <p className="text-sm opacity-70">No credentials yet — mint one above.</p>
          ) : (
            <ul className="grid content-start gap-2">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-av-line px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate font-bold">{row.client_id || "unknown client"}</p>
                    <p className="m-0 mt-0.5 text-xs opacity-60">
                      {row.kind} · {meyMcpTokenState(row)}
                      {row.last_used_at
                        ? ` · last used ${new Date(row.last_used_at).toLocaleString("en-ZA")}`
                        : " · never used"}
                    </p>
                  </div>
                  {meyMcpTokenState(row) === "active" ? (
                    <form action={meyMcpRevokeAction}>
                      <input type="hidden" name="id" value={row.id} />
                      <button
                        type="submit"
                        className="rounded-md border border-av-line px-3 py-1.5 text-xs font-bold opacity-80 transition hover:opacity-100"
                      >
                        Revoke
                      </button>
                    </form>
                  ) : (
                    <span className="text-xs opacity-50">—</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
