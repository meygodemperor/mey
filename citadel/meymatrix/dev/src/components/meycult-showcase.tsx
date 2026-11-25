"use client";

import { MeyProvider } from "@meymatrix/ui/provider";
import { MeyButton } from "@meymatrix/ui/button";
import { MeyCard } from "@meymatrix/ui/card";
import { MeyAxialNav } from "@meymatrix/ui/nav";
import { MeyShell } from "@meymatrix/ui/shell";
import { MeyTablet } from "@meymatrix/ui/tablet";
import { MeyGlyphCard } from "@meymatrix/ui/glyph-card";
import { MeyGlyphFrieze } from "@meymatrix/ui/frieze";
import { MeyDivider } from "@meymatrix/ui/divider";
import { MeyCountdown } from "@meymatrix/ui/countdown";
import { MeyWordmark } from "@meymatrix/ui/wordmark";
import {
  MeyLogo,
  MeyCultName,
  MeyCryptoName,
} from "@meymatrix/ui/lockups";
import { MeyError, MeySkeleton, MeyEmpty } from "@meymatrix/ui/feedback";
import {
  MEYCULT_CONFIG,
  MEY_CULTS,
  MeyCultLanding,
  MeyCultSection,
} from "@meymatrix/ui/meycult";

const order = MEY_CULTS.map((c) => c.element);
const hrefs = Object.fromEntries(MEY_CULTS.map((c) => [c.element, `/${c.primary.slug}`]));
const labels = Object.fromEntries(MEY_CULTS.map((c) => [c.element, c.primary.label]));

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 px-6 py-10">
      <h2 className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

/** The full MeyCult surface, rendered on the `fire` element. */
export function MeyCultShowcase() {
  return (
    <MeyProvider element="fire">
      <MeyShell
        config={MEYCULT_CONFIG}
        nav={() => (
          <div className="pt-4">
            <MeyAxialNav
              element="fire"
              origin="sun"
              order={order}
              value="fire"
              hrefs={hrefs}
              labels={labels}
              inline
            />
          </div>
        )}
      >
        <MeyCultLanding authed={false} />

        <Section title="Lockups">
          <div className="flex flex-wrap items-center gap-8 rounded-lg border bg-black/30 p-6">
            <MeyWordmark element="fire" style={{ fontSize: 36 }} />
            <MeyLogo />
            <MeyCultName name="MeyIlluminati" color="#22e06a" className="text-2xl" />
            <MeyCryptoName crypto="MeyAgency" color="#c08400" className="text-lg" />
          </div>
        </Section>

        <Section title="Surfaces">
          <div className="grid gap-4 sm:grid-cols-2">
            <MeyTablet element="fire">
              <p className="text-center text-sm text-muted-foreground">Engraved stone tablet.</p>
            </MeyTablet>
            <MeyGlyphCard element="fire" label="Glyph card">
              <p className="p-2 text-sm text-muted-foreground">Mini tablet with a tinted glyph frieze.</p>
            </MeyGlyphCard>
          </div>
          <MeyDivider element="fire" />
          <div className="rounded-lg border p-4">
            <MeyGlyphFrieze color="#c08400" count={12} />
          </div>
        </Section>

        <Section title="Countdown">
          <div className="rounded-lg border bg-black/30 p-6">
            <MeyCountdown element="fire" label="MeyCult Unveil" />
          </div>
        </Section>

        <Section title="Call to action">
          <div className="flex flex-wrap items-center gap-6">
            <MeyButton element="fire" href="#">
              Enter the cult
            </MeyButton>
            <MeyButton element="fire" variant="secondary" href="#">
              Secondary
            </MeyButton>
            <MeyButton element="fire" variant="outline" href="#">
              Outline
            </MeyButton>
          </div>
        </Section>

        <Section title="Feedback">
          <div className="grid gap-4 sm:grid-cols-2">
            <MeyCard element="fire">
              <MeySkeleton element="fire" width="66%" height="55%" />
            </MeyCard>
            <MeyCard element="fire">
              <MeyEmpty element="fire" title="Nothing here yet" description="The ledger is empty." />
            </MeyCard>
            <MeyError element="fire" title="Something went wrong" />
          </div>
        </Section>

        <Section title="One cult, in full">
          <MeyCultSection cult={MEY_CULTS[0]} index={0} authed={false} />
        </Section>
      </MeyShell>
    </MeyProvider>
  );
}
