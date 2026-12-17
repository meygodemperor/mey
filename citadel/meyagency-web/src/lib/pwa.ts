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
  themeColor: "#160811",
  backgroundColor: "#160811",
  icons: standardMeyIcons("/icons"),
};

/** Routes behind login — keep in sync with src/proxy.ts. The Ledger
 * statement is personal; every other seat browses signed-out and
 * route handlers enforce sign-in on writes. */
export const MEY_GUARDED_PREFIXES: string[] = ["/ledger"];
