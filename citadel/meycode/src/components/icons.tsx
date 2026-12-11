import type { ReactNode } from "react";

/** Hand-drawn 24px stroke icons for the editor chrome (app-local glyphs;
 * the kit compositions around them are what round 7 is proving). */

function Svg({ children, size = 24 }: { children: ReactNode; size?: number }) {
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
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconFiles = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <path d="M13 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V8.5Z" />
    <path d="M13 3v5.5h5.5" />
    <path d="m9.5 13.5 5.5 5.5M15 13.5 9.5 19" opacity="0.7" />
  </Svg>
);

export const IconSearch = ({ size = 24 }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20.5 20.5-4.6-4.6" />
  </Svg>
);

export const IconSourceControl = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <path d="M7 4v9" />
    <circle cx="7" cy="4.5" r="2.3" />
    <circle cx="7" cy="19.5" r="2.3" />
    <circle cx="17.5" cy="7" r="2.3" />
    <path d="M7 15.2c4.5-.4 8.2-1.9 8.2-5.8" />
  </Svg>
);

export const IconRun = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <path d="M6.5 4.5v15l13-7.5Z" />
  </Svg>
);

export const IconExtensions = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    <path d="M17 13.5v7M13.5 17h7" opacity="0.75" />
  </Svg>
);

export const IconAccount = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20.5c1.2-3.8 4.1-5.5 7.5-5.5s6.3 1.7 7.5 5.5" />
  </Svg>
);

export const IconGear = ({ size = 24 }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8" />
  </Svg>
);

export const IconChevronLeft = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="m14.5 5-6.5 7 6.5 7" />
  </Svg>
);

export const IconChevronRight = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="m9.5 5 6.5 7-6.5 7" />
  </Svg>
);

export const IconChevronDown = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="m5 9.5 7 6.5 7-6.5" />
  </Svg>
);

export const IconBell = ({ size = 14 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.4 3H4.6Z" />
    <path d="M10.2 20a1.9 1.9 0 0 0 3.6 0" />
  </Svg>
);

export const IconBranch = ({ size = 14 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M7 4v8" />
    <circle cx="7" cy="4" r="2" />
    <circle cx="7" cy="19" r="2" />
    <circle cx="17" cy="7" r="2" />
    <path d="M7 14.5c4 0 8-1.4 8-5.5" />
  </Svg>
);

export const IconSync = ({ size = 14 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
    <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
    <path d="M20 4v4.5h-4.5M4 20v-4.5h4.5" />
  </Svg>
);

export const IconError = ({ size = 13 }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m9 9 6 6M15 9l-6 6" />
  </Svg>
);

export const IconWarn = ({ size = 13 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M12 4 21 19.5H3Z" />
    <path d="M12 10v4.4M12 17.2v.2" />
  </Svg>
);

export const IconCheck = ({ size = 14 }: { size?: number }) => (
  <Svg size={size}>
    <path d="m4.5 12.5 5 5 10-11" />
  </Svg>
);

export const IconTrash = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M4.5 6h15M9.5 6V4h5v2M6.5 6l1 14h9l1-14M10 10.5v6M14 10.5v6" />
  </Svg>
);

export const IconPlus = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const IconSplit = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
    <path d="M12 4.5v15" />
  </Svg>
);

/** Layout-control glyphs: a window frame with the named region filled. */
export function IconLayout({
  region,
  size = 16,
}: {
  region: "left" | "bottom" | "right";
  size?: number;
}) {
  const filled =
    region === "left"
      ? { x: 4, y: 5, w: 5, h: 14 }
      : region === "right"
        ? { x: 15, y: 5, w: 5, h: 14 }
        : { x: 4, y: 14, w: 16, h: 5 };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <rect
        x={filled.x}
        y={filled.y}
        width={filled.w}
        height={filled.h}
        fill="currentColor"
        stroke="none"
        opacity="0.85"
      />
    </svg>
  );
}

export const IconX = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);

export const IconFolder = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#7d9cc4"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v9A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18Z" fill="#7d9cc4" fillOpacity="0.25" />
  </svg>
);

export const IconEllipsis = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="2.6" />
  </Svg>
);
