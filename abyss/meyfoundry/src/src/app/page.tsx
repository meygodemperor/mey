import Link from "next/link";
import BrandName from "@/components/BrandName";
import { GlowCard } from "@/components/ui/GlowCard";
import { StoneButton } from "@/components/ui/StoneButton";
import {
  Palette,
  Waves,
  MessageCircle,
  Wind,
  Box,
  MapPin,
  Clock,
  ShieldCheck,
  Zap,
  Sun,
  Anchor,
} from "lucide-react";

import PlaCanvas from "@/components/pla/PlaCanvasWrapper";
import { AnimatedRainbowText } from "@/components/ui/AnimatedRainbowText";

export default function HomePage() {
  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/60 border-b border-white/10">
        <div className="max-w-[1200px] mx-auto flex h-[64px] items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.svg" alt="" width={32} height={32} className="h-8 w-8" />
            <BrandName size="text-2xl" />
            <span className="hidden sm:inline text-[10px] tracking-[0.18em] text-text-muted ml-2 uppercase font-mono">Cape Town • MeyEmpire</span>
          </Link>
          <div className="flex items-center gap-3">
            <a href="#products" className="hidden sm:inline text-xs tracking-wider uppercase text-text-muted hover:text-text transition-colors">Products</a>
            <a href="#markets" className="hidden sm:inline text-xs tracking-wider uppercase text-text-muted hover:text-text transition-colors">Markets</a>
            <StoneButton href="#contact" className="!py-2 !px-5 !text-[11px]">Get a quote</StoneButton>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO — same model as /pitch per request */}
        <section className="section--hero">
          <div className="ui-label text-text-muted mb-2 flex items-center gap-2">
            <span className="h-px w-6 bg-gradient-to-r from-transparent to-white/20" />
            MeyFoundry • meyfoundry.meyempire.com
            <span className="h-px w-6 bg-gradient-to-l from-transparent to-white/20" />
          </div>
          <div className="mb-3 w-[220px] sm:w-[440px]">
            <img
              src="/logo.svg"
              alt="The MeyFoundry mark — a purple compass and square with a white eye."
              width={560}
              height={560}
              className="h-auto w-full"
              style={{ filter: "var(--mark-glow, drop-shadow(0 0 18px rgba(204,0,255,0.5)) drop-shadow(0 0 64px rgba(204,0,255,0.35)))" }}
            />
          </div>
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
          <p className="text-text-muted text-base sm:text-lg max-w-2xl leading-relaxed">
            Custom ashtrays, fidget spinners & odds & ends — Cape Town, in your colours, 2-4 days or collect at markets & beaches.
          </p>
          <div className="w-full max-w-[560px] mt-6">
            <PlaCanvas seed={0} modelUrl="/models/popular/qKICY6xla2.glb" posterSrc="/posters/qKICY6xla2-ff3b30.png" />
          </div>
          <p className="text-xs font-mono text-text-muted mt-2">PLA render • neon • random spectrum • Bambu Lab</p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <StoneButton href="#products">What we make</StoneButton>
            <StoneButton href="#contact" variant="ghost">Get a quote →</StoneButton>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-6 text-[11px] font-mono text-text-muted">
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">PLA R320/kg</span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">Custom colours • Preview first</span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">Cape Town • 2-4 days</span>
          </div>
        </section>

        {/* WHAT WE PRINT — left text, right PLA */}
        <section id="products" className="section">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="ui-label text-text-muted mb-2">What we print</div>
              <h2 className="section-title !mb-3 !text-left">Ashtray • Spinner • Odds & ends</h2>
              <p className="text-text-muted leading-relaxed mb-4">Proven products — batch-printed on demand. Tell us your idea, we handle colour, size and finish.</p>
              <div className="space-y-2 text-sm mb-5">
                <div className="flex gap-2"><Wind className="h-4 w-4 text-[#ff3b30] mt-0.5" /><span><strong className="text-text">Ashtray</strong> — PETG/ASA, heat-safe, custom logo (now with cat paw ashtray option)</span></div>
                <div className="flex gap-2"><Zap className="h-4 w-4 text-[#ffcc02] mt-0.5" /><span><strong className="text-text">Cats & flexis</strong> — low-poly cat, wiggly kitty, flexi dragons (viral 35k+ dl)</span></div>
                <div className="flex gap-2"><Box className="h-4 w-4 text-[#4cd964] mt-0.5" /><span><strong className="text-text">Odds & ends</strong> — spinners, vases, Dummy 13, organizers</span></div>
              </div>
              <StoneButton href="#contact" variant="ghost">Quote your idea →</StoneButton>
            </div>
            <div className="hidden md:block">
              <PlaCanvas seed={1} modelUrl="/models/popular/qKICY6xla2.glb" posterSrc="/posters/qKICY6xla2-ff9500.png" />
            </div>
          </div>
        </section>

        {/* MARKETS — right text, left PLA (alternating) — spared on mobile */}
        <section id="markets" className="section !pt-0">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="md:order-2">
              <div className="ui-label text-text-muted mb-2 flex items-center gap-2"><Waves className="h-3 w-3" /> Sell where Cape Town gathers</div>
              <h2 className="section-title !mb-3 !text-left">Markets — beaches included</h2>
              <p className="text-text-muted leading-relaxed mb-4">Collect free at markets & beaches — faster than courier, and you can hold the print before you buy.</p>
              <ul className="space-y-2 text-sm mb-5">
                <li className="flex gap-2"><Sun className="h-4 w-4 text-[#ffcc02] mt-0.5" /><span>Weekend markets — Oranjezicht, Milnerton, Blue Bird</span></li>
                <li className="flex gap-2"><Anchor className="h-4 w-4 text-[#5856d6] mt-0.5" /><span>Beaches — Sea Point, Camps Bay, Muizenberg, Blouberg</span></li>
                <li className="flex gap-2"><MapPin className="h-4 w-4 text-[#5ac8fa] mt-0.5" /><span>Local collection — no R120 courier on small orders</span></li>
              </ul>
              <StoneButton href="#contact" variant="ghost">Where to find us →</StoneButton>
            </div>
            <div className="hidden md:block md:order-1">
              <PlaCanvas seed={2} modelUrl="/models/popular/Kr4kr7OCCQ.glb" posterSrc="/posters/Kr4kr7OCCQ-ffcc02.png" />
            </div>
          </div>
        </section>

        {/* TEMU — left text, right PLA — spared on mobile */}
        <section className="section !pt-0 hidden md:block">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="ui-label text-text-muted mb-2">Temu made it cheap</div>
              <h2 className="section-title !mb-3 !text-left">We make it yours</h2>
              <p className="text-text-muted leading-relaxed mb-4">Full-scale, clean joints, ±0.02mm. Your colour and size — not a random mini that arrives smaller.</p>
              <ul className="space-y-2 text-sm mb-5">
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-[#4cd964] mt-0.5" />Inspected, clean stringing, vibrant neon</li>
                <li className="flex gap-2"><Palette className="h-4 w-4 text-[#ff2d92] mt-0.5" />12 PLA colours, preview before we print</li>
                <li className="flex gap-2"><Clock className="h-4 w-4 text-[#5ac8fa] mt-0.5" />Printed last night in CPT, 2-4 days</li>
              </ul>
              <StoneButton href="#contact" variant="ghost">Compare quality →</StoneButton>
            </div>
            <PlaCanvas seed={3} modelUrl="/models/popular/VBvzjFIYws.glb" posterSrc="/posters/VBvzjFIYws-4cd964.png" />
          </div>
        </section>

        {/* HOW IT WORKS — right text, left PLA — kept on mobile */}
        <section className="section !pt-0">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="md:order-2">
              <div className="ui-label text-text-muted mb-2">How it works</div>
              <h2 className="section-title !mb-3 !text-left">Bring • Preview • Collect</h2>
              <ol className="space-y-3 text-sm mb-5">
                <li><strong className="text-text">1. Bring an idea</strong> — WhatsApp photo / logo / broken clip</li>
                <li><strong className="text-text">2. Approve preview</strong> — colour/size render, then we print</li>
                <li><strong className="text-text">3. Collect</strong> — market/beach table or Courier Guy R120</li>
              </ol>
              <StoneButton href="#contact" variant="ghost">Start your print →</StoneButton>
            </div>
            <div className="md:order-1">
              <PlaCanvas seed={4} modelUrl="/models/popular/50sLsNkFOa.glb" posterSrc="/posters/50sLsNkFOa-5ac8fa.png" />
            </div>
          </div>
        </section>

        {/* CAPABILITY — left text, right PLA — spared on mobile */}
        <section className="section !pt-0 hidden md:block">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <GlowCard className="!p-6">
                <div className="h-1 w-full rounded-full mb-4" style={{ background: "var(--gradient-rainbow)" }} />
                <div className="ui-label text-text-muted mb-2">Cape Town • On demand</div>
                <h3 className="font-heading uppercase tracking-widest text-sm mb-3">Printed in CPT, not shipped from China</h3>
                <p className="text-sm text-text-muted leading-relaxed mb-4">Enclosed Bambu, UPS vs load-shedding, PETG/ASA for heat. Any colour in the neon spectrum. If we can dream it, we print it — batch-ready for markets & beaches.</p>
                <div className="text-xs font-mono p-3 rounded-xl bg-black/40 border border-white/10 mb-4">From R65 spinner to R300 ashtray — bundle 3 for R200 • Ask for custom quote</div>
                <StoneButton href="#contact">Get a quote →</StoneButton>
              </GlowCard>
            </div>
            <PlaCanvas seed={5} modelUrl="/models/popular/7img3RnfCzZ.glb" posterSrc="/posters/7img3RnfCzZ-5856d6.png" />
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="section !pt-0">
          <GlowCard className="text-center !p-8 md:!p-12 overflow-hidden relative">
            <div className="absolute inset-0 opacity-[0.04]" style={{ background: "var(--gradient-rainbow)" }} />
            <div className="relative">
              <div className="mx-auto h-12 w-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}>
                <MessageCircle className="h-6 w-6 text-white" />
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl uppercase tracking-widest mb-3">Let&apos;s print yours.</h2>
              <p className="text-text-muted max-w-[640px] mx-auto leading-relaxed mb-6">Send a photo or sketch — we&apos;ll quote your colour, size and price today.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <StoneButton href="mailto:hello@meyfoundry.meyempire.com?subject=MeyFoundry%20—%20quote">Email</StoneButton>
                <StoneButton variant="ghost" href="https://wa.me/27000000000">WhatsApp</StoneButton>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-mono text-text-muted">
                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">meyfoundry.meyempire.com</span>
                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">hello@meyfoundry.meyempire.com</span>
                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">Cape Town • collection or courier</span>
              </div>
            </div>
          </GlowCard>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 px-6">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-text-muted">
          <div className="flex items-center gap-2">
            <BrandName size="text-sm" />
            <span>© {new Date().getFullYear()} MeyFoundry.meyempire.com</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="hover:text-text transition-colors">Home</Link>
            <span className="opacity-30">•</span>
            <Link href="/pitch" className="hover:text-text transition-colors">Pitch</Link>
            <span className="opacity-30">•</span>
            <Link href="/details" className="hover:text-text transition-colors">Details</Link>
            <span className="opacity-30">•</span>
            <span>Cape Town</span>
          </div>
        </div>
      </footer>
    </>
  );
}
