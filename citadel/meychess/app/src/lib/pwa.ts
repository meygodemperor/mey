/** The PWA identity — no login exists: the app is the operator's alone. */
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
