/**
 * Angel-number recognition — shared MeyVoid library.
 *
 * A cell is angelic when:
 *  - it is a single digit inside an adjacent run of equals ([4,4,4,4],
 *    [4,4,1,1] pairs), or
 *  - its value is itself a repdigit (00, 11, 55, 777 — glows solo or in
 *    runs; 0 counts because it displays as "00").
 * Multi-digit non-repdigits never count, even adjacently ([53,53] stays dark).
 * Pure, no dependencies.
 */

export type AngelKind = "none" | "pair" | "full";

function isRepdigit(n: number): boolean {
  if (!Number.isInteger(n) || n < 0) return false;
  if (n === 0) return true; // displays as "00"
  const s = String(n);
  return s.length >= 2 && s.split("").every((c) => c === s[0]);
}

function isSingle(n: number): boolean {
  return Number.isInteger(n) && n >= 0 && n <= 9;
}

/** Per-cell mask: true where the cell is angelic. */
export function angelRuns(values: number[]): boolean[] {
  return values.map((v, i) => {
    if (!isSingle(v) && !isRepdigit(v)) return false;
    if (isRepdigit(v)) return true;
    // single digit: needs an equal neighbor
    const left = i > 0 && values[i - 1] === v;
    const right = i + 1 < values.length && values[i + 1] === v;
    return left || right;
  });
}

/** Overall kind: full = every cell angelic, pair = any run, else none. */
export function angelKind(values: number[]): AngelKind {
  const mask = angelRuns(values);
  if (mask.length > 0 && mask.every(Boolean)) return "full";
  return mask.some(Boolean) ? "pair" : "none";
}

/** Repdigit check for single numbers (11, 222, 1111, …). */
export function isAngelNumber(n: number): boolean {
  return isRepdigit(n);
}
