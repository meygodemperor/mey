import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { MEY_AUTH, authCookieDomain } from "./constants";

/**
 * Refresh the Supabase session on every request and, when a request is
 * unauthenticated, optionally send the visitor home with `?auth=required`
 * so the app can open the shared auth dialog.
 *
 * Wire this into an app's `proxy.ts`:
 *
 * ```ts
 * export { meyProxy as proxy } from "@meygod/auth/proxy";
 * export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
 * ```
 *
 * Returns the `NextResponse` the proxy should return.
 */
export async function meyProxy(
  request: NextRequest,
  options: { requireAuth?: boolean } = {},
): Promise<NextResponse> {
  const { requireAuth = false } = options;
  let response = NextResponse.next({ request });

  const domain = authCookieDomain();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        domain,
        path: MEY_AUTH.cookiePath,
        sameSite: MEY_AUTH.cookieSameSite,
        secure: MEY_AUTH.cookieSecure,
      },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // Validates the JWT signature — never rely on getSession() server-side.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (requireAuth && !signedIn) {
    const path = request.nextUrl.pathname;
    const isPublic = MEY_AUTH.publicPaths.some((p) => path.startsWith(p));
    if (!isPublic) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      url.searchParams.set("auth", "required");
      url.searchParams.set("next", path);
      return NextResponse.redirect(url);
    }
  }

  // Always return the response carrying refreshed cookies.
  return response;
}
