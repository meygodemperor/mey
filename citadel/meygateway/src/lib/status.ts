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

/** Fallback derivation from the canonical enterprise data (pre-DB shape). */
export function fallbackStates(): Map<MeyGatewayElement, EnterpriseState> {
  const states = new Map<MeyGatewayElement, EnterpriseState>();
  for (const enterprise of ENTERPRISES) {
    states.set(enterprise.element, {
      element: enterprise.element,
      status: enterprise.href ? "live" : "founding",
      liveUrl: enterprise.href,
    });
  }
  // MeySuperpower's static href (meypower.meyempire.com) did not resolve
  // at seed time; the status table keeps it "building" with no live link.
  // The fallback must stay equally honest until that subdomain deploys.
  const lightning = states.get("lightning");
  if (lightning) {
    lightning.status = "building";
    lightning.liveUrl = undefined;
  }
  // MeyAgency has no static href but its subdomain now answers 200 —
  // the fallback mirrors the probed reality until the table is ahead.
  const fire = states.get("fire");
  if (fire) {
    fire.status = "live";
    fire.liveUrl = "https://meyagency.meyempire.com";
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
      status: enterprise.href ? "live" : "founding",
      liveUrl: enterprise.href,
    }
  );
}
