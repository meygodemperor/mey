import type { ReactNode } from "react";
import { MEYCULT_BRAND } from "../brand";
import MeySigil from "./MeySigil";

interface LinkComponentProps {
  href: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export interface MeyLogoProps {
  size?: number;
  className?: string;
  href?: string;
  tagline?: string;
  /** Product lockup — replaces the tagline line when set. */
  product?: ReactNode;
  /** Injectable link — host passes next/link (web) or react-router Link (app). Defaults to <a>. */
  Link?: (props: LinkComponentProps) => ReactNode;
}

/**
 * MeyLogo — sigil + MeyCult lockup + tagline. Ported from the abyss obelisk,
 * renamed to the `Mey` law.
 */
export default function MeyLogo({
  size = 24,
  className,
  href = "/",
  tagline = MEYCULT_BRAND.tagline,
  product,
  Link,
}: MeyLogoProps) {
  const inner = (
    <span
      className={`inline-flex items-center gap-2 ${className ?? ""}`}
    >
      <MeySigil size={size} />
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
  if (Link) return <Link href={href} ariaLabel="MeyCult home">{inner}</Link>;
  return (
    <a href={href} aria-label="MeyCult home">
      {inner}
    </a>
  );
}
