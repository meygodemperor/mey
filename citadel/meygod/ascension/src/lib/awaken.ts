import {
  formatTeaserDayLabel,
  formatTeaserLocalLabel,
  parseTeaserTarget,
} from "@meygod/core";

/** The Awaken launch — single source of truth for both awaken routes. */
export const AWAKEN_TZ = "Africa/Johannesburg";

/** Sun 4 Oct 2026, 16:00 SAST (UTC+2, no DST). */
export const AWAKEN_DEFAULT_ISO = "2026-10-04T16:00:00+02:00";

/** Previews override via NEXT_PUBLIC_MEYGOD_AWAKEN_DATE; otherwise the ISO above. */
export const AWAKEN_AT = parseTeaserTarget(
  AWAKEN_DEFAULT_ISO,
  process.env.NEXT_PUBLIC_MEYGOD_AWAKEN_DATE
);

export const AWAKEN_DAY_LABEL = formatTeaserDayLabel(AWAKEN_AT, AWAKEN_TZ);
export const AWAKEN_LOCAL_LABEL = formatTeaserLocalLabel(AWAKEN_AT);
