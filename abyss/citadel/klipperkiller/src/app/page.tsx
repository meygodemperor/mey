"use client";

import { MeyDivider, MeyProvider, MeyShell } from "@meymatrix/ui";
import { KLIPPERKILLER_CONFIG } from "@/lib/klipperkiller-config";
import KlipperNav from "@/components/KlipperNav";
import KlipperBackground from "@/components/KlipperBackground";
import KlipperEye from "@/components/KlipperEye";
import KlipperWordmark from "@/components/KlipperWordmark";
import {
  Faq,
  Hero,
  Reviews,
  Services,
  Stylist,
} from "@/components/sections";
import { CONTACT, NAV_ITEMS } from "@/lib/content";

function Rule() {
  return (
    <div className="relative z-10">
      <MeyDivider element="style" />
    </div>
  );
}

function Footer() {
  return (
    <footer className="relative z-10 px-6 pb-14 pt-2">
      <MeyDivider element="style" />
      <div className="mx-auto mt-8 flex max-w-[1200px] flex-col items-center gap-6 text-center">
        <span className="flex items-center gap-3">
          <span className="block w-12 shrink-0">
            <KlipperEye fluid />
          </span>
          <KlipperWordmark className="text-2xl" />
        </span>
        <p className="max-w-xl text-sm text-[var(--muted-foreground)]">
          Superhero-grade haircuts, fades, beard sculpting and styling in {CONTACT.base}.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {NAV_ITEMS.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted-foreground)] hover:text-foreground"
            >
              {n.label}
            </a>
          ))}
          <a
            href="#services"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted-foreground)] hover:text-foreground"
          >
            Book
          </a>
        </nav>
        <a
          href="#services"
          className="rounded-lg bg-[var(--kk-red)] px-5 py-2.5 text-sm font-bold uppercase tracking-[0.12em] text-white"
        >
          Book a slot
        </a>
        <span className="text-xs text-[var(--muted-foreground)]">{CONTACT.email}</span>
        <p className="mt-2 text-xs text-[var(--muted-foreground)]">
          © 2026 <KlipperWordmark /> — Super Stylist · {CONTACT.base}.
        </p>
      </div>
    </footer>
  );
}

export default function KlipperKiller() {
  return (
    <MeyProvider element="style">
      <MeyShell
        element="style"
        config={KLIPPERKILLER_CONFIG}
        background={<KlipperBackground />}
        nav={() => <KlipperNav />}
        footer={() => <Footer />}
      >
        <Hero />
        <Rule />
        <Services />
        <Rule />
        <Stylist />
        <Rule />
        <Reviews />
        <Rule />
        <Faq />
      </MeyShell>
    </MeyProvider>
  );
}
