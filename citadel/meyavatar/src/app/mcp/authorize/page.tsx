/**
 * The consent screen — where an MCP client asks the seat's owner for access.
 * The client identifies itself by CIMD document or DCR registry row; the
 * approve action mints a single-use code bound to the PKCE challenge and the
 * browser's timezone. Unauthenticated visitors land back here after login —
 * the proxy's guard preserves the full `next` path.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@meymatrix/auth/server";
import { MeyPageChrome } from "@meymatrix/ui";
import { meyMcpValidateClient, type MeyMcpClientMeta } from "@/lib/mcp/client";
import { MEY_MCP_SCOPE, meyMcpResource } from "@/lib/mcp/service";
import { meyMcpCreateCode } from "@/lib/mcp/tokens";
import MeyMcpTimezone from "@/components/mcp/MeyMcpTimezone";

export const metadata: Metadata = {
  title: "MeyAvatar MCP",
  description: "Connect an MCP client to your MeyAvatar account.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type MeyMcpAuthorizeParams = { [key: string]: string | string[] | undefined };

function meyMcpFirst(params: MeyMcpAuthorizeParams, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function meyMcpCanonical(resource: string): string {
  return resource.toLowerCase().replace(/\/+$/, "");
}

async function meyMcpApproveAction(formData: FormData): Promise<void> {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login?next=%2Fmcp%2Fauthorize");
  const clientId = String(formData.get("clientId") ?? "");
  const redirectUri = String(formData.get("redirectUri") ?? "");
  const state = String(formData.get("state") ?? "");
  const codeChallenge = String(formData.get("codeChallenge") ?? "");
  const timezone = String(formData.get("timezone") ?? "");
  const client = await meyMcpValidateClient(clientId, redirectUri);
  if (!client || codeChallenge.length < 43) {
    redirect("/mcp/authorize?error=invalid_request");
  }
  const code = await meyMcpCreateCode({
    userId: user.id,
    clientId,
    redirectUri,
    codeChallenge,
    timezone,
  });
  const url = new URL(redirectUri);
  url.searchParams.set("code", code);
  if (state) url.searchParams.set("state", state);
  redirect(url.toString());
}

async function meyMcpDenyAction(formData: FormData): Promise<void> {
  "use server";
  const redirectUri = String(formData.get("redirectUri") ?? "");
  const state = String(formData.get("state") ?? "");
  let url: URL;
  try {
    url = new URL(redirectUri);
  } catch {
    redirect("/mcp/authorize?error=invalid_request");
  }
  url.searchParams.set("error", "access_denied");
  if (state) url.searchParams.set("state", state);
  redirect(url.toString());
}

function meyMcpRefusal(message: string) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="max-w-md rounded-xl bg-neutral-900/80 p-6 text-neutral-200">
        <p className="text-sm">{message}</p>
      </div>
    </main>
  );
}

export default async function MeyMcpAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<MeyMcpAuthorizeParams>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const first = Array.isArray(value) ? value[0] : value;
      if (first != null) query.set(key, first);
    }
    redirect(`/login?next=${encodeURIComponent(`/mcp/authorize?${query}`)}`);
  }

  const clientId = meyMcpFirst(params, "client_id");
  const redirectUri = meyMcpFirst(params, "redirect_uri");
  const state = meyMcpFirst(params, "state");
  const scope = meyMcpFirst(params, "scope");
  const codeChallenge = meyMcpFirst(params, "code_challenge");
  const codeChallengeMethod = meyMcpFirst(params, "code_challenge_method") || "S256";
  const resource = meyMcpFirst(params, "resource");

  let client: MeyMcpClientMeta | null = null;
  try {
    if (
      meyMcpFirst(params, "response_type") === "code" &&
      clientId &&
      redirectUri &&
      codeChallenge.length >= 43 &&
      codeChallengeMethod === "S256" &&
      (scope === "" || scope === MEY_MCP_SCOPE) &&
      (resource === "" || meyMcpCanonical(resource) === meyMcpCanonical(meyMcpResource()))
    ) {
      client = await meyMcpValidateClient(clientId, redirectUri);
    }
  } catch {
    client = null;
  }
  if (!client) {
    return meyMcpRefusal(
      "This authorization request is missing something or asks for more than the account allows. Nothing was connected.",
    );
  }

  const callback = new URL(redirectUri);

  return (
    <>
      <MeyPageChrome />
      <main className="flex min-h-dvh items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl bg-neutral-900/80 p-6 text-neutral-200 shadow-2xl">
          <p className="text-xs uppercase tracking-widest text-neutral-400">MeyAvatar MCP</p>
          <h1 className="mt-2 text-xl font-semibold text-white">
            {client.name} wants full access to your MeyAvatar account
          </h1>
          <p className="mt-3 text-sm text-neutral-300">
            Approved, it can read and write your account&apos;s data on your behalf: the Transcend
            board with its exercise and reading logs, the Enlighten journals and mandalas, and seat
            state — today&apos;s board forward, for your eyes only.
          </p>
          <p className="mt-3 break-all text-xs text-neutral-400">
            Answers go back to <span className="text-neutral-300">{callback.origin}{callback.pathname}</span>. Check
            that name — localhost callbacks can be faked by anything running on this machine.
          </p>
          <p className="mt-2 text-xs text-neutral-500">
            OpenCode running somewhere else — a phone or a remote box? After approving, the browser
            lands on a local callback link that may not load. Copy it from the address bar and paste
            it into OpenCode&apos;s sign-in prompt.
          </p>
          <form action={meyMcpApproveAction} className="mt-5">
            <input type="hidden" name="clientId" value={clientId} />
            <input type="hidden" name="redirectUri" value={redirectUri} />
            <input type="hidden" name="state" value={state} />
            <input type="hidden" name="codeChallenge" value={codeChallenge} />
            <MeyMcpTimezone />
            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 transition hover:bg-neutral-200"
              >
                Approve
              </button>
            </div>
          </form>
          <form action={meyMcpDenyAction} className="mt-2">
            <input type="hidden" name="redirectUri" value={redirectUri} />
            <input type="hidden" name="state" value={state} />
            <button
              type="submit"
              className="w-full rounded-lg px-4 py-2.5 text-sm text-neutral-400 transition hover:text-neutral-200"
            >
              Deny
            </button>
          </form>
        </div>
      </main>
    </>
  );
}
