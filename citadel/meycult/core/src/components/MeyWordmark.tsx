import { GLOW } from "../tokens";

export interface MeyWordmarkProps {
  className?: string;
}

/**
 * MeyWordmark — the MeyCult lockup. `Mey` in the logo face, `Cult` in the
 * cult face with the cult glow. Caller owns sizing.
 */
export default function MeyWordmark({ className }: MeyWordmarkProps) {
  return (
    <span
      className={className}
      style={{ fontFamily: "var(--font-logo)", fontWeight: 700 }}
    >
      <span className="brand-mey" style={{ textShadow: GLOW.brandMey }}>
        Mey
      </span>
      <span className="brand-cult" style={{ textShadow: GLOW.brandCult }}>
        Cult
      </span>
    </span>
  );
}
