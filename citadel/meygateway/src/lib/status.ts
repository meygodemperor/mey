import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { ENTERPRISES, type Enterprise } from "@/lib/enterprises";
import type { MeyGatewayElement } from "@meymatrix/ui";
import type { EnterpriseState } from "@/lib/status-types";

export type { EnterpriseState, EnterpriseStatus } from "@/lib/status-types";
export { STATUS_LABELS } from "@/lib/status-types";

/**
 * Honest deployment state per enterprise eye. The source of truth is the
 * `meygateway_enterprise_status` table (public read, owner-written); this
 * module derives the same shape from `enterprises.ts` hrefs as the
 * fail-soft fallback when the table is unreachable, so the Twelve never
 * link to a dead subdomain. A status row wins over the fallback href.
 * SERVER ONLY (imports the supabase server client) — client components
 * import shapes/labels from `./status-types` instead.
 */

/**
 * Fallback derivation (pre-DB shape). As of the 2026-12-17 all-live
 * probe every enterprise subdomain answers 200 at its canonical
 * https://mey<suffix-lowercase>.meyempire.com — the static `href` in
 * enterprises.ts is stale for several (e.g. MeySuperpower's
 * meypower.meyempire.com predates meysuperpower.meyempire.com), so the
 * fallback derives the canonical subdomain per enterprise instead of
 * trusting hrefs. The status table remains the source of truth.
 */
export function fallbackStates(): Map<MeyGatewayElement, EnterpriseState> {
  const states = new Map<MeyGatewayElement, EnterpriseState>();
  for (const enterprise of ENTERPRISES) {
    states.set(enterprise.element, {
      element: enterprise.element,
      status: "live",
      liveUrl: `https://${enterprise.name.toLowerCase()}.meyempire.com`,
    });
  }
  return states;
}

/** Server-side read of the status table (anon key, public-read policy). */
export async function fetchEnterpriseStates(): Promise<
  Map<MeyGatewayElement, EnterpriseState>
> {
  const fallback = fallbackStates();
  try {
    const client = await createServerSupabaseClient();
    const { data, error } = await client
      .from("meygateway_enterprise_status")
      .select("element,status,live_url");
    if (error || !data) return fallback;
    const states = new Map(fallback);
    for (const row of data as Array<{
      element: string;
      status: string;
      live_url: string | null;
    }>) {
      const element = row.element as MeyGatewayElement;
      if (!states.has(element)) continue;
      states.set(element, {
        element,
        status:
          row.status === "live" || row.status === "building"
            ? row.status
            : "founding",
        liveUrl: row.live_url ?? undefined,
      });
    }
    return states;
  } catch {
    return fallback;
  }
}

/** The state for one enterprise, from a fetched map (fallback if missing). */
export function stateFor(
  states: Map<MeyGatewayElement, EnterpriseState>,
  enterprise: Enterprise,
): EnterpriseState {
  return (
    states.get(enterprise.element) ?? {
      element: enterprise.element,
      status: "live",
      liveUrl: `https://${enterprise.name.toLowerCase()}.meyempire.com`,
    }
  );
}
