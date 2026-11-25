/**
 * Read eye defaults — the starting setup until the config backend lands.
 * The UI reads this; the backend pass will swap it for stored config.
 * Books are personal, so the list starts empty — the user adds their own.
 */
export const READ_DEFAULTS = {
  targetUnit: "pages",
  targetAmount: "20",
  books: [],
} as const;

/** Units a read target takes. */
export const READ_UNITS = ["pages", "min", "hr", "chapters", "books"] as const;

export type MeyReadUnit = (typeof READ_UNITS)[number];

/**
 * Display an amount against a unit — `20 pages`, `60 min`. Singular when
 * the amount is exactly 1 and the unit pluralizes with a trailing `s`.
 */
export function formatReadAmount(amount: string, unit: MeyReadUnit): string {
  const word = amount.trim() === "1" && unit.endsWith("s") ? unit.slice(0, -1) : unit;
  return `${amount} ${word}`.trim();
}

/** Display form — "the name of the wind" → "The Name Of The Wind". Values stay raw. */
export function formatBookName(name: string): string {
  return name
    .toLowerCase()
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}
