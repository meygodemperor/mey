/**
 * The festival facts the stage wears. Mirrors
 * `meyavatar/src/lib/festival.ts`; the stage is an appliance and must not
 * depend on the app, so the canon is copied here. Keep the two in step.
 */
export const FESTIVAL = {
  name: "MeyAvatar Superhero Festival",
  short: "Superhero Festival",
  start: "2027-01-30T10:00:00+02:00",
  day: "30 JAN 2027",
} as const;

/** Stable epoch — the ISO carries its own offset, so this is timezone-proof. */
export const FESTIVAL_TARGET = new Date(FESTIVAL.start).getTime();
