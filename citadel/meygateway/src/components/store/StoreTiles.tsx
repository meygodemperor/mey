"use client";

import Link from "next/link";
import { useMemo } from "react";
import { MeyWordmark } from "@meymatrix/ui";
import {
  installChannelOrigins,
  type StoreEntryData,
} from "@/lib/store-data";
import { STATUS_LABELS } from "@/lib/status-types";
import {
  useCardInstallStates,
  useMeyInstallChannel,
} from "@/lib/useInstallChannel";
import { AppIcon } from "./AppIcon";
import { InstallButtons } from "./InstallButtons";

/**
 * StoreTiles — the storefront grid. Custom icon-led tiles (real app
 * icons first, per storefront law; the kit's MeyActionCard layout is
 * the inspiration, not the base). Each tile links to its discovery
 * page; install buttons open target origins with intent and report
 * back over the validated opener channel into live card states.
 */
export function StoreTiles({ entries }: { entries: StoreEntryData[] }) {
  const { states, mark } = useCardInstallStates();
  const origins = useMemo(() => installChannelOrigins(entries), [entries]);

  useMeyInstallChannel(origins, (app, outcome) => {
    const entry = entries.find((e) => e.name === app);
    if (entry) mark(entry.key, outcome);
  });

  return (
    <div className="mt-[clamp(2.5rem,5vw,4rem)] grid grid-cols-[repeat(2,minmax(0,1fr))] border-t border-l border-gw-line min-[980px]:grid-cols-[repeat(3,minmax(0,1fr))] max-sm:grid-cols-[minmax(0,1fr)]">
      {entries.map((entry) => (
        <article
          key={entry.key}
          className="flex flex-col gap-3 border-r border-b border-gw-line px-5 py-5"
          aria-label={`${entry.name} — ${STATUS_LABELS[entry.status]}`}
        >
          <div className="flex items-start gap-4">
            <Link href={`/store/${entry.slug}`} aria-label={`${entry.name} details`} className="flex-none">
              <AppIcon entry={entry} size={72} />
            </Link>
            <div className="flex min-w-0 flex-col gap-1.5 pt-1">
              <Link href={`/store/${entry.slug}`} className="text-base leading-none no-underline [&_.mey-wordmark]:leading-none">
                <MeyWordmark element={entry.element} name={entry.suffix} />
              </Link>
              <span
                className="w-fit border border-gw-line-strong px-[0.45rem] py-[0.14rem] font-label text-[0.48rem] tracking-[0.16em] uppercase text-gw-dim"
                data-status={entry.status}
              >
                {STATUS_LABELS[entry.status]}
              </span>
              {entry.isSelf ? (
                <span className="w-fit border border-gw-accent px-[0.45rem] py-[0.14rem] font-label text-[0.48rem] tracking-[0.16em] uppercase text-gw-accent-2">
                  This app
                </span>
              ) : null}
            </div>
          </div>

          <p className="m-0 text-[0.82rem] leading-[1.55] text-gw-dim">{entry.mission}</p>

          <div className="mt-auto pt-1">
            <InstallButtons
              entry={entry}
              installState={states[entry.key] ?? null}
              onInstallStart={(key) => mark(key, "installing")}
            />
          </div>
        </article>
      ))}
    </div>
  );
}

export default StoreTiles;
