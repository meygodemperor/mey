import type { CSSProperties } from "react";
import { MeyEye, MeyGlyph, MeyWordmark } from "@meymatrix/ui";
import {
  FUND_EQUITY,
  enterpriseAccent,
  type Enterprise,
} from "@/lib/enterprises";
import { SITE } from "@/lib/site";
import { paypalHref } from "@/lib/funding";
import { STATUS_LABELS, type EnterpriseState } from "@/lib/status";
import { GodEmperorText } from "@/components/brand/GodEmperorName";
import { FoundingButton } from "./FoundingButton";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export interface EnterpriseSectionProps {
  enterprise: Enterprise;
  index: number;
  /** Honest deployment state from `meygateway_enterprise_status`. */
  state?: EnterpriseState;
}

/** One enterprise: eye on alternating sides, mission + vision + pitch. */
export function EnterpriseSection({ enterprise, index, state }: EnterpriseSectionProps) {
  const accent = enterpriseAccent(enterprise);
  const side = index % 2 === 0 ? "right" : "left";
  const vars = {
    "--accent": accent,
    "--accent-ink": `color-mix(in srgb, ${accent} 62%, #ffffff)`,
  } as CSSProperties;
  const fundNote =
    enterprise.fundNote ??
    `PayPal item: ${enterprise.name}. If it does not carry over, write “${enterprise.name}” in the note.`;

  return (
    <article
      id={enterprise.element}
      className="gw-ent"
      data-side={side}
      style={vars}
      aria-labelledby={`${enterprise.element}-title`}
    >
      <div className="gw-container relative grid items-center gap-[clamp(2.25rem,5vw,4rem)] min-[980px]:grid-cols-[minmax(0,1.03fr)_minmax(0,0.77fr)] min-[980px]:gap-[clamp(3rem,6vw,6rem)]">
        <div className="gw-rise max-w-[620px]">
          <div className="flex items-center gap-[0.85rem] font-label text-[0.57rem] tracking-[0.19em] uppercase text-gw-faint">
            <span className="text-[var(--accent-ink,var(--color-gw-accent-2))]">
              {String(index + 1).padStart(2, "0")} / 12
            </span>
            <span className="border border-[color-mix(in_srgb,var(--accent)_38%,transparent)] px-[0.52rem] py-[0.24rem] text-[var(--accent-ink,var(--color-gw-accent-2))]">{enterprise.layer}</span>
            {state ? (
              <span
                className="border border-gw-line-strong px-[0.52rem] py-[0.24rem] text-gw-dim"
                data-status={state.status}
              >
                {STATUS_LABELS[state.status]}
              </span>
            ) : null}
          </div>

          <h2 id={`${enterprise.element}-title`} className="mt-4 font-heading text-[clamp(2.5rem,5vw,4.1rem)] leading-[0.96] font-bold tracking-[-0.025em] [&_.mey-wordmark]:leading-none">
            <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
          </h2>

          <div className="my-[1.4rem_1.6rem] h-px bg-[linear-gradient(90deg,var(--accent),transparent_72%)] opacity-55" aria-hidden="true" />

          <dl className="m-0 grid gap-[1.35rem] min-[620px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[620px]:gap-x-[1.6rem]">
            <div>
              <dt className="flex flex-wrap items-baseline gap-x-[0.6rem] gap-y-[0.2rem] font-label text-[0.56rem] tracking-[0.19em] uppercase text-[var(--accent-ink,var(--color-gw-accent-2))]">First Mission</dt>
              <dd className="mt-[0.55rem] font-heading text-[clamp(1rem,1.35vw,1.18rem)] leading-[1.35] font-medium tracking-[-0.005em] text-gw-bone">{enterprise.mission}</dd>
            </div>
            <div>
              <dt className="flex flex-wrap items-baseline gap-x-[0.6rem] gap-y-[0.2rem] font-label text-[0.56rem] tracking-[0.19em] uppercase text-[var(--accent-ink,var(--color-gw-accent-2))]">Vision</dt>
              <dd className="mt-[0.55rem] font-heading text-[clamp(1rem,1.35vw,1.18rem)] leading-[1.35] font-medium tracking-[-0.005em] text-gw-bone">{enterprise.vision}</dd>
            </div>
          </dl>

          <p className="mt-[1.65rem] max-w-[58ch] text-[0.98rem] leading-[1.72] text-gw-dim">{enterprise.pitch}</p>

          <p className="mt-[1.35rem] border-t border-gw-line pt-[0.95rem] text-[0.79rem] leading-[1.55] text-gw-dim [&_span]:mr-[0.45rem] [&_span]:font-label [&_span]:text-[0.54rem] [&_span]:tracking-[0.17em] [&_span]:uppercase [&_span]:text-[var(--accent-ink,var(--color-gw-accent-2))]">
            <span>Founding round</span>{" "}
            <GodEmperorText text={enterprise.foundingRound} />
          </p>

          <p className="mt-[0.7rem] font-label text-[0.55rem] tracking-[0.14em] uppercase text-gw-faint [&_strong]:font-medium [&_strong]:text-[var(--accent-ink,var(--color-gw-accent-2))]">
            <strong>{FUND_EQUITY}% equity</strong> ·{" "}
            <strong>{USD.format(enterprise.raise)} founding raise</strong>
          </p>

          <div className="mt-[1.1rem] border border-gw-line border-l-2 border-l-[var(--accent-ink,var(--color-gw-accent-2))] bg-[color-mix(in_srgb,var(--accent)_5%,transparent)] px-4 py-[0.95rem]">
            <p className="m-0 font-label text-[0.52rem] tracking-[0.19em] uppercase text-[var(--accent-ink,var(--color-gw-accent-2))]">{SITE.seeding.kicker}</p>
            <p className="mt-[0.3rem] font-heading text-[1rem] leading-[1.2] font-semibold text-gw-bone">{enterprise.seedingReward}</p>
            <p className="mt-[0.35rem] text-[0.74rem] leading-[1.6] text-gw-dim">
              {enterprise.seedingRewardDetail}
            </p>
            <p className="mt-[0.55rem] font-label text-[0.52rem] leading-[1.6] tracking-[0.1em] uppercase text-gw-faint">{SITE.seeding.note}</p>
          </div>

          <div className="mt-[1.6rem] flex flex-wrap items-center gap-[0.85rem]">
            {state?.status === "live" && state.liveUrl ? (
              <FoundingButton
                label={`Visit ${enterprise.name} ↗`}
                note={`Live at ${state.liveUrl.replace("https://", "")}`}
                href={state.liveUrl}
                accent={accent}
                ink={enterprise.ink}
                variant="default"
                className="mt-[1.35rem] border-t border-gw-line pt-[0.95rem] text-[0.79rem] leading-[1.55] text-gw-dim"
                noteClassName="mr-[0.45rem] text-[0.54rem] tracking-[0.17em] text-[var(--accent-ink,var(--color-gw-accent-2))]"
              />
            ) : null}
            <FoundingButton
              label={`Fund ${enterprise.name}`}
              note={fundNote}
              href={paypalHref(enterprise.name)}
              accent={accent}
              ink={enterprise.ink}
              className="mt-[1.35rem] border-t border-gw-line pt-[0.95rem] text-[0.79rem] leading-[1.55] text-gw-dim"
              noteClassName="mr-[0.45rem] text-[0.54rem] tracking-[0.17em] text-[var(--accent-ink,var(--color-gw-accent-2))]"
            />
          </div>
        </div>

        <div className={`gw-rise relative flex w-[min(100%,372px)] flex-col items-center justify-self-center ${side === "left" ? "min-[980px]:order-[-1]" : ""} [&::after]:pointer-events-none [&::after]:absolute [&::after]:top-[47%] [&::after]:left-1/2 [&::after]:aspect-square [&::after]:w-[126%] [&::after]:-translate-x-1/2 [&::after]:-translate-y-1/2 [&::after]:rounded-full [&::after]:border [&::after]:border-[color-mix(in_srgb,var(--accent)_20%,transparent)] [&::after]:opacity-45 [&::after]:content-[''] [&_.mey-eye]:relative [&_.mey-eye]:z-[1]`}>
          <span className="absolute top-[45%] left-1/2 w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-7 text-accent opacity-[0.055] pointer-events-none" aria-hidden="true">
            <MeyGlyph element={enterprise.element} fluid />
          </span>
          <MeyEye
            element={enterprise.element}
            crop
            fluid
            glow={`${accent}66`}
            label={`${enterprise.name} eye`}
          />
          <p className="relative z-[1] mt-[1.1rem] font-label text-[0.53rem] tracking-[0.22em] uppercase text-gw-faint">
            {enterprise.suffix} · {enterprise.layer}
          </p>
        </div>
      </div>
    </article>
  );
}

export default EnterpriseSection;
