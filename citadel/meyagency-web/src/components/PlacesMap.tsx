"use client";

import { MeyMap } from "@meymatrix/ui";
import type { PlaceView } from "@/lib/types";

/** Places seat map: one pin per quest with coordinates (client wrapper). */
export default function PlacesMap({ places }: { places: PlaceView[] }) {
  return (
    <MeyMap
      points={places.map((p) => ({
        id: p.questId,
        lat: p.lat,
        lon: p.lng,
        label: p.title,
        detail: `${p.place} · ${p.status} · ${p.rewardPoints} pts`,
        href: "/quests",
      }))}
      fit="points"
      padding={2500}
      height={520}
      label="MeyAgency quest places"
      attribution
    />
  );
}
