"use client";

import { useState } from "react";
import { MeyEye } from "@meymatrix/ui";
import type { StoreEntryData } from "@/lib/store-data";
import { entryIconUrl } from "@/lib/store-data";

/**
 * AppIcon — the app's real PWA icon from its own subdomain,
 * rounded like a home-screen icon. Falls back to the element eye
 * plate if the icon fails to load (never a broken-image glyph).
 */
export function AppIcon({
  entry,
  size = 88,
}: {
  entry: StoreEntryData;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const url = entryIconUrl(entry);
  const radius = Math.round(size * 0.24);

  if (!url || failed) {
    return (
      <span
        className="flex flex-none items-center justify-center border border-gw-line-strong bg-gw-void-2"
        style={{ width: size, height: size, borderRadius: radius }}
        aria-hidden="true"
      >
        <span style={{ width: size * 0.72 }}>
          <MeyEye element={entry.element} crop fluid label="" />
        </span>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- cross-origin app icons are the point
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className="flex-none border border-gw-line-strong object-cover"
      style={{ width: size, height: size, borderRadius: radius }}
    />
  );
}

export default AppIcon;
