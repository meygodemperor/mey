export interface MeyCryptoNameProps {
  /** Full crypto name, e.g. "MeyAgency". Leading "Mey" splits automatically. */
  crypto: string;
  /** Eye color for the suffix. */
  color: string;
  className?: string;
}

/**
 * MeyCryptoName — the currency lockup. Full `Mey` in theme ink Chakra
 * Petch, then the element name with a capital first letter in the crypto's
 * eye color and the cult font: MeyWater, MeyEarth, MeyAgency, …
 * Caller owns sizing.
 */
export function MeyCryptoName({ crypto, color, className }: MeyCryptoNameProps) {
  const raw = crypto.startsWith("Mey") ? crypto.slice(3) : crypto;
  const element = raw.charAt(0).toUpperCase() + raw.slice(1);
  return (
    <span
      className={className}
      style={{ fontFamily: "var(--font-logo)", fontWeight: 700, textTransform: "none" }}
    >
      <span style={{ color: "var(--foreground, #ffffff)" }}>Mey</span>
      <span style={{ color, fontFamily: "var(--font-cult)" }}>{element}</span>
    </span>
  );
}
