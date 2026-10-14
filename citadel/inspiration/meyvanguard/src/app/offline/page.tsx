"use client";

import { MeyButton, MeyInspiration } from "@meygod/core";
import { MEYVANGUARD_CONFIG, MeyVanguardEye, MeyWordmark } from "@meyvanguard/core";
import MeyVanguardNav from "@/components/MeyVanguardNav";
import MeyVanguardFooter from "@/components/MeyVanguardFooter";

/**
 * Offline fallback document. Precached by the service worker and served for a
 * navigation when the network is unavailable and the page isn't cached.
 */
export default function OfflinePage() {
  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      nav={({ motion, brand }) => <MeyVanguardNav motion={motion} brand={brand} />}
      customizeHref="/customize"
      floatingCustomize={false}
      footer={() => <MeyVanguardFooter />}
    >
      <section className="section section--hero">
        <div className="w-[160px] sm:w-[220px]">
          <MeyVanguardEye fluid glow />
        </div>
        <MeyWordmark className="text-4xl font-bold sm:text-5xl" glow="logo" />
        <h1 className="shiny-text max-w-2xl text-center text-3xl font-bold leading-[1.15] sm:text-4xl">
          You&apos;re offline.
        </h1>
        <p className="max-w-xl text-center text-lg leading-relaxed text-[var(--color-text-muted)]">
          The Awakening waits — reconnect to load this page. Anything already cached still works.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <MeyButton brand="vanguard" tone="primary" onClick={() => window.location.reload()}>
            Try again
          </MeyButton>
          <MeyButton brand="vanguard" tone="secondary" href="/">
            Go home
          </MeyButton>
        </div>
      </section>
    </MeyInspiration>
  );
}
