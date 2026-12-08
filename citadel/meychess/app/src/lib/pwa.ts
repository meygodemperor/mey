/**
 * The app's PWA identity — the manifest route and the layout read this, so
 * the installed app, the icons and the theme never disagree.
 */
import { standardMeyIcons, type MeyPwaConfig } from "@meymatrix/pwa/config";
import { SITE } from "@/lib/site";

export const MEY_PWA_CONFIG: MeyPwaConfig = {
  name: SITE.name,
  shortName: "MeyChess",
  description: SITE.description,
  startUrl: "/",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  themeColor: "#12100f",
  backgroundColor: "#12100f",
  icons: standardMeyIcons("/icons"),
  shortcuts: [
    { name: "Live board", url: "/", description: "The appliance game, as it plays." },
    { name: "Archive", url: "/games", description: "Every game, every move." },
  ],
};

/** Routes luxuriate behind login online — and behind a local session offline. */
export const MEY_GUARDED_PREFIXES = ["/", "/games", "/play", "/stats"];
