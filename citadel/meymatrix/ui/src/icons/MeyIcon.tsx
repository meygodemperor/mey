import type { CSSProperties, ReactNode } from "react";

/**
 * MeyIcon — the kit's general UI icon set: 24px stroke glyphs (lucide-style
 * geometry, hand-drawn paths) for app chrome: nav rails, activity rails,
 * status bars, panels, buttons. Element glyphs stay in MeyGlyph — this set
 * is for functional UI, sized by the caller (16 inline, 24 in rails).
 * Server-safe, no hooks.
 */
export type MeyIconName =
  | "files"
  | "search"
  | "sourceControl"
  | "run"
  | "extensions"
  | "account"
  | "gear"
  | "chevronLeft"
  | "chevronRight"
  | "chevronDown"
  | "x"
  | "plus"
  | "check"
  | "bell"
  | "branch"
  | "sync"
  | "error"
  | "warn"
  | "trash"
  | "split"
  | "folder"
  | "folderOpen"
  | "ellipsis"
  | "layoutLeft"
  | "layoutBottom"
  | "layoutRight"
  | "play"
  | "dot"
  | "sun"
  | "moon"
  | "sunrise"
  | "sunset"
  | "wind"
  | "anchor"
  | "flame"
  | "droplet"
  | "globe"
  | "map"
  | "calendar"
  | "clock"
  | "users"
  | "lightbulb";

