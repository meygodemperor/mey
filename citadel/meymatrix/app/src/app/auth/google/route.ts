import { createGoogleRoute } from "@meymatrix/auth/server";

/** Google sign-in starter — kit factory (see @meymatrix/auth/server). */
export const GET = createGoogleRoute({ fallback: "/dashboard" });
