/**
 * The mockup's festival copy deck. Facts are mirrored from the app that owns
 * them — `meyavatar/src/lib/festival.ts` — because that package is a
 * private app, not an importable library. Keep the two in step.
 *
 * Import-free on purpose: the chat and lockup modules are pulled into the
 * client bundle through this file's consumers.
 */
export const FESTIVAL = {
  name: "MeyAvatar Superhero Festival",
  short: "Superhero Festival",
  start: "2027-01-30T10:00:00+02:00",
  day: "30 JAN 2027",
} as const;

/** Stable epoch (the ISO carries its own offset) — safe on server and client. */
export const FESTIVAL_TARGET = new Date(FESTIVAL.start).getTime();