const PATHS: Record<MeyIconName, ReactNode> = {
  files: (
    <>
      <path d="M13 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V8.5Z" />
      <path d="M13 3v5.5h5.5" />
      <path d="m9.5 13.5 5.5 5.5M15 13.5 9.5 19" opacity="0.7" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.6-4.6" />
    </>
  ),
  sourceControl: (
    <>
      <path d="M7 4v9" />
      <circle cx="7" cy="4.5" r="2.3" />
      <circle cx="7" cy="19.5" r="2.3" />
      <circle cx="17.5" cy="7" r="2.3" />
      <path d="M7 15.2c4.5-.4 8.2-1.9 8.2-5.8" />
    </>
  ),
  run: <path d="M6.5 4.5v15l13-7.5Z" />,
  play: <path d="M6.5 4.5v15l13-7.5Z" />,
  extensions: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
      <path d="M17 13.5v7M13.5 17h7" opacity="0.75" />
    </>
  ),
  account: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20.5c1.2-3.8 4.1-5.5 7.5-5.5s6.3 1.7 7.5 5.5" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8" />
    </>
  ),
  chevronLeft: <path d="m14.5 5-6.5 7 6.5 7" />,
  chevronRight: <path d="m9.5 5 6.5 7-6.5 7" />,
  chevronDown: <path d="m5 9.5 7 6.5 7-6.5" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  bell: (
    <>
      <path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.4 3H4.6Z" />
      <path d="M10.2 20a1.9 1.9 0 0 0 3.6 0" />
    </>
  ),
  branch: (
    <>
      <path d="M7 4v8" />
      <circle cx="7" cy="4" r="2" />
      <circle cx="7" cy="19" r="2" />
      <circle cx="17" cy="7" r="2" />
      <path d="M7 14.5c4 0 8-1.4 8-5.5" />
    </>
  ),
  sync: (
    <>
      <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
      <path d="M20 4v4.5h-4.5M4 20v-4.5h4.5" />
    </>
  ),
  error: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  warn: (
    <>
      <path d="M12 4 21 19.5H3Z" />
      <path d="M12 10v4.4M12 17.2v.2" />
    </>
  ),
  trash: <path d="M4.5 6h15M9.5 6V4h5v2M6.5 6l1 14h9l1-14M10 10.5v6M14 10.5v6" />,
  split: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <path d="M12 4.5v15" />
    </>
  ),
  folder: (
    <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v9A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18Z" />
  ),
  folderOpen: (
    <>
      <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4.5L12 7.5h7.5a1.5 1.5 0 0 1 1.4 2.1l-1.2 7A1.5 1.5 0 0 1 18.2 18H6.2a1.5 1.5 0 0 1-1.5-1.2Z" />
      <path d="M4.6 10.5h14.6l-1 6.2A1.5 1.5 0 0 1 16.7 18H6.2" opacity="0.7" />
    </>
  ),
  ellipsis: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="2.6" />,
  layoutLeft: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <path d="M9.5 4.5v15" />
      <rect x="4.5" y="5.5" width="4" height="13" fill="currentColor" stroke="none" opacity="0.35" />
    </>
  ),
  layoutBottom: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <path d="M3.5 14h17" />
      <rect x="4.5" y="15" width="15" height="3.5" fill="currentColor" stroke="none" opacity="0.35" />
    </>
  ),
  layoutRight: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <path d="M14.5 4.5v15" />
      <rect x="15.5" y="5.5" width="4" height="13" fill="currentColor" stroke="none" opacity="0.35" />
    </>
  ),
  dot: <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />,
  sunrise: (
    <>
      <path d="M8.5 15.5a3.5 3.5 0 0 1 7 0" />
      <path d="m9.5 9.5 2.5-2.5 2.5 2.5M4 18.5h16M6 21h12" />
      <path d="M12 7V3.5" />
    </>
  ),
  sunset: (
    <>
      <path d="M8.5 15.5a3.5 3.5 0 0 1 7 0" />
      <path d="m9.5 10.5 2.5 2.5 2.5-2.5M4 18.5h16M6 21h12" />
      <path d="M12 7V3.5" />
    </>
  ),
  wind: <path d="M3 8h9a3 3 0 1 0-3-3M2 12h14a3 3 0 1 1-3 3M4 16h6a2.5 2.5 0 1 1-2.5 2.5" />,
  anchor: (
    <>
      <circle cx="12" cy="5" r="2.2" />
      <path d="M12 7.2V20M5 12H2a10 10 0 0 0 20 0h-3" />
    </>
  ),
  flame: (
    <path d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-3-2-5.5-3.6-7.2-.5 1.3-1.5 2.3-2.9 2.7.3-2.8-.8-5.6-3-7.5-.2 3-1.2 4.4-2.2 5.9C5.6 10.6 5.5 12.6 5.5 15A6.5 6.5 0 0 0 12 21.5Z" />
  ),
  droplet: <path d="M12 3.5s6 6.6 6 11a6 6 0 1 1-12 0c0-4.4 6-11 6-11Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5Z" />
    </>
  ),
  map: <path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4ZM9 4v14M15 6v14" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="1.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.5 2" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5c.8-3.2 3-4.8 6-4.8s5.2 1.6 6 4.8" />
      <path d="M16 5.6a3.2 3.2 0 0 1 0 5.9M17.5 14.9c2 .7 3.2 2.1 3.8 4.6" opacity="0.75" />
    </>
  ),
  lightbulb: (
    <path d="M9.5 18.5h5M10.5 21h3M12 3a6 6 0 0 1 3.5 10.8c-.6.4-1 1-1 1.7h-5c0-.7-.4-1.3-1-1.7A6 6 0 0 1 12 3Z" />
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.1 5.1l1.7 1.7M17.2 17.2l1.7 1.7M18.9 5.1l-1.7 1.7M6.8 17.2l-1.7 1.7" />
    </>
  ),
  moon: <path d="M20 13.4A8.3 8.3 0 1 1 10.6 4a6.7 6.7 0 0 0 9.4 9.4Z" />,
};

/** Every icon name, for pickers/docs. */
export const MEY_ICON_NAMES = Object.keys(PATHS) as MeyIconName[];

export interface MeyIconProps {
  name: MeyIconName;
  /** Box size in px. Default 16. */
  size?: number;
  /** Accessible label — when set, the icon is announced (role="img"). */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export function MeyIcon({ name, size = 16, label, className, style }: MeyIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-mey-icon={name}
      className={className}
      style={style}
    >
      {PATHS[name]}
    </svg>
  );
}
