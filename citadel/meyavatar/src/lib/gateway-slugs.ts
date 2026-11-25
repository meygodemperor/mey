/**
 * Eye-page slugs — the lowercase tag label (`trial`, `sacrifice`, …).
 * Derived from `GATEWAY_TAGS` so labels and URLs can never disagree.
 * Each slug owns a static page (`app/transcend/<slug>/page.tsx`) so eyes
 * can grow unique content later.
 */
import type { MeyGatewayElement } from "@meymatrix/ui";
import { GATEWAY_TAGS } from "./gateway-tags";

export function slugFromElement(element: MeyGatewayElement): string {
  return GATEWAY_TAGS[element].toLowerCase();
}
