import { createCallbackRoute } from "@meymatrix/auth/server";

/** OAuth/email-link return — kit factory (see @meymatrix/auth/server). */
export const GET = createCallbackRoute({ fallback: "/transcend" });
