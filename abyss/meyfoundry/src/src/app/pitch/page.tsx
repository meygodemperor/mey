import type { Metadata } from "next";
import Link from "next/link";
import BrandName from "@/components/BrandName";
import PlaCanvas from "@/components/pla/PlaCanvasWrapper";
import SigilCanvas from "@/components/pla/SigilCanvas";
import { AnimatedRainbowText } from "@/components/ui/AnimatedRainbowText";
import { GlowCard } from "@/components/ui/GlowCard";
import { StoneButton } from "@/components/ui/StoneButton";
import {
  Palette,
  Waves,
  Handshake,
  MessageCircle,
  Wind,
  Box,
  MapPin,
  Clock,
  ShieldCheck,
  Zap,
  Sun,
  Anchor,
  Printer,
} from "lucide-react";

export const metadata: Metadata = {
  title: "MeyFoundry Pitch — 50/50 Partner",
  description: "Private pitch — Bambu P1S Combo R15 836 to start, 50/50 on all print profits. 3-year runway before retirement.",
  robots: { index: false, follow: false },
};



export default function PitchPage() {
  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/60 border-b border-white/10">
        <div className="max-w-[1200px] mx-auto flex h-[64px] items-center justify-between px-6">
          <Link href="/pitch" className="flex items-center gap-2">
            <BrandName size="text-2xl" />
            <span className="hidden sm:inline text-[10px] tracking-[0.18em] text-text-muted ml-2 uppercase font-mono">Private pitch • 50/50</span>
          </Link>
          <div className="flex items-center gap-3">
            <a href="#deal" className="hidden sm:inline text-xs tracking-wider uppercase text-text-muted hover:text-text transition-colors">The Deal</a>
            <Link href="/details" className="hidden sm:inline text-xs tracking-wider uppercase text-text-muted hover:text-text transition-colors">Details →</Link>
            <StoneButton href="#contact" className="!py-2 !px-5 !text-[11px]">Let&apos;s Talk</StoneButton>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO — same model as / per user request */}
        <section className="section--hero">
          <div className="ui-label text-text-muted mb-2">Private pitch — for you</div>
          <h1 className="font-heading font-light tracking-tight leading-none">
            <span className="block text-6xl sm:text-7xl md:text-8xl">
              <AnimatedRainbowText shimmerWidth={320}>
                <BrandName size="text-6xl sm:text-7xl md:text-8xl" />
              </AnimatedRainbowText>
            </span>
          </h1>
          <p className="mt-4 text-xl sm:text-2xl font-light tracking-wide text-text max-w-2xl leading-relaxed">
            Ons kan <span className="rainbow-shimmer font-semibold">enigiets</span> print.
          </p>
          <p className="text-text-muted text-base max-w-2xl leading-relaxed">
            One printer. 50/50 on every print — you fund the Bambu once, I do the work, profit we split. Retirement-ready in 3 years.
          </p>
          <div className="w-full max-w-[560px] mt-6">
            <PlaCanvas seed={0} modelUrl="/models/popular/qKICY6xla2.glb" />
          </div>
          <p className="text-xs font-mono text-text-muted mt-2">Same PLA neon hero as client site • Bambu P1S Combo R15 836</p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <StoneButton href="#deal">See the deal</StoneButton>
            <StoneButton href="/details" variant="ghost">Full numbers →</StoneButton>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-6 text-[11px] font-mono text-text-muted">
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">R15 836 once</span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">R320/kg • R4.14/kWh</span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">3-yr head start</span>
          </div>
        </section>

        {/* INVESTMENT — Bambu Lab P1S — FIRST after hero */}
        <section id="investment" className="section">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="ui-label text-text-muted mb-2">Investment — one machine</div>
              <h2 className="section-title !mb-3 !text-left">Bambu Lab P1S Combo + AMS</h2>
              <p className="text-text-muted leading-relaxed mb-4">The only buy to prove it. Enclosed for PETG/ASA, multicolour out the box, SA warranty.</p>
              <ul className="space-y-2 text-sm mb-4">
                <li className="flex gap-2"><Printer className="h-4 w-4 text-[#ff9500] mt-0.5" /><span><strong className="text-text">R15,855 incl. VAT</strong> (R13,787 excl) • FREE DELIVERY • <a href="https://www.geewiz.co.za/3d-printers/253395-bambu-lab-p1s-3d-printer-and-ams-combo-up-to-16-color-printing-with-ams.html" target="_blank" rel="noopener" className="underline decoration-white/20 hover:text-text">geewiz.co.za →</a></span></li>
                <li className="flex gap-2"><Box className="h-4 w-4 text-[#5856d6] mt-0.5" /><span>256×256×256mm • Enclosed • Up to 16 colours with AMS • 500mm/s, 20,000 mm/s², benchy 18 min</span></li>
                <li className="flex gap-2"><Zap className="h-4 w-4 text-[#ffcc02] mt-0.5" /><span>Built-in camera • remote + timelapse • setup in 15 min • polished hardware</span></li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-[#4cd964] mt-0.5" /><span>LOCAL stock (Geewiz CPT next-day) — not import +73%</span></li>
              </ul>
              <div className="flex flex-wrap gap-3">
                <StoneButton href="https://www.geewiz.co.za/3d-printers/253395-bambu-lab-p1s-3d-printer-and-ams-combo-up-to-16-color-printing-with-ams.html">View on GeeWiz →</StoneButton>
                <StoneButton href="/details#numbers" variant="ghost">Cost math →</StoneButton>
              </div>
              <p className="text-xs font-mono text-text-muted mt-3">Item GW-P-Bambu Lab P1S 3D Printer & AMS combo • Get 159 points per R100</p>
            </div>
            <a href="https://www.geewiz.co.za/3d-printers/253395-bambu-lab-p1s-3d-printer-and-ams-combo-up-to-16-color-printing-with-ams.html" target="_blank" rel="noopener" className="block overflow-hidden rounded-2xl border border-white/10 bg-white p-4 hover:border-white/20 transition-colors">
              <img src="https://cdn.shopify.com/s/files/1/0606/6020/1896/files/Bambu_Lab_P1S_Combo_800x.png" alt="Bambu Lab P1S Combo + AMS — GeeWiz R15,855 incl VAT" className="w-full h-auto object-contain max-h-[320px]" />
              <div className="text-center text-xs font-mono text-black/60 mt-2">Image: Bambu Lab P1S Combo → click to GeeWiz</div>
            </a>
          </div>
        </section>

        {/* MEYGOD MERCH LAB — SECOND — isolated authentic MeyGOD styling, sigil.blend ONLY */}
        <section id="meygod" className="section !pt-0">
          <div className="meygod-merch rounded-2xl overflow-hidden border border-[rgba(255,6,6,0.18)]" style={{ background: "#0d0303" }}>
            <div className="p-8 md:p-10">
              <div className="ui-label mb-3" style={{ color: "rgba(255,226,226,0.55)", fontFamily: "var(--font-mono)" }}>MeyGOD • Private lab — I use these daily</div>
              <h2 className="font-heading uppercase tracking-widest text-2xl mb-2" style={{ fontFamily: "Chakra Petch, Rajdhani, sans-serif", fontWeight: 300, letterSpacing: "0.12em", textShadow: "0 0 12px #ff0606, 0 0 30px rgba(255,6,6,0.5)" }}>
                <span style={{ fontFamily: "Chakra Petch, sans-serif", fontWeight: 700, color: "#ffe2e2", textShadow: "0 0 40px rgba(255,255,255,0.35), 0 0 80px rgba(255,255,255,0.15)" }}>Mey</span><span style={{ fontFamily: "Ruthless Wreckin, sans-serif", color: "#ff0606", textShadow: "0 0 40px rgba(255,6,6,0.5), 0 0 80px rgba(255,6,6,0.25)" }}>GOD</span> merch lab
              </h2>
              <p className="text-sm leading-relaxed mb-6" style={{ color: "rgba(255,226,226,0.75)" }}>Three items on my altar/desk — sigil is 3D, others as points. Same <code className="px-1 py-0.5 rounded bg-white/10 font-mono text-xs">meygod/assets/blender/sigil.blend</code> (TopStar/BottomStar/Eye/Pupil) rendered below.</p>
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <SigilCanvas />
                  <p className="text-xs font-mono text-center mt-2" style={{ color: "rgba(255,226,226,0.45)" }}>sigil.glb • 265KB • real blend export • #ff0606</p>
                </div>
                <ul className="space-y-3 text-sm" style={{ color: "rgba(255,226,226,0.8)" }}>
                  <li>• <strong style={{ color: "#ffe2e2" }}>Sigil Ashtray</strong> — embossed sigil base, 4 rests, PETG/ASA 80g, 2.5hr, plate 12 → R220-300</li>
                  <li>• <strong style={{ color: "#ffe2e2" }}>Glyph Spinner</strong> — 3-arm + glyph caps, 608 bearing, PLA 35g, 1.5hr, plate 20 → R65-85 (model: <code className="font-mono text-xs">fidget_spinner_sigil.blend</code> 60×50.8mm)</li>
                  <li>• <strong style={{ color: "#ffe2e2" }}>Mini Altar Kit</strong> — 60mm tile + holder + stamp, 0.16mm, plate 18 → R80-150, AMS 4-colour sigil infill</li>
                  <li className="text-xs font-mono pt-2" style={{ color: "rgba(255,226,226,0.45)" }}>Fonts: Chakra Petch (M only caps, Mey) + Ruthless Wreckin (GOD) as on meygod.com • Client jobs stay 100% custom</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* WHAT WE PRINT — now third */}
        <section className="section !pt-0">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="ui-label text-text-muted mb-2">What we already use</div>
              <h2 className="section-title !mb-3 !text-left">Ashtray • Spinner • Odds & ends</h2>
              <p className="text-text-muted leading-relaxed mb-4">Products I already use — proven demand, now batch-printed. Fill a plate with 12 ashtrays or 20 spinners. General shop = we can print anything, 50/50.</p>
              <div className="space-y-2 text-sm mb-5">
                <div className="flex gap-2"><Wind className="h-4 w-4 text-[#ff3b30] mt-0.5" /><span><strong className="text-text">Ashtray</strong> — PETG/ASA R220-300, 80g (cat paw variant viral)</span></div>
                <div className="flex gap-2"><Zap className="h-4 w-4 text-[#ffcc02] mt-0.5" /><span><strong className="text-text">Cats & dragons</strong> — flexi cat 54k dl, low-poly cat 34k, crystal dragon 184k</span></div>
                <div className="flex gap-2"><Box className="h-4 w-4 text-[#4cd964] mt-0.5" /><span><strong className="text-text">Viral fidgets</strong> — Dummy 13, twisty vase, spinners R80-350</span></div>
              </div>
              <StoneButton href="/details#products" variant="ghost">Products in detail →</StoneButton>
            </div>
            <PlaCanvas seed={1} modelUrl="/models/popular/2f54vbV0In.glb" />
          </div>
        </section>

        {/* MARKETS — unified: Kaapetown markets + Temu + Facebook Marketplace — spared on mobile */}
        <section id="markets" className="section !pt-0">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="md:order-2">
              <div className="ui-label text-text-muted mb-2 flex items-center gap-2"><Waves className="h-3 w-3" /> Where Cape Town buys</div>
              <h2 className="section-title !mb-3 !text-left">Markets — Kaapetown + FB + Temu edge</h2>
              <p className="text-text-muted leading-relaxed mb-4">One street team: beach tables, market stalls, and Marketplace — all beat Temu on speed + custom.</p>
              <div className="space-y-4 text-sm mb-5">
                <div>
                  <div className="font-medium flex gap-2"><Sun className="h-4 w-4 text-[#ffcc02] mt-0.5" />Kaapetown markets & beaches</div>
                  <p className="text-text-muted ml-6">Oranjezicht, Milnerton, Blue Bird + Sea Point/Camps Bay/Muizenberg. R30-100 booth, R80 sale = R80 kept, instant feedback.</p>
                </div>
                <div>
                  <div className="font-medium flex gap-2"><MapPin className="h-4 w-4 text-[#5ac8fa] mt-0.5" />Facebook Marketplace CPT</div>
                  <p className="text-text-muted ml-6">Free listing, collection only (list physical R80 spinner + “custom available” — not “service”), MakerHub.co.za backup.</p>
                </div>
                <div>
                  <div className="font-medium flex gap-2"><ShieldCheck className="h-4 w-4 text-[#4cd964] mt-0.5" />Temu edge</div>
                  <p className="text-text-muted ml-6">R70 dragon 40% smaller, 8-22d +38% tax unless “Local Warehouse” (&gt;R650 free). We: full-scale, preview, CPT 2-4d.</p>
                </div>
              </div>
              <StoneButton href="/details#markets" variant="ghost">Markets & Temu details →</StoneButton>
            </div>
            <div className="hidden md:block md:order-1">
              <PlaCanvas seed={2} modelUrl="/models/popular/VBvzjFIYws.glb" />
            </div>
          </div>
        </section>

        {/* HOW — spared on mobile */}
        <section className="section !pt-0 hidden md:block">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="md:order-2">
              <div className="ui-label text-text-muted mb-2">How we run it</div>
              <h2 className="section-title !mb-3 !text-left">Bring • Preview • Collect</h2>
              <ol className="space-y-3 text-sm mb-5">
                <li><strong className="text-text">1. Bring idea</strong> — WhatsApp photo/logo</li>
                <li><strong className="text-text">2. Preview</strong> — colour/size render, then print</li>
                <li><strong className="text-text">3. Scale</strong> — UPS vs load-shedding, batch plates</li>
              </ol>
              <StoneButton href="/details#how" variant="ghost">Ops in detail →</StoneButton>
            </div>
            <div className="md:order-1">
              <PlaCanvas seed={4} modelUrl="/models/popular/Kr4kr7OCCQ.glb" />
            </div>
          </div>
        </section>

        {/* RETIREMENT VEHICLE — new, dedicated */}
        <section id="retirement" className="section !pt-0">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="md:order-2">
              <div className="ui-label text-text-muted mb-2 flex items-center gap-2"><Clock className="h-3 w-3" /> Retiring in 3 years — this is the vehicle</div>
              <h2 className="section-title !mb-3 !text-left">Your retirement shop</h2>
              <p className="text-text-muted leading-relaxed mb-4">You&apos;re super into 3D printing — this fits. Low strain, Cape Town hours, no rent. Start now, so when you retire in 3 years it&apos;s already paying.</p>
              <ul className="space-y-2 text-sm mb-5">
                <li className="flex gap-2"><Sun className="h-4 w-4 text-[#ffcc02] mt-0.5" /><span><strong className="text-text">Starts now, pays at retirement</strong> — 3-yr runway: Year 1 learn (R2k-5k/mo), Year 2 establish (R5k-15k), Year 3 prove (R10k-25k)</span></li>
                <li className="flex gap-2"><Waves className="h-4 w-4 text-[#5ac8fa] mt-0.5" /><span><strong className="text-text">Fits your hands</strong> — you love the craft, love tinkering. I handle CAD/listings, you help finish, pack, meet at markets/beaches</span></li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-[#4cd964] mt-0.5" /><span><strong className="text-text">Help, not hassle</strong> — hobby income → pension top-up, local pickup, no China shipping, pride in every print</span></li>
              </ul>
              <StoneButton href="/details#roadmap" variant="ghost">3-year roadmap →</StoneButton>
            </div>
            <div className="hidden md:block md:order-1">
              <PlaCanvas seed={6} modelUrl="/models/popular/d_AWzg-w7af.glb" />
            </div>
          </div>
        </section>

        {/* DEAL — dad specific — spared on mobile */}
        <section id="deal" className="section !pt-0 hidden md:block">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <GlowCard className="!p-6">
                <div className="h-1 w-full rounded-full mb-4" style={{ background: "var(--gradient-rainbow)" }} />
                <div className="flex items-center gap-3 mb-3">
                  <Handshake className="h-5 w-5 text-[#ffcc02]" />
                  <div className="font-heading uppercase tracking-widest text-sm">50/50 — simple promise</div>
                </div>
                <p className="text-sm text-text-muted leading-relaxed mb-4">You fund P1S Combo ±R15 855 once (geewiz.co.za, FREE delivery). I do design/print/sell. Monthly payout, auditable slicer math. Add hands anytime — still 50/50, more output both.</p>
                <div className="text-xs font-mono p-3 rounded-xl bg-black/40 border border-white/10 mb-3">R150 ashtray → R96 wins → <strong className="text-white">R48 each</strong> • Spinner R80 → R20 each</div>
                <div className="text-xs font-mono text-text-muted mb-4">Retirement in 3 years — Year 1 learn, Year 2 establish, Year 3 prove. Details has the full table.</div>
                <StoneButton href="/details#deal">See detailed math →</StoneButton>
              </GlowCard>
            </div>
            <PlaCanvas seed={5} modelUrl="/models/popular/7img3RnfCzZ.glb" />
          </div>
        </section>

        <section id="contact" className="section !pt-0">
          <GlowCard className="text-center !p-8 md:!p-12 overflow-hidden relative">
            <div className="absolute inset-0 opacity-[0.04]" style={{ background: "var(--gradient-rainbow)" }} />
            <div className="relative">
              <div className="mx-auto h-12 w-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}>
                <MessageCircle className="h-6 w-6 text-white" />
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl uppercase tracking-widest mb-3">Let&apos;s talk.</h2>
              <p className="text-text-muted max-w-[640px] mx-auto leading-relaxed mb-6">One printer to prove it. 50/50 from day one. Full numbers on the next page when you want them.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <StoneButton href="mailto:hello@meyfoundry.meyempire.com?subject=MeyFoundry%20pitch%20—%2050/50">Email — Let&apos;s Talk</StoneButton>
                <StoneButton href="/details">View detailed pitch →</StoneButton>
                <StoneButton variant="ghost" href="https://wa.me/27000000000">WhatsApp</StoneButton>
              </div>
            </div>
          </GlowCard>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 px-6">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-text-muted">
          <div className="flex items-center gap-2">
            <BrandName size="text-sm" />
            <span>© {new Date().getFullYear()} MeyFoundry • Private pitch</span>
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
