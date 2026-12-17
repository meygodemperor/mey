import type { Metadata } from "next";
import { elementMeta, MeyEye, MeyWordmark } from "@meymatrix/ui";
import { ENTERPRISES, type Enterprise } from "@/lib/enterprises";
import { fetchEnterpriseStates, stateFor, STATUS_LABELS, type EnterpriseState } from "@/lib/status";
import { DEV_TARGETS, FLEET_URLS, SELF_FLEET_URL } from "@/lib/dev-targets";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "App Store",
  description:
    "All thirteen Mey apps — production PWAs and their dev builds. Open an app at home and install it there.",
  alternates: { canonical: "/store" },
};

/** MeyGateway's own dev port, from its package.json dev script
 * (the same registry rule scripts/gen-dev-targets.mjs applies). */
const SELF_DEV_PORT = 3107;

interface StoreEntry {
  key: string;
  name: string;
  suffix?: string;
  element: Enterprise["element"];
  mission: string;
  state: EnterpriseState;
}

function prodTarget(entry: StoreEntry): { href?: string; note: string } {
  if (entry.key === "meygateway") {
    return { href: "/", note: "You are here — install from the banner or Settings." };
  }
  if (entry.state.status === "live" && entry.state.liveUrl) {
    return {
      href: entry.state.liveUrl,
      note: `Opens ${entry.state.liveUrl.replace("https://", "")} in a new tab — tap Install there.`,
    };
  }
  return { note: "Not deployed yet — the dev build below is the way in." };
}

function devTarget(entry: StoreEntry): { href?: string; note: string } {
  if (entry.key === "meygateway") {
    return SELF_FLEET_URL
      ? { href: SELF_FLEET_URL, note: `Opens ${SELF_FLEET_URL.replace("https://", "")} — the fleet dev build; may wake first.` }
      : { href: `http://localhost:${SELF_DEV_PORT}`, note: `Opens localhost:${SELF_DEV_PORT} — the dev build.` };
  }
  const fleetUrl = FLEET_URLS[entry.element];
  if (fleetUrl) {
    return {
      href: fleetUrl,
      note: `Opens ${fleetUrl.replace("https://", "")} in a new tab — dev fleet, may wake first; tap Install there.`,
    };
  }
  const port = DEV_TARGETS[entry.element]?.port ?? null;
  if (port !== null) {
    return {
      href: `http://localhost:${port}`,
      note: `Opens localhost:${port} in a new tab — tap Install there.`,
    };
  }
  return { note: "No dev server registered yet." };
}

function StoreButton({ href, children }: { href?: string; children: string }) {
  const cls =
    "gw-cta inline-flex items-center gap-2 border border-gw-line-strong px-4 text-gw-bone no-underline transition-colors duration-150 hover:border-gw-accent hover:text-gw-accent-2";
  if (!href) {
    return (
      <span className={cls + " cursor-not-allowed opacity-45"} aria-disabled="true">
        {children}
      </span>
    );
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {children}
    </a>
  );
}

