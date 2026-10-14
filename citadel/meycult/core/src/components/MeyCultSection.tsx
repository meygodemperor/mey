import { MeyEye } from "@meygod/core";
import type { MeyCultCanon } from "../cults";
import { getCultLore } from "../lore";
import MeyCultName from "./MeyCultName";
import MeyCryptoName from "./MeyCryptoName";

export interface MeyCultSectionProps {
  cult: MeyCultCanon;
  /** Emblem on the right instead of the left. */
  flip?: boolean;
  /** Position in the landing order — drives the background tint rhythm. */
  index?: number;
}

/**
 * MeyCultSection — one cult, told in two halves: **the lore** (who they are)
 * and **their part of the game** (the control they run). Reading the seven
 * sections is how the whole game gets explained. Conventional alternating
 * two-column layout, fully static — no sticky, no scroll reveal.
 */
export default function MeyCultSection({ cult, flip, index = 0 }: MeyCultSectionProps) {
  const lore = getCultLore(cult.id);

  const emblem = (
    <div className="flex w-full shrink-0 flex-col items-center gap-4 sm:w-[300px]">
      <div className="relative w-[200px] sm:w-[240px]">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${cult.color}22 0%, transparent 68%)`,
            filter: "blur(50px)",
          }}
          aria-hidden="true"
        />
        <MeyEye brand={cult.eye} fluid accent={cult.color} glow={cult.color} />
      </div>
      <p
        className="uppercase tracking-[0.25em] text-text-muted"
        style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
      >
        Virtue · {lore.virtue}
      </p>
    </div>
  );

  const content = (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <div className={flip ? "sm:text-right" : undefined}>
        <p
          className="tracking-[0.25em]"
          style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
        >
          <MeyCryptoName crypto={cult.crypto} color={cult.color} />{" "}
          <span className="uppercase text-text-muted">· {cult.verb}</span>
        </p>
        <h2 className="mt-1 text-4xl sm:text-5xl">
          <MeyCultName name={cult.name} color={cult.color} />
        </h2>
        <p className="mt-2 text-sm italic leading-relaxed text-text-muted">{lore.creed}</p>
      </div>

      <div className="flex flex-col gap-4">
        <Block label="The lore" color={cult.color}>
          <p className="text-sm leading-relaxed text-text-muted">{lore.doctrine}</p>
        </Block>
        <Block label={`Its part of the game — the ${cult.primary.label}`} color={cult.color}>
          <p className="text-sm leading-relaxed text-text">{lore.primaryDetail}</p>
        </Block>
      </div>

      <div className={`flex flex-wrap items-center gap-3 ${flip ? "sm:justify-end" : ""}`}>
        <a
          href={`/oracle/initiate?cult=${cult.id}`}
          className="meycult-button meycult-button--accent meycult-button--md"
        >
          Start as {cult.name}
        </a>
        <a
          href={`/${cult.primary.slug}`}
          className="text-xs uppercase tracking-wider text-text-muted hover:text-text"
        >
          Enter the {cult.primary.label} →
        </a>
      </div>
    </div>
  );

  return (
    <section
      id={`cult-${cult.id}`}
      data-tint={index % 4 < 2 ? "cult" : "plain"}
      className="meycult-section relative z-10 mx-auto w-full max-w-[1100px] px-6 py-14"
      style={index % 4 < 2 ? ({ "--tint": cult.color } as React.CSSProperties) : undefined}
    >
      <div
        className={`flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:gap-12 ${
          flip ? "sm:flex-row-reverse" : ""
        }`}
      >
        {emblem}
        {content}
      </div>
    </section>
  );
}

function Block({ label, color, children }: { label: string; color: string; children: React.ReactNode }) {
  return (
    <div
      className="rounded-xl border p-4"
      style={{ borderColor: `${color}33`, background: "rgba(0,0,0,0.28)" }}
    >
      <p
        className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.22em]"
        style={{ fontFamily: "var(--font-mono)", color }}
      >
        {label}
      </p>
      {children}
    </div>
  );
}
