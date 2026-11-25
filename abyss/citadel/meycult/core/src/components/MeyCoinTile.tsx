import { MeyEye } from "@meygod/core";
import type { MeyEyeBrand } from "@meygod/core";
import MeyCryptoName from "./MeyCryptoName";

export interface MeyCoinTileProps {
  /** Coin crypto name, e.g. "MeyAir". */
  crypto: string;
  /** Owning cult name — used for the eye's aria label. */
  name: string;
  color: string;
  eye: MeyEyeBrand;
  amount: number;
  /** Value of the holding, in USDC. */
  usdc: number;
  /** 24h change as a signed ratio (e.g. 0.066). */
  change?: number;
  className?: string;
}

/**
 * MeyCoinTile — a cult-coin holding. The coin's eye, its lockup, the amount,
 * the USDC value and the 24h move, on a panel tinted to the cult. Used by the
 * Treasury holdings grid.
 */
export default function MeyCoinTile({
  crypto,
  name,
  color,
  eye,
  amount,
  usdc,
  change,
  className = "",
}: MeyCoinTileProps) {
  const up = (change ?? 0) >= 0;
  return (
    <div
      className={`relative overflow-hidden rounded-xl border p-4 ${className}`}
      style={{
        borderColor: `${color}40`,
        background: `linear-gradient(160deg, ${color}14 0%, rgba(0,0,0,0.34) 60%)`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="block h-8 w-8 shrink-0">
          <MeyEye brand={eye} fluid accent={color} glow={color} label={`${name} eye`} />
        </span>
        {typeof change === "number" && (
          <span
            className="font-mono text-[11px]"
            style={{ color: up ? "var(--color-success)" : "var(--color-danger)" }}
          >
            {up ? "▲" : "▼"} {Math.abs(change * 100).toFixed(1)}%
          </span>
        )}
      </div>

      <p className="mt-3 text-sm">
        <MeyCryptoName crypto={crypto} color={color} />
      </p>
      <p className="mt-1 text-2xl text-white" style={{ fontFamily: "var(--font-mono)" }}>
        {amount.toLocaleString()}
      </p>
      <p className="mt-0.5 text-[11px] text-text-muted">
        ≈ {usdc.toLocaleString(undefined, { maximumFractionDigits: 0 })} USDC
      </p>
    </div>
  );
}
