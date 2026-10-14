"use client";

import { MeyTagBox } from "./MeyTagBox";
import { RANK_COLORS, rankGlow, type Rank } from "../trials";

export interface MeyRankBoxProps {
  rank: Rank;
  value?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

/** MeyRankBox — the score stamp everywhere. A big rectangular rank tag wearing
 * its fixed rank color, with a smaller score tag overlapping beneath it.
 * `size` scales the pair for the mandala satellites vs. the enthroned sun. */
export default function MeyRankBox({
  rank,
  value,
  size = "md",
  className = "",
}: MeyRankBoxProps) {
  const rankCls =
    size === "lg"
      ? "text-5xl!"
      : size === "md"
        ? "text-3xl!"
        : size === "sm"
          ? "text-xl!"
          : "text-sm!";
  const valCls =
    size === "lg" ? "text-base!" : size === "md" ? "text-sm!" : "text-xs!";
  const overlap = size === "lg" ? "-mt-4" : size === "md" ? "-mt-3" : size === "sm" ? "-mt-2" : "-mt-1.5";
  return (
    <div className={`relative z-20 flex flex-col items-center ${className}`}>
      <MeyTagBox
        color="red"
        size="lg"
        tint={RANK_COLORS[rank]}
        className={`whitespace-nowrap ${rankCls}`}
      >
        <span style={{ textShadow: rankGlow(rank) }}>{rank}</span>
      </MeyTagBox>
      {value !== undefined && (
        <MeyTagBox
          color="paper"
          size="sm"
          className={`relative z-10 whitespace-nowrap ${overlap} ${valCls}`}
        >
          {value}
        </MeyTagBox>
      )}
    </div>
  );
}
