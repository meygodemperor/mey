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
  themeColor: "#140309",
  backgroundColor: "#140309",
  icons: standardMeyIcons("/icons"),
};

/** Routes behind login — only the Sword (your own account). Browsing is
 * public elsewhere; acting needs a seat. Keep in sync with src/proxy.ts. */
export const MEY_GUARDED_PREFIXES: string[] = ["/sword"];
