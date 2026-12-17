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
  startUrl: "/",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  themeColor: "#071120",
  backgroundColor: "#071120",
  icons: standardMeyIcons("/icons"),
};

/** Routes behind login. The template is public — delete this (and the
 * guarded copy in src/proxy.ts) or keep it in sync when adding auth. */
export const MEY_GUARDED_PREFIXES: string[] = [];
