import type { MetadataRoute } from "next";
import { MEY_PWA_CONFIG } from "@/lib/pwa";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: MEY_PWA_CONFIG.name,
    short_name: MEY_PWA_CONFIG.shortName,
    description: MEY_PWA_CONFIG.description,
    start_url: MEY_PWA_CONFIG.startUrl,
    scope: MEY_PWA_CONFIG.scope,
    display: MEY_PWA_CONFIG.display,
    orientation: MEY_PWA_CONFIG.orientation,
    theme_color: MEY_PWA_CONFIG.themeColor,
    background_color: MEY_PWA_CONFIG.backgroundColor,
    icons: MEY_PWA_CONFIG.icons.map((icon) => ({
      src: icon.src,
      sizes: icon.sizes,
      type: icon.type,
      purpose: icon.purpose,
    })),
    shortcuts: (MEY_PWA_CONFIG.shortcuts ?? []).map((shortcut) => ({
      name: shortcut.name,
      url: shortcut.url,
      ...(shortcut.description ? { description: shortcut.description } : {}),
      icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
    })),
  };
}
