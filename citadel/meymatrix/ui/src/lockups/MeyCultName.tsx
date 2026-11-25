export interface MeyCultNameProps {
  /** Full cult name, e.g. "MeyIlluminati". Leading "Mey" splits automatically. */
  name: string;
  /** Eye color for the suffix. */
  color: string;
  /**
   * Suffix face override. Defaults to the cult font — except MeyGod, whose
   * GOD always renders in Ruthless Wreckin (the god face).
   */
  suffixFont?: string;
  className?: string;
}

/**
 * MeyCultName — the cult title lockup. `Mey` in theme ink Chakra Petch,
 * the rest in the cult's eye color and cult font. MeyGod alone wears the
 * ruthless god face for GOD.
 */
export function MeyCultName({ name, color, suffixFont, className }: MeyCultNameProps) {
  const raw = name.startsWith("Mey") ? name.slice(3) : name;
  // MeyGOD keeps full caps; every other cult renders its canon casing.
  const suffix = name === "MeyGod" ? raw.toUpperCase() : raw;
  const face = suffixFont ?? (name === "MeyGod" ? "var(--font-god)" : "var(--font-cult)");
  return (
    <span
      className={className}
      style={{ fontFamily: "var(--font-logo)", fontWeight: 700, textTransform: "none" }}
    >
      <span style={{ color: "var(--foreground, #ffffff)" }}>Mey</span>
      <span style={{ color, fontFamily: face }}>{suffix}</span>
    </span>
  );
}
