import { updateSession } from "@meymatrix/supabase/server";

/** Refresh the session on every route. The showcase stays public. */
export default async function proxy(request: Parameters<typeof updateSession>[0]) {
  const { response } = await updateSession(request);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
