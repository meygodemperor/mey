/**
 * The app's PWA identity — the manifest route and the layout read this, so
 * the installed app, the icons and the theme never disagree.
 */
import { standardMeyIcons, type MeyPwaConfig } from "@meymatrix/pwa/config";
import { SITE } from "@/lib/site";

export const MEY_PWA_CONFIG: MeyPwaConfig = {
  name: SITE.name,
  // Full name on the home screen — the OS label uses short_name, and the
  // bare mark reads like a different app.
  shortName: "MeyAvatar",
  description: SITE.description,
  // Seat-first launch: the proxy bounces logged-out installs through
  // login and returns them here, so one URL serves both states.
  startUrl: "/transcend",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  themeColor: "#faf8f6",
  backgroundColor: "#faf8f6",
  icons: standardMeyIcons("/icons"),
  shortcuts: [
    { name: "Transcend", url: "/transcend", description: "The sun seat — today's board." },
    { name: "Quests", url: "/quests", description: "The water seat." },
  ],
};

/** Seat routes luxuriate behind login online — and behind a local session offline. */
/** Keep in sync with PROTECTED_PREFIXES in src/proxy.ts — both lists guard the same seats. */
export const MEY_GUARDED_PREFIXES = ["/transcend", "/enlighten", "/manifest", "/evolve", "/quests", "/citadel", "/mcp", "/ai"];
