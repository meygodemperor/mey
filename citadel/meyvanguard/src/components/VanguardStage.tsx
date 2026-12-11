import { MeyBackground } from "@meymatrix/ui";

/**
 * VanguardStage — the composite stage behind every page: the kit's
 * MeyBackground wash, plus the app's own horizon glow, march
 * hairlines, rally spots, sparse drifting sparks and grain.
 * Viewport-ambient only, pink family in dark, paper wash in light.
 * (The kit confetti layer tiles too dense and rainbow for this
 * register, so the sparks are an app-level CSS layer instead.)
 */
export default function VanguardStage() {
  return (
    <MeyBackground element="abyss">
      <div className="vg-horizon" aria-hidden />
      <div className="vg-march" aria-hidden />
      <div className="vg-spot vg-spot--left" aria-hidden />
      <div className="vg-spot vg-spot--right" aria-hidden />
      <div className="vg-sparks" aria-hidden />
      <div className="vg-grain" aria-hidden />
    </MeyBackground>
  );
}
