import { MeyEye, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";

export interface AvatarMarkProps {
  /** `inline` puts the eye left of the wordmark; `stacked` puts it above. */
  orientation?: "inline" | "stacked";
  /** Eye width in px. Height follows the sun's aspect. */
  size?: number;
  /** Ink for the `Mey` prefix: light ground → light, night ground → dark. */
  mode?: "light" | "dark";
  className?: string;
  wordmarkClassName?: string;
}

/**
 * The MeyAvatar lockup — the live `MeyEye` (never the static emblem) plus
 * the wordmark. Every visible MeyAvatar on the site goes through here:
 * nav, footer, heroes and the countdown screen.
 */
export default function AvatarMark({
  orientation = "inline",
  size = 26,
  mode,
  className,
  wordmarkClassName,
}: AvatarMarkProps) {
  return (
    <span
      className={[
        "av-mark",
        orientation === "stacked" && "flex-col justify-center text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="av-mark__eye" aria-hidden="true">
        <MeyEye element="sun" size={size} />
      </span>
      <MeyWordmark
        element="sun"
        name={SITE.mark}
        mode={mode}
        className={["av-mark__word", wordmarkClassName].filter(Boolean).join(" ")}
      />
    </span>
  );
}
