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
  themeColor: "#020617",
  backgroundColor: "#020617",
  icons: standardMeyIcons("/icons"),
};

/** Routes behind login — keep in sync with src/proxy.ts. */
export const MEY_GUARDED_PREFIXES: string[] = ["/hero", "/call", "/archive"];
