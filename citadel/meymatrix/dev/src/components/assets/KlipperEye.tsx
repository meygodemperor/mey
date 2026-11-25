import { MeyEye } from "@meymatrix/ui";

export interface KlipperEyeProps {
  size?: number;
  fluid?: boolean;
  glow?: boolean;
  /** Static mark (no follow/blink) — the printable default. */
  emblem?: boolean;
  className?: string;
}

/**
 * KlipperEye — the KlipperKiller sigil. The `style` element's MeyEye: purple
 * scissors, red comb, yellow eye, dark pupil, cropped to its tight box.
 */
export default function KlipperEye({ size = 222, fluid = false, glow = true, emblem = false, className }: KlipperEyeProps) {
  return (
    <MeyEye
      element="style"
      crop
      emblem={emblem}
      accent="#6610f2"
      partFills={{ scissors: "#6610f2", comb: "#ff2d4b" }}
      eyeFill="#ffc300"
      glow={glow ? "#6610f2" : false}
      size={size}
      fluid={fluid}
      className={className}
      label="KlipperKiller eye"
    />
  );
}
