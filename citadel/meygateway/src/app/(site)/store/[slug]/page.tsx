import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MeyButton, MeyWordmark } from "@meymatrix/ui";
import { fetchEnterpriseStates } from "@/lib/status";
import { buildStoreEntries, type StoreEntryData } from "@/lib/store-data";
import { STATUS_LABELS } from "@/lib/status-types";
import { FUND_EQUITY } from "@/lib/enterprises";
import { formatUSD } from "@/lib/format";
import { AppIcon } from "@/components/store/AppIcon";
import { DetailInstallPanel } from "@/components/store/DetailInstallPanel";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Slugs derive from the canonical enterprise names — see store-data. */
export function generateStaticParams() {
  return [...buildStoreEntries(new Map()).map((e) => ({ slug: e.slug }))];
}

async function loadEntry(slug: string): Promise<StoreEntryData | null> {
  const states = await fetchEnterpriseStates();
  const entries = buildStoreEntries(states);
  return entries.find((e) => e.slug === slug) ?? null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await loadEntry(slug);
  if (!entry) return { title: "App Store" };
  return {
    title: `${entry.name} — App Store`,
    description: entry.mission,
    alternates: { canonical: `/store/${entry.slug}` },
  };
}

/**
 * Discovery page for one app: icon, tagline, live prod screenshot,
 * About from the canonical enterprise copy, Seeding Reward, status —
 * and the same Prod/Dev install doors as the storefront grid.
 */
export default async function StoreDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const entry = await loadEntry(slug);
  if (!entry) notFound();

  const shotSrc = `/store-shots/${entry.slug}.png`;
  const isLive = entry.status === "live";

  return (
    <section className="gw-section relative" aria-labelledby="gw-store-detail-title">
      <div className="gw-container">
        <p className="gw-kicker">
          <a href="/store" className="no-underline hover:text-gw-bone">
            ← App Store
          </a>
        </p>

        <div className="mt-8 grid items-start gap-[clamp(2rem,5vw,4rem)] min-[900px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="flex flex-col items-start gap-5">
            <AppIcon entry={entry} size={128} />
            <h1
              id="gw-store-detail-title"
              className="m-0 font-heading text-[clamp(2.2rem,4.5vw,3.4rem)] leading-[0.98] font-bold tracking-[-0.02em] [&_.mey-wordmark]:leading-none"
            >
              <MeyWordmark element={entry.element} name={entry.suffix} />
            </h1>
            <p className="m-0 max-w-[46ch] text-[1.05rem] leading-[1.6] text-gw-dim">
              {entry.mission}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="border border-gw-line-strong px-[0.6rem] py-[0.24rem] font-label text-[0.55rem] tracking-[0.16em] uppercase text-gw-dim"
                data-status={entry.status}
              >
                {STATUS_LABELS[entry.status]}
              </span>
              {entry.isSelf ? (
                <span className="border border-gw-accent px-[0.6rem] py-[0.24rem] font-label text-[0.55rem] tracking-[0.16em] uppercase text-gw-accent-2">
                  This app
                </span>
              ) : null}
              {entry.layer ? (
                <span className="border border-gw-line px-[0.6rem] py-[0.24rem] font-label text-[0.55rem] tracking-[0.16em] uppercase text-gw-faint">
                  {entry.layer}
                </span>
              ) : null}
            </div>

            <div className="w-full max-w-[420px] border border-gw-line bg-gw-void-2/40 p-5">
              <p className="gw-kicker">Install</p>
              <div className="mt-4">
                <DetailInstallPanel entry={entry} />
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-[clamp(1.5rem,3vw,2.5rem)]">
            {isLive ? (
              <figure className="m-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- captured prod home, shipped asset */}
                <img
                  src={shotSrc}
                  alt={`${entry.name} production home screen`}
                  className="block h-auto w-full border border-gw-line-strong"
                  loading="lazy"
                />
                <figcaption className="mt-2 font-label text-[0.55rem] tracking-[0.16em] uppercase text-gw-faint">
                  {entry.name} — live production home
                </figcaption>
              </figure>
            ) : (
              <div className="border border-gw-line-strong px-5 py-6">
                <p className="gw-kicker">Founding round</p>
                <p className="mt-3 max-w-[52ch] text-[0.95rem] leading-[1.7] text-gw-dim">
                  {entry.name} is not deployed yet — no live screenshots to show.
                  Its founding round is open on The Twelve; the dev build above is
                  the way in today.
                </p>
              </div>
            )}

            {entry.pitch ? (
              <div>
                <h2 className="gw-h2 text-[clamp(1.5rem,3vw,2.2rem)]">
                  About <em>{entry.name}</em>
                </h2>
                <p className="mt-4 max-w-[62ch] leading-[1.75] text-gw-dim">{entry.pitch}</p>
              </div>
            ) : null}

            {entry.vision ? (
              <dl className="m-0 grid gap-[1.35rem] min-[620px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                  <dt className="font-label text-[0.56rem] tracking-[0.19em] uppercase text-gw-accent-2">
                    First Mission
                  </dt>
                  <dd className="mt-[0.55rem] font-heading text-[1.1rem] leading-[1.35] font-medium">
                    {entry.mission}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-[0.56rem] tracking-[0.19em] uppercase text-gw-accent-2">
                    Vision
                  </dt>
                  <dd className="mt-[0.55rem] font-heading text-[1.1rem] leading-[1.35] font-medium">
                    {entry.vision}
                  </dd>
                </div>
              </dl>
            ) : null}

            {entry.foundingRound ? (
              <p className="m-0 border-t border-gw-line pt-[0.95rem] text-[0.85rem] leading-[1.6] text-gw-dim">
                <span className="mr-[0.45rem] font-label text-[0.54rem] tracking-[0.17em] uppercase text-gw-accent-2">
                  Founding round
                </span>
                {entry.foundingRound}
              </p>
            ) : null}

            {entry.seedingReward ? (
              <div className="border border-gw-line border-l-2 border-l-gw-accent bg-gw-void-2/40 px-4 py-[0.95rem]">
                <p className="m-0 font-label text-[0.52rem] tracking-[0.19em] uppercase text-gw-accent-2">
                  Seeding Reward
                </p>
                <p className="mt-[0.3rem] font-heading text-[1rem] leading-[1.2] font-semibold">
                  {entry.seedingReward}
                </p>
                <p className="mt-[0.35rem] text-[0.8rem] leading-[1.6] text-gw-dim">
                  {entry.seedingRewardDetail}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              {!entry.isSelf ? (
                <MeyButton href={`/twelve#${entry.key}`} variant="outline" className="gw-cta gw-cta-ghost">
                  Its seat on The Twelve →
                </MeyButton>
              ) : null}
              <MeyButton href="/fund" variant="outline" className="gw-cta gw-cta-ghost">
                Fund the pool →
              </MeyButton>
              <span className="font-label text-[0.55rem] tracking-[0.16em] uppercase text-gw-faint">
                {FUND_EQUITY}% equity pool · {entry.isSelf ? "the gateway itself" : `${formatUSD(500_000)}–${formatUSD(1_000_000)} founding raises on The Twelve`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
