import type { ReactNode } from "react";
import { MeyEye } from "@meygod/core";
import type { MeyCultCanon } from "../cults";
import MeyCultName from "./MeyCultName";
import MeyCryptoName from "./MeyCryptoName";

export interface MeyControlShellProps {
  /** The canon cult that owns this control. */
  cult: MeyCultCanon;
  /** One-line statement of what this control is (e.g. `depth.intro`). */
  intro: string;
  /** Eyebrow controls list, e.g. "Treasury · Comments". */
  controls?: string;
  /** Interactive tab bar (rendered between the header and the body). */
  tabs?: ReactNode;
  children: ReactNode;
}

/**
 * MeyControlShell — the shared frame for a cult's control page: the owner's
 * eye and name, the controls eyebrow, the intro, a tab bar, then the body.
 * Stone-tablet header over a denser console body.
 */
export default function MeyControlShell({
  cult,
  intro,
  controls,
  tabs,
  children,
}: MeyControlShellProps) {
  const controlsLabel =
    controls ?? `${cult.primary.label} · ${cult.secondary.label}`;

  return (
    <article className="relative z-10 mx-auto w-full max-w-[960px] px-6 pb-24 pt-8">
      <header className="flex flex-col items-center gap-4 text-center">
        <div className="relative w-[160px]">
          <div
            className="absolute inset-0 -z-10"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${cult.color}22 0%, transparent 68%)`,
              filter: "blur(46px)",
            }}
            aria-hidden="true"
          />
          <MeyEye brand={cult.eye} fluid accent={cult.color} glow={cult.color} />
        </div>

        <div>
          <p
            className="tracking-[0.25em] text-text-muted"
            style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
          >
            <MeyCryptoName crypto={cult.crypto} color={cult.color} /> ·{" "}
            <span className="uppercase">{controlsLabel}</span>
          </p>
          <h1 className="mt-2 text-4xl sm:text-5xl">
            <MeyCultName name={cult.name} color={cult.color} />
          </h1>
        </div>

        <p className="max-w-2xl text-sm leading-relaxed text-text">{intro}</p>
      </header>

      {tabs && <div className="mt-8">{tabs}</div>}

      <div className="mt-6">{children}</div>
    </article>
  );
}
