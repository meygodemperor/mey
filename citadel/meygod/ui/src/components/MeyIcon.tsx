import type { SVGProps } from "react";
import { cn } from "../cn";
import type { MeyBaseProps } from "../types";

/**
 * Tier-1 Mey icon set — hand-drawn on a 24px grid, `currentColor`, 2px stroke.
 *
 * Tier 0 = brand marks (`MeyEye`, lockups). Tier 1 = these generic glyphs.
 * Tier 2 = optional `lucide-react` in apps. Primitives only ever use Tier 0/1.
 */
export const MEY_ICON_NAMES = [
  "check",
  "close",
  "chevron-down",
  "chevron-right",
  "chevron-left",
  "arrow-right",
  "menu",
  "search",
  "sliders",
  "plus",
  "minus",
  "alert",
  "info",
  "external",
  "copy",
  "sun",
  "moon",
  "eye",
  "lock",
  "user",
] as const;

export type MeyIconName = (typeof MEY_ICON_NAMES)[number];

const PATHS: Record<MeyIconName, string> = {
  check: "M4 12.5l5 5L20 6.5",
  close: "M6 6l12 12M18 6L6 18",
  "chevron-down": "M6 9l6 6 6-6",
  "chevron-right": "M9 6l6 6-6 6",
  "chevron-left": "M15 6l-6 6 6 6",
  "arrow-right": "M4 12h15M13 6l6 6-6 6",
  menu: "M4 7h16M4 12h16M4 17h16",
  search: "M11 4a7 7 0 105 12 7 7 0 00-5-12zM20 20l-3.5-3.5",
  sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M15 4v6M7 14v6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  alert: "M12 3l9 16H3l9-16zM12 10v4M12 17.5v.5",
  info: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 7.5v.5",
  external: "M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5",
  copy: "M9 9h10v10H9zM5 15V5h10",
  sun: "M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
  moon: "M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
  user: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 20a8 8 0 0116 0",
};

export interface MeyIconProps extends Omit<SVGProps<SVGSVGElement>, "name">, MeyBaseProps {
  name: MeyIconName;
  /** Size in px (or any CSS length). Default 20. */
  size?: number | string;
}

/** MeyIcon — the Tier-1 generic icon renderer. */
export function MeyIcon({ name, brand, size = 20, className, style, ...props }: MeyIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      data-mey-icon={name}
      data-mey-brand={brand ?? undefined}
      className={cn("mey-icon shrink-0", className)}
      style={style}
      {...props}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
