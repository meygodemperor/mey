import { MeyEye } from "@meygod/core";
import { getCult } from "../cults";
import { getCultLore } from "../lore";
import { getCultDepth } from "../depth";
import MeyCultName from "./MeyCultName";
import MeyCryptoName from "./MeyCryptoName";

export interface MeyCultControlProps {
  /** Cult canon id owning this control page. */
  cultId: string;
}

/**
 * MeyCultControl — the shared body of a cult's control page. Header (eye,
 * name, controls, intro), then the deep lore sections and the cult's tongue,
 * then a register CTA. This is where a visitor reads the world in full — the
 * landing is only the one-breath version.
 */
export default function MeyCultControl({ cultId }: MeyCultControlProps) {
  const cult = getCult(cultId);
  const lore = getCultLore(cultId);
  const depth = getCultDepth(cultId);

  return (
    <article className="relative z-10 mx-auto w-full max-w-[860px] px-6 pb-24 pt-8">
      <header className="flex flex-col items-center gap-4 text-center">
        <div className="relative w-[180px]">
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
            <span className="uppercase">{depth.controls}</span>
          </p>
          <h1 className="mt-2 text-4xl sm:text-5xl">
            <MeyCultName name={cult.name} color={cult.color} />
          </h1>
          <p className="mt-2 text-sm italic text-text-muted">{lore.creed}</p>
        </div>

        <p className="max-w-2xl text-sm leading-relaxed text-text">{depth.intro}</p>
      </header>

      <div className="mt-12 flex flex-col gap-9">
        {depth.sections.map((s) => (
          <section key={s.title}>
            <h2
              className="text-sm font-bold uppercase tracking-[0.18em]"
              style={{ fontFamily: "var(--font-heading)", color: cult.color }}
            >
              {s.title}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {s.lines.map((line) => (
                <li
                  key={line}
                  className="flex gap-3 text-sm leading-relaxed text-text-muted"
                >
                  <span aria-hidden="true" style={{ color: cult.color }}>
                    ◆
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div
        className="mt-12 rounded-xl border p-5"
        style={{ borderColor: `${cult.color}33`, background: "rgba(0,0,0,0.28)" }}
      >
        <p
          className="text-[10px] font-bold uppercase tracking-[0.22em]"
          style={{ fontFamily: "var(--font-mono)", color: cult.color }}
        >
          The tongue
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-text">
          {depth.tongue.map((t) => (
            <li key={t} className="italic">
              {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <a
          href={`/occult/initiate?cult=${cult.id}`}
          className="meycult-button meycult-button--accent meycult-button--md"
        >
          Start as {cult.name}
        </a>
        <a href="/" className="text-xs uppercase tracking-wider text-text-muted hover:text-text">
          Back to the cult →
        </a>
      </div>
    </article>
  );
}
