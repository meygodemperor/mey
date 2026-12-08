/**
 * The MeyAvatar MCP seat — every credential issued for this account, with a
 * revoke button on each. Rows come through the session client, so RLS scopes
 * them; revoking sets `revoked_at` and the next tool call dies on the hash
 * lookup. Refresh families: revoke any row and its pair follows on rotation.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@meymatrix/auth/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { MeyPageChrome } from "@meymatrix/ui";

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
        <p className="text-xs uppercase tracking-widest text-neutral-400">MeyAvatar MCP</p>
        <h1 className="mt-2 text-2xl font-semibold text-white">Connected agents</h1>
        <p className="mt-2 text-sm text-neutral-300">
          {active === 0
            ? "Nothing connected yet. In OpenCode: run `opencode mcp add meyavatar --url https://meyavatar.meyempire.com/api/mcp`, then open /mcps, pick meyavatar and sign in — the consent opens in your browser."
            : `${active} active credential${active === 1 ? "" : "s"} across all agents. Revoking takes effect on the next tool call.`}
        </p>
        <ul className="mt-6 space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between gap-4 rounded-xl bg-neutral-900/70 px-4 py-3 text-sm text-neutral-200"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{row.client_id || "unknown client"}</p>
                <p className="mt-0.5 text-xs text-neutral-400">
                  {row.kind} · {meyMcpTokenState(row)}
                  {row.last_used_at ? ` · last used ${new Date(row.last_used_at).toLocaleString("en-ZA")}` : " · never used"}
                </p>
              </div>
              {meyMcpTokenState(row) === "active" ? (
                <form action={meyMcpRevokeAction}>
                  <input type="hidden" name="id" value={row.id} />
                  <button
                    type="submit"
                    className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
                  >
                    Revoke
                  </button>
                </form>
              ) : (
                <span className="text-xs text-neutral-500">—</span>
              )}
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
