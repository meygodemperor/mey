/** CSS for the shared ambient layers (injected via <style> by hosts).
 * Accent color is themable: set `--mey-fx` (rgb triplet) + `--mey-fx-hi`
 * (highlight) on a wrapper. Defaults = cult yellow.
 */
export const VOID_BG_STYLES = `
.mey-lantern-veil{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle 220px at var(--mx,50%) var(--my,40%),transparent 0%,rgba(2,4,8,.55) 60%,rgba(2,4,8,.88) 100%)}
@property --mey-dial{syntax:'<angle>';inherits:false;initial-value:0deg}
.mey-dial{position:absolute;inset:-20%;pointer-events:none;background:conic-gradient(from var(--mey-dial) at 50% 45%,transparent 0deg 300deg,rgba(var(--mey-fx,255,230,0),.18) 335deg,var(--mey-fx-hi,#FFF9DB) 352deg,rgba(var(--mey-fx,255,230,0),.18) 358deg,transparent 360deg);-webkit-mask-image:radial-gradient(42% 42% at 50% 45%,#000 30%,transparent 68%);mask-image:radial-gradient(42% 42% at 50% 45%,#000 30%,transparent 68%);mix-blend-mode:screen;opacity:.7;animation:mey-dial-spin 24s linear infinite}
@keyframes mey-dial-spin{to{--mey-dial:360deg}}
.mey-stencil-grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(to right,rgba(var(--mey-fx,255,230,0),.07) 1px,transparent 1px),linear-gradient(to bottom,rgba(var(--mey-fx,255,230,0),.07) 1px,transparent 1px);background-size:44px 44px;-webkit-mask-image:radial-gradient(ellipse 70% 60% at 50% 0%,#000 40%,transparent 100%);mask-image:radial-gradient(ellipse 70% 60% at 50% 0%,#000 40%,transparent 100%)}
.mey-scan{position:absolute;inset-inline:0;height:6rem;pointer-events:none;background:linear-gradient(to bottom,transparent,rgba(var(--mey-fx,255,230,0),.10),transparent);animation:mey-scan 9s linear infinite alternate;opacity:.5}
@keyframes mey-scan{from{transform:translateY(-20vh)}to{transform:translateY(120vh)}}
.mey-grain{position:absolute;inset:-5%;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 250 250' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");background-size:180px 180px;opacity:.05;mix-blend-mode:overlay;animation:mey-grain-shift .9s steps(4) infinite}
@keyframes mey-grain-shift{0%,100%{transform:translate(0,0)}25%{transform:translate(-2%,1%)}50%{transform:translate(1%,-2%)}75%{transform:translate(2%,1%)}}
.mey-bg-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
@media (prefers-reduced-motion:reduce){.mey-dial,.mey-scan,.mey-grain{animation:none}}
`
