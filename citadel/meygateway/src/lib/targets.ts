import type { MeyGatewayElement } from "@meymatrix/ui";
import { DEV_TARGETS, FLEET_URLS } from "@/lib/dev-targets";
import type { EnterpriseState } from "@/lib/status-types";

/**
 * Where a mandala eye click goes, per variant:
 * - PROD: the deployed subdomain when the enterprise is live, else its
 *   seat section on The Twelve (never a dead URL).
 * - DEV: the citadel fleet URL (https://dev.<app>.meyempire.com) where
 *   the fleet hosts the app — cold apps wake on demand — else the
 *   workspace dev server on localhost (port from the generated
 *   registry map, verified against scripts/dev.mjs), else its seat
 *   on The Twelve.
 */
export type GatewayVariant = "prod" | "dev";

export interface EyeTarget {
  href: string;
  /** True when the href leaves this app (subdomain / localhost). */
  external: boolean;
  /** Short human description for labels + the legend line. */
  detail: string;
}

/**
 * Append the install-intent param to a target-origin URL. Cross-origin
 * pages cannot fire another origin's install prompt, so the hop carries
 * `?install=1` and the target app's MeyPwaPrompt shows its banner/sheet
 * immediately on arrival — one tap on Install there completes it.
 */
export function withInstallIntent(href: string): string {
  if (href.startsWith("/")) return href; // same-origin — no hop, no intent needed
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}install=1`;
}

export function eyeTarget(
  element: MeyGatewayElement,
  variant: GatewayVariant,
  state: EnterpriseState | undefined,
): EyeTarget {
  if (variant === "prod") {
    if (state?.status === "live" && state.liveUrl) {
      return { href: withInstallIntent(state.liveUrl), external: true, detail: "live app" };
    }
    return {
      href: `/twelve#${element}`,
      external: false,
      detail: "its seat on The Twelve — not deployed yet",
    };
  }
  const fleetUrl = FLEET_URLS[element];
  if (fleetUrl) {
    return {
      href: withInstallIntent(fleetUrl),
      external: true,
      detail: "dev fleet — wakes on demand",
    };
  }
  const port = DEV_TARGETS[element]?.port ?? null;
  if (port !== null) {
    return {
      href: withInstallIntent(`http://localhost:${port}`),
      external: true,
      detail: `dev app on :${port}`,
    };
  }
  return {
    href: `/twelve#${element}`,
    external: false,
    detail: "its seat on The Twelve — no dev app yet",
  };
}

/** Variant default before any stored choice: prod builds serve PROD,
 * localhost dev serves DEV. */
export function defaultVariant(): GatewayVariant {
  if (typeof window === "undefined") return "prod";
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1"
    ? "dev"
    : "prod";
}

export const VARIANT_STORAGE_KEY = "meygateway-variant";

export function readStoredVariant(): GatewayVariant | null {
  try {
    const raw = window.localStorage.getItem(VARIANT_STORAGE_KEY);
    return raw === "prod" || raw === "dev" ? raw : null;
  } catch {
    return null;
  }
}

export function storeVariant(variant: GatewayVariant): void {
  try {
    window.localStorage.setItem(VARIANT_STORAGE_KEY, variant);
  } catch {
    // private mode — the toggle still applies for this visit
  }
}
