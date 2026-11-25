import type { Metadata } from "next";
import Link from "next/link";
import BrandName from "@/components/BrandName";
import { GlowCard } from "@/components/ui/GlowCard";
import { StoneButton } from "@/components/ui/StoneButton";
import { Calculator, MapPin, ShieldCheck, Printer, TrendingUp, Layers, Zap } from "lucide-react";

export const metadata: Metadata = {
  title: "MeyFoundry — Detailed Pitch",
  description: "Detailed pitch — Cape Town pricing, cost math, markets, Temu breakdown, 3-year runway. Private.",
  robots: { index: false, follow: false },
};

export default function DetailsPage() {
  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/60 border-b border-white/10">
        <div className="max-w-[1200px] mx-auto flex h-[64px] items-center justify-between px-6">
          <Link href="/pitch" className="flex items-center gap-2">
            <BrandName size="text-2xl" />
            <span className="hidden sm:inline text-[10px] tracking-[0.18em] text-text-muted ml-2 uppercase font-mono">Detailed pitch</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/pitch" className="text-xs tracking-wider uppercase text-text-muted hover:text-text transition-colors">← Back to pitch</Link>
            <StoneButton href="/pitch#contact" className="!py-2 !px-5 !text-[11px]">Let&apos;s Talk</StoneButton>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-6 py-12">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="ui-label text-text-muted mb-3">Private — detailed pitch</div>
          <h1 className="font-heading text-3xl md:text-4xl uppercase tracking-widest mb-3">Detailed pitch</h1>
          <p className="text-text-muted leading-relaxed">Full ZAR math, resellers, tariffs, markets & Temu — for after you&apos;ve seen the glance pitch at <Link href="/pitch" className="text-white underline decoration-white/20">/pitch</Link>. Not linked from the client site at <Link href="/" className="text-white underline decoration-white/20">/</Link>.</p>
          <div className="h-1 w-24 mx-auto mt-6 rounded-full" style={{ background: "var(--gradient-rainbow)" }} />
        </div>

        <div className="grid gap-8">
          {/* PRODUCTS */}
          <section id="products" className="scroll-mt-24">
            <h2 className="section-title !text-left">Products</h2>
            <GlowCard className="!p-0 overflow-hidden">
              <div className="p-6">
                <p className="text-sm text-text-muted leading-relaxed mb-4">Proven odds I already use — batch-printed. Fill a plate: 12 ashtrays (80g) or 20 spinners (35g). STL→GLB neon PLA renders on the glance pages use the same spectrum.</p>
                <div className="overflow-x-auto">
                  <table className="table-glass">
                    <thead><tr><th>Product</th><th>Material</th><th>Grams</th><th>Filament</th><th>Sell</th><th>Notes</th></tr></thead>
                    <tbody>
                      <tr><td>Ashtray</td><td>PETG/ASA</td><td>80g</td><td>R25.60 @ R320/kg</td><td>R220-300</td><td>Enclosed P1S, heat-safe car</td></tr>
                      <tr><td>Fidget spinner</td><td>PLA</td><td>35g</td><td>R11.20</td><td>R65-85</td><td>20 per plate, add bearings</td></tr>
                      <tr><td>Flexi mini</td><td>PLA</td><td>15g</td><td>R4.80</td><td>R25</td><td>PrintWorx3D Benoni anchor</td></tr>
                      <tr><td>Small dragon</td><td>PLA</td><td>45g</td><td>R14.40</td><td>R80</td><td>Large dragon R130, Egg 4-pack R170</td></tr>
                      <tr><td>Organizer/planter</td><td>PLA/PETG</td><td>120g</td><td>R38.40</td><td>R150-350</td><td>Gridfinity/hooks</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </GlowCard>
          </section>

          {/* MARKETS */}
          <section id="markets" className="scroll-mt-24">
            <h2 className="section-title !text-left">Markets — including beaches</h2>
            <GlowCard>
              <p className="text-sm text-text-muted leading-relaxed mb-4">Free listing vs courier R120 eating margin. Quote: “Most operators recoup cost in 3-6 months in a well-chosen niche.” — 3D Printing Store SA</p>
              <div className="grid md:grid-cols-2 gap-6 text-sm">
                <div>
                  <div className="font-medium mb-2">Where we sell</div>
                  <ul className="space-y-1 text-text-muted">
                    <li>• Oranjezicht City Farm, Milnerton, Blue Bird Garage, Neighbourgoods</li>
                    <li>• Beaches/promenades — Sea Point, Camps Bay, Muizenberg, Blouberg</li>
                    <li>• Facebook Marketplace CPT + Groups + MakerHub.co.za — free, collection; list physical items not “service”</li>
                    <li>• Pop-ups — hardware stores, maker events, school fairs; sample drop-offs</li>
                  </ul>
                </div>
                <div>
                  <div className="font-medium mb-2">Cape Town craft loop (margin)</div>
                  <ul className="space-y-1 font-mono text-xs">
                    <li className="flex justify-between p-2 rounded bg-white/5 border border-white/10"><span>Friends & word-of-mouth</span><span className="text-text-muted">R0 • 10 samples → 10 orders</span></li>
                    <li className="flex justify-between p-2 rounded bg-white/5 border border-white/10"><span>Market / beach table</span><span className="text-text-muted">R80 sale = R80 kept</span></li>
                    <li className="flex justify-between p-2 rounded bg-white/5 border border-white/10 opacity-70"><span>Etsy (if used)</span><span className="text-text-muted">R80 → ~R70 after 12%+ship</span></li>
                    <li className="flex justify-between p-2 rounded bg-white/5 border border-white/10 opacity-70"><span>Courier</span><span className="text-text-muted">+R120 &lt;R1k — bundle</span></li>
                  </ul>
                </div>
              </div>
              <p className="text-xs font-mono text-text-muted mt-4">Booth R30-100 split over 15-25 sales = profitable same day.</p>
            </GlowCard>
          </section>

          {/* TEMU */}
          <section id="temu" className="scroll-mt-24">
            <h2 className="section-title !text-left">Temu breakdown — ZA</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <GlowCard>
                <div className="ui-label text-text-muted mb-2">Temu / China import</div>
                <ul className="space-y-2 text-sm text-text-muted">
                  <li>• R70 mini dragon, 30-40% smaller than photo, thin walls, pirated file</li>
                  <li>• 8-22 days + 38% tax (20% duty + 15% VAT) unless “Local Warehouse” label</li>
                  <li>• Local Warehouse: free if &gt;R650/seller else R75, still generic</li>
                  <li>• No colour/size, stuck joints, no one to call</li>
                </ul>
              </GlowCard>
              <GlowCard className="relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.06]" style={{ background: "var(--gradient-rainbow)" }} />
                <div className="relative">
                  <div className="ui-label mb-2" style={{ color: "#ffcc02" }}>MeyFoundry CPT</div>
                  <ul className="space-y-2 text-sm">
                    <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-[#4cd964] mt-0.5" />Full-scale, ±0.02mm, inspected</li>
                    <li className="flex gap-2"><Printer className="h-4 w-4 text-[#ff2d92] mt-0.5" />12 PLAs, preview before print</li>
                    <li className="flex gap-2"><MapPin className="h-4 w-4 text-[#5ac8fa] mt-0.5" />CPT 2-4 days / collection, no duty</li>
                  </ul>
                </div>
              </GlowCard>
            </div>
          </section>

          {/* HOW */}
          <section id="how" className="scroll-mt-24">
            <h2 className="section-title !text-left">How we run it</h2>
            <GlowCard>
              <ol className="grid md:grid-cols-3 gap-6 text-sm">
                <li><strong className="text-text">1. Bring idea</strong> — WhatsApp photo/logo/broken clip. Advise PLA vs PETG/ASA for hot car.</li>
                <li><strong className="text-text">2. Approve preview</strong> — sliced render in chosen neon, then print. Custom is the moat.</li>
                <li><strong className="text-text">3. Scale</strong> — UPS vs load-shedding, batch plates, market tables & collections.</li>
              </ol>
            </GlowCard>
          </section>

          {/* DEAL */}
          <section id="deal" className="scroll-mt-24">
            <h2 className="section-title !text-left">The deal — 50/50</h2>
            <GlowCard className="!p-0 overflow-hidden">
              <div className="h-1 w-full" style={{ background: "var(--gradient-rainbow)" }} />
              <div className="p-6">
                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="ui-label text-text-muted mb-1">You put in</div>
                    <div className="text-sm font-medium">Bambu P1S Combo ±R15 836 once</div>
                    <div className="text-xs text-text-muted">Enclosed 256³ + AMS 4-colour. Local: GeeWiz R15 836 in stock (JHB/PTA same-day, CPT next-day), 3D Printing Store R14 999 when in stock, 220V SA warranty. After that you decide.</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="ui-label text-text-muted mb-1">I put in</div>
                    <div className="text-sm font-medium">Design + print + finish + sell</div>
                    <div className="text-xs text-text-muted">10 hr/wk start, MeyGOD odds batching, markets/beaches, online.</div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-black/40 border border-white/10">
                  <div className="ui-label text-text-muted mb-2">Example math — ashtray R150</div>
                  <div className="text-sm font-mono">R150 − R26 filament (80g @ R320) − R3 krag (2.5hr @ R1.20) − R7 pack − R18 fees/ship ≈ <strong className="text-white">R96 wins → R48 each</strong></div>
                  <div className="text-xs font-mono text-text-muted mt-2">Spinner R80 → ~R40 wins → R20 each • Bundle 3 for R200 → better vs courier R120.</div>
                </div>
              </div>
            </GlowCard>
          </section>

          {/* ROADMAP */}
          <section id="roadmap" className="scroll-mt-24">
            <h2 className="section-title !text-left">3 years before retirement</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <GlowCard><div className="ui-label text-text-muted mb-2">Year 1 — Learn & test</div><p className="text-sm text-text-muted leading-relaxed">10 hr/wk, 1 printer, one niche. 50 orders, find R220-350 product. Friends → markets → FB.</p><div className="text-xs font-mono text-text-muted mt-2">Invested R15 836 + ~R3k • Target R2k-5k/mo</div></GlowCard>
              <GlowCard><div className="ui-label text-text-muted mb-2">Year 2 — Establish</div><p className="text-sm text-text-muted leading-relaxed">Add 2nd printer at 80% util, lock supplier, reviews. R5k-15k/mo.</p><div className="text-xs font-mono text-text-muted mt-2">Y2 profit funds printer #2</div></GlowCard>
              <GlowCard><div className="ui-label text-text-muted mb-2">Year 3 — Optimize</div><p className="text-sm text-text-muted leading-relaxed">Prove R10k-25k/mo part-time before retirement. Decide B2B R500-1500/hr.</p><div className="text-xs font-mono text-text-muted mt-2">Proof before pension</div></GlowCard>
            </div>
          </section>

          {/* NUMBERS */}
          <section id="numbers" className="scroll-mt-24">
            <h2 className="section-title !text-left flex items-center gap-2"><Calculator className="h-5 w-5 text-text-muted" /> Numbers in Rand — full math</h2>
            <div className="grid md:grid-cols-3 gap-6 mb-6">
              <GlowCard className="text-center"><div className="ui-label text-text-muted mb-1">Filament</div><div className="text-2xl font-mono">R320<span className="text-sm text-text-muted">/kg PLA/PETG</span></div><div className="text-xs text-text-muted">R0.32/g • Bambu refill R469, TPU R450</div></GlowCard>
              <GlowCard className="text-center"><div className="ui-label text-text-muted mb-1">Krag — CoCT Domestic</div><div className="text-2xl font-mono">R4.14<span className="text-sm text-text-muted">/kWh</span></div><div className="text-xs text-text-muted">~R1/hr • Home User R3.56 to 600kWh + R424/mo</div></GlowCard>
              <GlowCard className="text-center"><div className="ui-label text-text-muted mb-1">Service rate</div><div className="text-2xl font-mono">R100<span className="text-sm text-text-muted">/hr</span></div><div className="text-xs text-text-muted">R50-180/hr • R3.50-6/g all-in</div></GlowCard>
            </div>
            <GlowCard className="!p-0 overflow-hidden">
              <div className="p-6 border-b border-white/10">
                <div className="ui-label text-text-muted mb-3">True cost → price → 50/50 (35g spinner, 1.5hr)</div>
                <div className="grid md:grid-cols-5 gap-4 text-sm font-mono">
                  <div><div className="text-text-muted text-xs uppercase tracking-widest">Filament</div><div>R11.20</div><div className="text-xs text-text-muted">35g @ R0.32</div></div>
                  <div><div className="text-text-muted text-xs uppercase tracking-widest">Krag + wear</div><div>R5.50</div><div className="text-xs text-text-muted">1.5hr + depreci</div></div>
                  <div><div className="text-text-muted text-xs uppercase tracking-widest">Pack + labour</div><div>R22.00</div><div className="text-xs text-text-muted">pack R7 + 15m R15</div></div>
                  <div><div className="text-text-muted text-xs uppercase tracking-widest">Cost → Price</div><div>R39 → R80</div><div className="text-xs text-text-muted">×2 after fees</div></div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10"><div className="text-text-muted text-xs uppercase tracking-widest">Wins → Split</div><div className="font-bold">R40 → R20 each</div></div>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4 p-6 text-sm">
                <div className="flex gap-3"><TrendingUp className="h-4 w-4 text-[#4cd964] mt-0.5" /><div><div className="font-medium">1 printer 50% sell-through</div><div className="text-text-muted">60 × R80 = R4,800 omset → ~R2,600 wins → <strong className="text-text">R1,300 each</strong></div></div></div>
                <div className="flex gap-3"><Layers className="h-4 w-4 text-[#5ac8fa] mt-0.5" /><div><div className="font-medium">Side hustle 6-12mo</div><div className="text-text-muted">±R5k-10k omset → R2k-5k elk moontlik</div></div></div>
                <div className="flex gap-3"><Zap className="h-4 w-4 text-[#ffcc02] mt-0.5" /><div><div className="font-medium">No fairy numbers</div><div className="text-text-muted">65% make &lt;R2k/yr at filament×2 — we do ×3 full cost</div></div></div>
              </div>
              <div className="px-6 pb-6 text-xs font-mono text-text-muted">Sources: 3D Print Lab/Cron R299-329, CoCT 2026/27 VAT incl, GeeWiz/3DPS P1S Combo R15 836, Taito R100/hr, 3D Printing Store SA. Courier R120 &lt;R1k.</div>
            </GlowCard>
          </section>

          <div className="flex justify-center gap-3 pt-4">
            <StoneButton href="/pitch">← Back to pitch</StoneButton>
            <StoneButton href="/pitch#contact" variant="ghost">Let&apos;s Talk</StoneButton>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 py-8 px-6 mt-12">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-text-muted">
          <div className="flex items-center gap-2">
            <BrandName size="text-sm" />
            <span>© {new Date().getFullYear()} MeyFoundry • Private detailed pitch</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="hover:text-text transition-colors">Home</Link>
            <span className="opacity-30">•</span>
            <Link href="/pitch" className="hover:text-text transition-colors">Pitch</Link>
            <span className="opacity-30">•</span>
            <Link href="/details" className="hover:text-text transition-colors">Details</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
