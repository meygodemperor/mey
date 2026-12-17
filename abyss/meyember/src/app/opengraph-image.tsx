import { ImageResponse } from "next/og";
import { MeyOgCard } from "@meymatrix/ui/og";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name} — ${SITE.title}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Social card — MeyOgCard voiced with the furnace pack's canonical
 * cast-iron tokens (bg #16130f, bone ink #ece7db, hot accent #ff5a1f).
 */
export default function Image() {
  return new ImageResponse(
    <MeyOgCard
      title={SITE.name}
      subtitle={SITE.tagline}
      eyebrow="Community workshop & tool library"
      element="ember"
      bg="#16130f"
      ink="#ece7db"
      accent="#ff5a1f"
    />,
    size,
  );
}
