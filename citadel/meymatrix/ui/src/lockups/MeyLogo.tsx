import type { ReactNode } from "react";
import { MEYCULT_BRAND } from "../meycult/brand";
import { MeyEye } from "../eye/MeyEye";

export interface MeyLogoProps {
  size?: number;
  className?: string;
  /** When set, the lockup links out; otherwise it renders as a <span>. */
  href?: string;
  tagline?: string;
  /** Product lockup — replaces the tagline line when set. */
  product?: ReactNode;
}

/**
 * MeyLogo — agency emblem + MeyCult lockup + tagline. Ported from the abyss
 * obelisk, renamed to the `Mey` law.
 */
export function MeyLogo({
  size = 24,
  className,
  href,
  tagline = MEYCULT_BRAND.tagline,
  product,
}: MeyLogoProps) {
  const inner = (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`.trim()}>
      <MeyEye element="fire" size={size} emblem crop />
      <span className="inline-flex flex-col leading-none">
        <span style={{ fontFamily: "var(--font-logo)", fontWeight: 700 }}>
          <span className="brand-mey">{MEYCULT_BRAND.first}</span>
          <span className="brand-cult">{MEYCULT_BRAND.second}</span>
        </span>
        <span
          className="text-text-muted"
          style={{ fontFamily: "var(--font-logo)", fontSize: "0.6em" }}
        >
          {product ?? tagline}
        </span>
      </span>
    </span>
  );
  if (href) {
    return (
      <a href={href} aria-label="MeyCult home">
        {inner}
      </a>
    );
  }
  return <span aria-label="MeyCult home">{inner}</span>;
}