function StoreCard({ entry }: { entry: StoreEntry }) {
  const prod = prodTarget(entry);
  const dev = devTarget(entry);
  const isSelf = entry.key === "meygateway";
  return (
    <article
      className="flex flex-col gap-3 border-r border-b border-gw-line px-5 py-5"
      aria-label={`${entry.name} — ${STATUS_LABELS[entry.state.status]}`}
    >
      <div className="flex items-center gap-3">
        {isSelf ? (
          <span
            aria-hidden="true"
            className="block h-[26px] w-[26px] flex-none rotate-45 border border-gw-accent bg-gw-accent/20 shadow-[0_0_14px_color-mix(in_srgb,var(--mey-accent)_55%,transparent)]"
          />
        ) : (
          <span className="block w-[34px] flex-none" aria-hidden="true">
            <MeyEye element={entry.element} crop fluid glow={`${elementMeta(entry.element).accent}55`} label="" />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-base leading-none [&_.mey-wordmark]:leading-none">
            <MeyWordmark element={entry.element} name={entry.suffix} />
          </span>
          <span
            className="w-fit border border-gw-line-strong px-[0.45rem] py-[0.14rem] font-label text-[0.48rem] tracking-[0.16em] uppercase text-gw-dim"
            data-status={entry.state.status}
          >
            {STATUS_LABELS[entry.state.status]}
          </span>
        </div>
      </div>

      <p className="m-0 text-[0.82rem] leading-[1.55] text-gw-dim">{entry.mission}</p>

      <div className="mt-auto flex flex-col gap-2.5 pt-1">
        <div>
          <StoreButton href={prod.href}>
            {prod.href ? `Open ${entry.name} — Prod ↗` : `${entry.name} Prod — coming`}
          </StoreButton>
          <p className="mt-1.5 mb-0 font-label text-[0.55rem] leading-[1.55] tracking-[0.08em] text-gw-faint uppercase">
            Prod · {prod.note}
          </p>
        </div>
        <div>
          <StoreButton href={dev.href}>
            {dev.href ? `Open ${entry.name} Dev ↗` : `${entry.name} Dev — none yet`}
          </StoreButton>
          <p className="mt-1.5 mb-0 font-label text-[0.55rem] leading-[1.55] tracking-[0.08em] text-gw-faint uppercase">
            Dev · {dev.note}
          </p>
        </div>
      </div>
    </article>
  );
}

/**
 * App Store — all thirteen apps (the twelve enterprises + MeyGateway
 * itself), each with its production PWA and its dev build. A page
 * cannot install another origin's PWA, so every button opens the app
 * at home in a new tab, where that app's own install prompt appears.
 */
export default async function StorePage() {
  const states = await fetchEnterpriseStates();
  const entries: StoreEntry[] = [
    ...ENTERPRISES.map((enterprise) => ({
      key: enterprise.element,
      name: enterprise.name,
      suffix: enterprise.suffix,
      element: enterprise.element,
      mission: enterprise.mission,
      state: stateFor(states, enterprise),
    })),
    {
      key: "meygateway",
      name: "MeyGateway",
      suffix: "Gateway",
      element: "way" as Enterprise["element"],
      mission: "Awareness. Awaken. Transcend. — twelve enterprises, one founder pool.",
      state: { element: "way" as EnterpriseState["element"], status: "live" as const, liveUrl: SITE.url },
    },
  ];

  return (
    <section className="gw-section relative" aria-labelledby="gw-store-title">
      <div className="gw-container">
        <div className="mx-auto max-w-[62ch] text-center">
          <p className="gw-kicker justify-center">App Store</p>
          <h1 id="gw-store-title" className="gw-h2 mt-4">
            Thirteen apps. <em>Two doors each.</em>
          </h1>
          <p className="mx-auto mt-4 max-w-[58ch] text-gw-dim">
            Every Mey app installs as a PWA — but only from its own home. Pick a door:
            <strong className="text-gw-bone"> Prod</strong> opens the production app,
            <strong className="text-gw-bone"> Dev</strong> opens its dev build (fleet first,
            then localhost). Tap Install there.
          </p>
        </div>

        <div className="mt-[clamp(2.5rem,5vw,4rem)] grid grid-cols-[repeat(2,minmax(0,1fr))] border-t border-l border-gw-line min-[980px]:grid-cols-[repeat(3,minmax(0,1fr))] max-sm:grid-cols-[minmax(0,1fr)]">
          {entries.map((entry) => (
            <StoreCard key={entry.key} entry={entry} />
          ))}
        </div>

        <p className="mx-auto mt-8 max-w-[62ch] text-center text-[0.72rem] leading-[1.65] text-gw-faint">
          Dev builds install under the name “&lt;App&gt; Dev” once each app&apos;s dev
          manifest carries the suffix — until then they open under the plain app name.
          Fleet dev apps may show a waking-up placeholder for a few seconds.
        </p>
      </div>
    </section>
  );
}
