/**
 * The app's PWA identity — the manifest route reads this, so the installed
 * app, the icons and the theme never disagree.
 */
import { standardMeyIcons, type MeyPwaConfig } from "@meymatrix/pwa/config";
import { SITE, GUARDED_PREFIXES } from "@/lib/site";

export const MEY_PWA_CONFIG: MeyPwaConfig = {
  name: SITE.name,
  shortName: SITE.name,
  description: SITE.description,
  startUrl: "/",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  themeColor: "#07060a",
  backgroundColor: "#07060a",
  icons: standardMeyIcons("/icons"),
};

/** Seat routes behind login. Keep in sync with PROTECTED_PREFIXES in src/proxy.ts. */
export const MEY_GUARDED_PREFIXES = GUARDED_PREFIXES;
