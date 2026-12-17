"use client";

import type { ReactNode } from "react";
import { useMeyPwa } from "@meymatrix/pwa/react";
import { withInstallIntent } from "@/lib/targets";
import type { StoreEntryData } from "@/lib/store-data";
import type { CardInstallState } from "@/lib/useInstallChannel";

/** Open a target origin with install intent + a validated way back.
 * No `noopener` feature: the opener channel needs window.opener. */
function openWithIntent(baseUrl: string): string {
  const ret = encodeURIComponent(`${window.location.origin}/store`);
  const url = withInstallIntent(baseUrl);
  return `${url}${url.includes("?") ? "&" : "?"}return=${ret}`;
}

const btnCls =
  "gw-cta inline-flex cursor-pointer items-center gap-2 border border-gw-line-strong px-4 text-gw-bone no-underline transition-colors duration-150 hover:border-gw-accent hover:text-gw-accent-2";
const deadCls = btnCls + " cursor-not-allowed opacity-45";

function Door({
  label,
  note,
  onClick,
  disabled,
}: {
  label: string;
  note: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <div>
      {disabled || !onClick ? (
        <span className={deadCls} aria-disabled="true">
          {label}
        </span>
      ) : (
        <button type="button" className={btnCls} onClick={onClick}>
          {label}
        </button>
      )}
      <p className="mt-1.5 mb-0 font-label text-[0.55rem] leading-[1.55] tracking-[0.08em] text-gw-faint uppercase">
        {note}
      </p>
    </div>
  );
}

export function outcomeChip(state: CardInstallState): ReactNode {
  if (state === "installing") return "Installing… — finish in the app tab";
  if (state === "installed") return "Installed ✓";
  if (state === "dismissed") return "Dismissed — install any time";
  if (state === "instructions") return "See the app tab for install steps";
  return null;
}

/**
 * InstallButtons — three plainly-labelled doors on every store card:
 * - Download Prod: the install flow. Cross-origin it opens the app
 *   with install intent + return URL and its banner fires one tap
 *   later; same-origin (MeyGateway itself) it fires the native
 *   prompt right here — no navigation.
 * - Go to Site: simply opens the live site (new tab), no intent.
 * - Download Dev: the same install flow against the dev build
 *   (fleet first, localhost fallback).
 * Outcomes report back over the opener channel into the card chip.
 */
export function InstallButtons({
  entry,
  installState,
  onInstallStart,
}: {
  entry: StoreEntryData;
  installState: CardInstallState;
  onInstallStart: (key: string) => void;
}) {
  const pwa = useMeyPwa();
  const chip = outcomeChip(installState);

  const prodLive = entry.status === "live" && !!entry.liveUrl;
  const prodHost = entry.liveUrl?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const devBase =
    entry.fleetUrl ??
    (entry.devPort !== null ? `http://localhost:${entry.devPort}` : null);

  const openProdDownload = () => {
    if (!entry.liveUrl) return;
    onInstallStart(entry.key);
    window.open(openWithIntent(entry.liveUrl), "_blank");
  };
  const openDevDownload = () => {
    if (!devBase) return;
    onInstallStart(entry.key);
    window.open(openWithIntent(devBase), "_blank");
  };
  const openSite = () => {
    if (entry.isSelf) {
      window.location.href = "/";
      return;
    }
    if (entry.liveUrl) window.open(entry.liveUrl, "_blank");
  };

  return (
    <div className="flex flex-col gap-2.5">
      {entry.isSelf ? (
        <Door
          label="Download Prod"
          note={
            pwa.canInstall
              ? "Fires the install prompt right here — no navigation."
              : "You are in this app — install fires here when the browser offers it (see the banner), or from Settings."
          }
          onClick={
            pwa.canInstall
              ? () => {
                  onInstallStart(entry.key);
                  void pwa.install();
                }
              : undefined
          }
          disabled={!pwa.canInstall}
        />
      ) : (
        <Door
          label="Download Prod"
          note={
            prodLive
              ? `Opens ${prodHost} with the install banner up — tap Install there.`
              : "Not deployed yet — the dev build below is the way in."
          }
          onClick={prodLive ? openProdDownload : undefined}
          disabled={!prodLive}
        />
      )}
      <Door
        label="Download Dev"
        note={
          entry.fleetUrl
            ? `Opens ${entry.fleetUrl.replace("https://", "")} — dev fleet, may wake first; tap Install there.`
            : entry.devPort !== null
              ? `Opens localhost:${entry.devPort} — tap Install there.`
              : "No dev server registered yet."
        }
        onClick={devBase ? openDevDownload : undefined}
        disabled={!devBase}
      />
      <Door
        label="Go to Site"
        note={
          entry.isSelf
            ? "Back to the gate — this app's home."
            : prodLive
              ? `Opens ${prodHost} in a new tab — no install prompt.`
              : "No live site yet — opens its seat on The Twelve."
        }
        onClick={prodLive || entry.isSelf ? openSite : () => {
          window.location.href = `/twelve#${entry.key}`;
        }}
      />
      {chip ? (
        <p role="status" className="m-0 font-label text-[0.58rem] tracking-[0.14em] uppercase text-gw-accent-2">
          {chip}
        </p>
      ) : null}
    </div>
  );
}

export default InstallButtons;
