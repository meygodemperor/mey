import type { Metadata } from "next";
import { fetchEnterpriseStates } from "@/lib/status";
import { buildStoreEntries } from "@/lib/store-data";
import { StoreTiles } from "@/components/store/StoreTiles";

export const metadata: Metadata = {
  title: "App Store",
  description:
    "All thirteen Mey apps — production PWAs and their dev builds. Open an app at home and install it there in one tap.",
  alternates: { canonical: "/store" },
};

/**
 * App Store — thirteen apps, icon-led tiles, two doors each.
 * Install buttons open the target origin with install intent +
 * return URL; the app's own prompt fires there one tap later, and
 * the outcome reports back over the opener channel into the card.
 */
export default async function StorePage() {
  const states = await fetchEnterpriseStates();
  const entries = buildStoreEntries(states);

  return (
    <section className="gw-section relative" aria-labelledby="gw-store-title">
      <div className="gw-container">
        <div className="mx-auto max-w-[62ch] text-center">
          <p className="gw-kicker justify-center">App Store</p>
          <h1 id="gw-store-title" className="gw-h2 mt-4">
            Thirteen apps. <em>Two doors each.</em>
          </h1>
          <p className="mx-auto mt-4 max-w-[58ch] text-gw-dim">
            Every Mey app installs as a PWA — from its own home, in one tap.
            <strong className="text-gw-bone"> Install</strong> opens the production app with
            the install banner up;
            <strong className="text-gw-bone"> Dev</strong> opens its dev build (fleet first,
            then localhost). Tap Install there — then come back, the card keeps score.
          </p>
        </div>

        <StoreTiles entries={entries} />

        <p className="mx-auto mt-8 max-w-[62ch] text-center text-[0.72rem] leading-[1.65] text-gw-faint">
          Dev builds install under the name “&lt;App&gt; Dev” once each app&apos;s dev
          manifest carries the suffix — until then they open under the plain app name.
          Fleet dev apps may show a waking-up placeholder for a few seconds.
        </p>
      </div>
    </section>
  );
}
