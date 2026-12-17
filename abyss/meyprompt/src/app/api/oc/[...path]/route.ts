/**
 * MeyPrompt → OpenCode proxy.
 *
 * Forwards /api/oc/<path> to the configured OpenCode server
 * (OPENCODE_UPSTREAM, default https://meyai.meyempire.com) with the
 * server password from the environment (OPENCODE_PASSWORD) as Basic
 * auth. The password never reaches the browser; the published site is
 * connected to MeyAI out of the box, and Settings can still point the
 * client at a direct endpoint instead.
 */
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPSTREAM = (process.env.OPENCODE_UPSTREAM ?? "https://meyai.meyempire.com").replace(/\/+$/, "");
const PASSWORD = process.env.OPENCODE_PASSWORD ?? "";
const USERNAME = process.env.OPENCODE_USERNAME ?? "opencode";

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const rel = path.join("/");
  if (!rel.startsWith("api/")) {
    return Response.json({ error: "only /api/* paths are proxied" }, { status: 404 });
  }
  const url = `${UPSTREAM}/${rel}${req.nextUrl.search}`;
  const headers = new Headers();
  headers.set("accept", req.headers.get("accept") ?? "application/json");
  if (PASSWORD) headers.set("authorization", `Basic ${Buffer.from(`${USERNAME}:${PASSWORD}`).toString("base64")}`);
  const method = req.method;
  const init: RequestInit = { method, headers, redirect: "manual" };
  if (method !== "GET" && method !== "HEAD") {
    const ct = req.headers.get("content-type");
    if (ct) headers.set("content-type", ct);
    init.body = await req.arrayBuffer();
  }
  try {
    const upstream = await fetch(url, init);
    const out = new Headers();
    const ct = upstream.headers.get("content-type");
    if (ct) out.set("content-type", ct);
    out.set("cache-control", "no-cache");
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch (e) {
    return Response.json(
      { error: `upstream unreachable: ${e instanceof Error ? e.message : String(e)}` },
      { status: 502 },
    );
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;
