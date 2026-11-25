import { GRADIENTS, GLOW } from "../tokens";

export interface MeyLaunchButtonProps {
  label?: string;
  href?: string;
  className?: string;
  small?: boolean;
}

/**
 * MeyLaunchButton — the gradient-bordered launch CTA. Ported from the abyss
 * obelisk, renamed to the `Mey` law. Points at Early Access registration.
 */
export default function MeyLaunchButton({
  label = "Launch",
  href = "/occult/initiate",
  className = "",
  small,
}: MeyLaunchButtonProps) {
  return (
    <span
      className={`inline-block rounded-lg p-[2px] hover:scale-[1.02] transition-all ${className}`}
      style={{ background: GRADIENTS.launch }}
    >
      <a
        href={href}
        className={`block font-bold tracking-wider rounded-[6px] hover:opacity-90 transition-all whitespace-nowrap ${small ? "px-3 py-1.5 text-[10px]" : "px-8 py-2.5 text-sm"}`}
        style={{
          background: GRADIENTS.launchBody,
          color: "#ffffff",
          boxShadow: GLOW.text,
        }}
      >
        <span style={{ fontFamily: "var(--font-logo)", fontWeight: 700 }}>
          {label}{" "}
        </span>
        <span className="brand-mey" style={{ textTransform: "none", color: "#ffffff" }}>
          Mey
        </span>
        <span className="brand-cult" style={{ fontWeight: 700 }}>
          Cult
        </span>
      </a>
    </span>
  );
}
