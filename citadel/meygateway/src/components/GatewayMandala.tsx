"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MeyGateway, type MeyGatewayElement } from "@meymatrix/ui";
import { ENTERPRISES } from "@/lib/enterprises";
import {
  defaultVariant,
  eyeTarget,
  readStoredVariant,
  storeVariant,
  type GatewayVariant,
} from "@/lib/targets";
import { STATUS_LABELS, type EnterpriseState } from "@/lib/status-types";
import { VariantToggle } from "./VariantToggle";

export type SerializedStates = Partial<
  Record<MeyGatewayElement, { status: EnterpriseState["status"]; liveUrl?: string }>
>;

const byElement = new Map(ENTERPRISES.map((e) => [e.element, e]));

/**
 * GatewayMandala — the twelve-eye way mandala, first screen of the app.
 * The PROD | DEV toggle sits directly above it and decides where eye
 * clicks land: deployed subdomains (PROD) or workspace dev ports (DEV);
 * eyes with no live target in the chosen variant open their seat on
 * The Twelve instead of a dead URL.
 */
export function GatewayMandala({ states }: { states: SerializedStates }) {
  const [variant, setVariant] = useState<GatewayVariant>("prod");
  const touched = useRef(false);

  // Stored choice wins; otherwise the environment default (prod build →
  // PROD, localhost → DEV). Applied after mount so SSR/hydration agree —
  // but never over an explicit click that beat the mount effect.
  useEffect(() => {
    if (!touched.current) setVariant(readStoredVariant() ?? defaultVariant());
  }, []);

  const onVariant = (next: GatewayVariant) => {
    touched.current = true;
    setVariant(next);
    storeVariant(next);
  };

  const stateFor = (element: MeyGatewayElement): EnterpriseState | undefined => {
    const row = states[element];
    return row
      ? { element, status: row.status, liveUrl: row.liveUrl }
      : undefined;
  };

  const onSeat = (element: MeyGatewayElement) => {
    const target = eyeTarget(element, variant, stateFor(element));
    window.location.assign(target.href);
  };

  const seatLabel = (element: MeyGatewayElement) => {
    const enterprise = byElement.get(element);
    const state = stateFor(element);
    const target = eyeTarget(element, variant, state);
    const status = state ? STATUS_LABELS[state.status] : "";
    return `${enterprise?.name ?? element}${status ? ` — ${status}` : ""} (${target.detail})`;
  };

  const legend = useMemo(() => {
    if (variant === "prod") {
      const live = ENTERPRISES.filter(
        (e) => stateFor(e.element)?.status === "live",
      ).length;
      return `${live} of 12 deployed — tap an eye to open its live app; the rest open their seat on The Twelve.`;
    }
    const ports = ENTERPRISES.filter(
      (e) => eyeTarget(e.element, "dev", stateFor(e.element)).external,
    ).length;
    return `${ports} of 12 reachable in dev (fleet first, then localhost) — tap an eye to open it; the rest open their seat on The Twelve.`;
    // stateFor is stable per render from the serialized prop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, states]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-[min(92vw,360px)] flex-wrap items-center justify-between gap-3">
        <VariantToggle value={variant} onChange={onVariant} />
        <a
          href="/store"
          className="gw-cta inline-flex items-center border border-gw-accent bg-gw-accent px-4 text-white no-underline transition-colors duration-150 hover:bg-gw-accent-2"
        >
          Open the App Store →
        </a>
      </div>
      <div className="relative w-[min(92vw,360px)] [&::before]:pointer-events-none [&::before]:absolute [&::before]:inset-[-14%_-20%] [&::before]:bg-[radial-gradient(ellipse_at_50%_46%,color-mix(in_srgb,var(--mey-accent)_24%,transparent),transparent_66%)] [&::before]:blur-[8px] [&::before]:content-['']">
        <div className="relative mb-[0.65rem] flex justify-between gap-4 font-label text-[0.53rem] tracking-[0.21em] uppercase text-gw-faint">
          <span>The gate</span>
          <span>{variant === "prod" ? "Prod" : "Dev"}</span>
        </div>
        <MeyGateway
          fluid
          className="relative block w-full"
          label="The MeyGateway mandala — twelve enterprises, one body. Tap an eye to open its app."
          onSeat={onSeat}
          seatLabel={seatLabel}
        />
      </div>
      <p className="m-0 max-w-[52ch] text-center font-label text-[0.58rem] leading-[1.7] tracking-[0.14em] uppercase text-gw-dim">
        {legend}
      </p>
    </div>
  );
}

export default GatewayMandala;
