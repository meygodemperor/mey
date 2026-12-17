/**
 * The app's PWA identity — the manifest route reads this, so the installed
 * app, the icons and the theme never disagree. Ground is the way pack's
 * void (#07060a), matching the canonical dark mode.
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
  themeColor: "#07060a",
  backgroundColor: "#07060a",
  icons: standardMeyIcons("/icons"),
};

/** Routes behind login. MeyGateway is a public app — no guarded prefixes. */
export const MEY_GUARDED_PREFIXES: string[] = [];
