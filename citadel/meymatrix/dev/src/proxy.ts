import { NextResponse, type NextRequest } from "next/server";

/**
 * Multi-site pilot (loop round 8 follow-up): ONE dev server serving
 * distinct sites by Host header. `halo.localhost` rewrites to the
 * `/_sites/halo` route group, `delta.localhost` to `/_sites/delta` —
 * each site keeps its own nested layout + theme. Requests on the bare
 * host pass through untouched (docs/showcase unchanged).
 *
 * This is the proof-of-mechanism for the one-server-many-sites
 * architecture (see abyss/opencode/meykit-one-server-multi-site-plan.md):
 * production would be one deployment with each domain attached.
 * Local test: curl -H "Host: halo.localhost:3105" http://localhost:3105/
 */
const SITES = ["halo", "delta"] as const;

export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0];
  const slug = host.split(".")[0];
  if ((SITES as readonly string[]).includes(slug) && !req.nextUrl.pathname.startsWith("/_sites/")) {
    const url = req.nextUrl.clone();
    url.pathname = `/_sites/${slug}${req.nextUrl.pathname}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
