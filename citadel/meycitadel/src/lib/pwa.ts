/**
 * The app's PWA identity — the manifest route reads this, so the installed
 * app, the icons and the theme never disagree.
 */
import { standardMeyIcons, type MeyPwaConfig } from "@meymatrix/pwa/config";
import { SITE } from "@/lib/site";

export const MEY_PWA_CONFIG: MeyPwaConfig = {
  name: SITE.name,
  shortName: SITE.name,
  description: SITE.description,
  startUrl: "/dashboard",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  themeColor: "#08110d",
  backgroundColor: "#08110d",
  icons: standardMeyIcons("/icons"),
};

/** Seat routes behind login online — and behind a local session offline.
 * Keep in sync with PROTECTED_PREFIXES in src/proxy.ts — both lists guard
 * the same seats. */
export const MEY_GUARDED_PREFIXES = [
  "/dashboard",
  "/today",
  "/practice",
  "/call",
  "/journal",
  "/rooms",
  "/membership",
  "/ledger",
  "/house-menu",
];
