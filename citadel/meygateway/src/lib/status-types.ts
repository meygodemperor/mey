import type { MeyGatewayElement } from "@meymatrix/ui";

/**
 * Client-safe enterprise-status shapes (board-types convention): plain
 * interfaces + constants only, so client components can read status
 * labels/types without dragging the server Supabase client into the
 * browser bundle. The server fetcher lives in `./status`.
 */
export type EnterpriseStatus = "live" | "building" | "founding";

export interface EnterpriseState {
  element: MeyGatewayElement;
  status: EnterpriseStatus;
  /** Deployed app URL — set only when status is "live". */
  liveUrl?: string;
}

export const STATUS_LABELS: Record<EnterpriseStatus, string> = {
  live: "Live app",
  building: "Being built",
  founding: "Founding round",
};
