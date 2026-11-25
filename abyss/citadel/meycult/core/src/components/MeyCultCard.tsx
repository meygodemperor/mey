import type { ReactNode } from "react";
import { getBrand } from "@meygod/core";
import "../../styles/card.css";

export type MeyCultCardVariant = "glow" | "clarity" | "depth" | "reflect";

export interface MeyCultCardProps {
  children: ReactNode;
  className?: string;
  variant?: MeyCultCardVariant;
  onClick?: () => void;
}

/**
 * MeyCultCard — the cult-styled surface panel. Ported from the abyss
 * obelisk `Card`, renamed to the `Mey` law.
 */
export default function MeyCultCard({
  children,
  className = "",
  variant = "glow",
  onClick,
}: MeyCultCardProps) {
  const v = getBrand("meycult");
  return (
    <div
      className={`meycult-card meycult-card--${variant} ${className}`}
      style={{ ...v.cssVars }}
      data-brand="meycult"
      onClick={onClick}
    >
      {children}
    </div>
  );
}
