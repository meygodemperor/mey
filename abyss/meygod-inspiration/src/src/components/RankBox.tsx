"use client";

import { TagBox } from "@/components/comic";
import { RANK_COLORS, type Rank } from "@/lib/trials/scores";

/** RankBox — the rank display everywhere: letter box (grade color, white
 * grade) over a white number box (ink value), the two overlapping.
 * Compact wears it under mandala sigils; responsive matches compact on
 * mobile and goes full on sm+. Root rides z-20, above every sigil. */
export default function RankBox({
  rank,
  value,
  compact = false,
  responsive = false,
  className = "",
  numberClassName,
}: {
  rank: Rank;
  value: string;
  compact?: boolean;
  responsive?: boolean;
  className?: string;
  /** override the number box anchor (default overlaps the letter box). */
  numberClassName?: string;
}) {
  return (
    <div className={`relative z-20 flex flex-col items-center ${className}`}>
      <TagBox
        color="red"
        size="lg"
        tint={RANK_COLORS[rank]}
        className={`whitespace-nowrap ${compact ? "" : responsive ? "sm:text-4xl!" : "text-4xl!"}`}
      >
        {rank}
      </TagBox>
      <TagBox
        color="paper"
        size={compact || responsive ? "sm" : undefined}
        className={`whitespace-nowrap ${responsive ? "sm:text-sm" : ""} ${numberClassName ?? "relative z-10 -mt-3"}`}
      >
        {value}
      </TagBox>
    </div>
  );
}
