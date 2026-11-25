/** CSS-only Unveil background layers (injected via <style> by LaunchStage).
 * Kept set: glyphs canvas, veil fog, ash flow, breath vignette. The six
 * retired layers live in @meyvoid/core backgrounds for future reuse. */
export const BG_STYLES = `
.mey-veil{position:absolute;inset:auto 0 0 0;height:44vh;filter:blur(60px);pointer-events:none}
.mey-veil i{position:absolute;width:55vw;height:22vh;border-radius:50%;background:radial-gradient(closest-side,rgba(255,230,0,.16),transparent 70%)}
.mey-veil i:nth-child(2){background:radial-gradient(closest-side,rgba(255,230,0,.18),transparent 70%);animation:mey-veil-drift 38s ease-in-out infinite alternate}
@keyframes mey-veil-drift{from{transform:translateX(-8vw)}to{transform:translateX(8vw)}}
.mey-breath{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 180px 60px rgba(0,0,0,.75);animation:mey-breath 7s ease-in-out infinite}
@keyframes mey-breath{50%{box-shadow:inset 0 0 240px 90px rgba(0,0,0,.9)}}
@media (prefers-reduced-motion:reduce){.mey-veil i:nth-child(2),.mey-breath{animation:none}}
`
