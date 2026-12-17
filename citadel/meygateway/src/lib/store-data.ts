import type { MeyElement } from "@meymatrix/ui";
import { ENTERPRISES, type Enterprise } from "@/lib/enterprises";
import { DEV_TARGETS, FLEET_URLS, SELF_FLEET_URL } from "@/lib/dev-targets";
import type { EnterpriseState, EnterpriseStatus } from "@/lib/status-types";
import { SITE } from "@/lib/site";

/**
 * App Store data — derived, never typed twice: the twelve enterprises
 * come from enterprises.ts, status from the status table (server
 * fetch), dev ports/fleet URLs from the generated registry map.
 * MeyGateway itself is the thirteenth entry (its own origin).
 */
export interface StoreEntryData {
  /** Stable key: enterprise element, or "way-self" for MeyGateway. */
  key: string;
  /** URL slug: mey<suffix-lowercase>, e.g. "meyhero". */
  slug: string;
  name: string;
  suffix?: string;
  element: MeyElement;
  mission: string;
  pitch?: string;
  vision?: string;
  layer?: string;
  foundingRound?: string;
  seedingReward?: string;
  seedingRewardDetail?: string;
  status: EnterpriseStatus;
  liveUrl?: string;
  /** Workspace dev port (registry-derived), or null when none exists. */
  devPort: number | null;
  /** Fleet dev URL when fleet-hosted, else undefined (localhost). */
  fleetUrl?: string;
  isSelf?: boolean;
}

/** MeyGateway's own dev port (its package.json dev script). */
export const SELF_DEV_PORT = 3107;

export function buildStoreEntries(
  states: Map<string, EnterpriseState>,
): StoreEntryData[] {
  const enterprises: StoreEntryData[] = ENTERPRISES.map((enterprise: Enterprise) => {
    const state = states.get(enterprise.element);
    return {
      key: enterprise.element,
      slug: enterprise.name.toLowerCase(),
      name: enterprise.name,
      suffix: enterprise.suffix,
      element: enterprise.element,
      mission: enterprise.mission,
      pitch: enterprise.pitch,
      vision: enterprise.vision,
      layer: enterprise.layer,
      foundingRound: enterprise.foundingRound,
      seedingReward: enterprise.seedingReward,
      seedingRewardDetail: enterprise.seedingRewardDetail,
      status: state?.status ?? "founding",
      liveUrl: state?.liveUrl,
      devPort: DEV_TARGETS[enterprise.element]?.port ?? null,
      fleetUrl: FLEET_URLS[enterprise.element],
    };
  });
  const self: StoreEntryData = {
    key: "way-self",
    slug: "meygateway",
    name: "MeyGateway",
    suffix: "Gateway",
    element: "way",
    mission: "Awareness. Awaken. Transcend. — twelve enterprises, one founder pool.",
    pitch:
      "MeyGateway is the gate itself: the mandala of twelve enterprises, the founder pool that funds them, and the storefront that installs them all. Everything starts here.",
    vision: "One body, twelve eyes — a galaxy built by heroes.",
    layer: "Gateway",
    status: "live",
    liveUrl: SITE.url,
    devPort: SELF_DEV_PORT,
    fleetUrl: SELF_FLEET_URL ?? undefined,
    isSelf: true,
  };
  return [...enterprises, self];
}

/** PWA icon URL for an entry — its own subdomain's shipped icon. */
export function entryIconUrl(entry: StoreEntryData): string {
  if (entry.isSelf) return "/icons/icon-512.png";
  const host = entry.liveUrl?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return host ? `https://${host}/icons/icon-512.png` : "";
}

/**
 * Origins allowed to report install outcomes back to the store:
 * every prod subdomain, every fleet dev subdomain, and every
 * localhost dev port in the registry map. Anything else is ignored.
 */
export function installChannelOrigins(entries: StoreEntryData[]): Set<string> {
  const origins = new Set<string>();
  for (const entry of entries) {
    if (entry.liveUrl) {
      try {
        origins.add(new URL(entry.liveUrl).origin);
      } catch { /* malformed configured URL — skip */ }
    }
    if (entry.fleetUrl) origins.add(new URL(entry.fleetUrl).origin);
    if (entry.devPort !== null) origins.add(`http://localhost:${entry.devPort}`);
  }
  return origins;
}
