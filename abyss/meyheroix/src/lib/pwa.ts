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
  themeColor: "#b01a24",
  backgroundColor: "#b01a24",
  icons: standardMeyIcons("/icons"),
};

/** Routes behind login — keep in sync with PROTECTED_PREFIXES in src/proxy.ts.
 * The public comic (Discovery, Heartbeat, Hero Cards, Challenges, Board)
 * stays open; only personal seats are guarded. */
export const MEY_GUARDED_PREFIXES: string[] = ["/alerts", "/settings"];
