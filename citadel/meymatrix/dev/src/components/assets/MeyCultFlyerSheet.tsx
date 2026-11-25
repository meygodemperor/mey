import { MeyEye, MeyWordmark, MeyGlyphFrieze, MeyCultName, MeyCryptoName } from "@meymatrix/ui";
import { getCult, type MeyCultCanon } from "@meymatrix/ui/meycult";
import { GoldenTicket } from "./GoldenTicket";

/** The seven cults seated in the axial hexagon (sun origin): sun enthroned
 * centre, sky top, abyss bottom, the four element vertices around. */
const AXIAL: { slot: string; id: string }[] = [
  { slot: "top", id: "void" },
  { slot: "upperLeft", id: "illuminati" },
  { slot: "upperRight", id: "mandala" },
  { slot: "center", id: "god" },
  { slot: "lowerLeft", id: "masonry" },
  { slot: "lowerRight", id: "way" },
  { slot: "bottom", id: "cross" },
];

/** Shorter, flyer-sized "how it plays" beats. */
const BEATS = [
  {
    t: "Find the prophecy",
    d: "Browse markets shaped like Polymarket — every quest has a location. Make a prophecy on a quest and predict on the market.",
  },
  {
    t: "Build your hero",
    d: "Set tarot and socket relics — your build decides how the quest plays.",
  },
  {
    t: "Go on a quest",
    d: "Wager any coin on your build — do challenges for free rewards.",
  },
  {
    t: "Reap the spoils",
    d: "Better builds tilt the split, and your challenge also influences the pool. Win and level up, lose and feed the pot — first to join leads the cult.",
  },
];

function Beat({ b, n }: { b: { t: string; d: string }; n: number }) {
  return (
    <article className="mfly-beat">
      <span className="mfly-beat__n">{String(n).padStart(2, "0")}</span>
      <h3 className="mfly-beat__title">{b.t}</h3>
      <p className="mfly-beat__text">{b.d}</p>
    </article>
  );
}

export interface MeyCultFlyerSheetProps {
  /** The cult the ticket is for. */
  cult: MeyCultCanon;
  /** The registered Golden Ticket code printed on the band. */
  code: string;
}

/**
 * MeyCultFlyerSheet — the flyer's inner content (one A4 page), parameterised
 * by cult + code. Reused by the single preview and by the bulk print (one
 * sheet per registered ticket).
 */
export function MeyCultFlyerSheet({ cult, code }: MeyCultFlyerSheetProps) {
  return (
    <>
      <header className="mfly-hero">
        <span className="mfly-eye">
          <MeyEye element="fire" crop emblem accent="#c08400" glow="#c08400" fluid />
        </span>
        <span className="mfly-titlewrap">
          <MeyWordmark element="fire" className="mfly-wordmark" />
          <span className="mfly-tag">The call sheet</span>
        </span>
        <div className="mfly-box colorable">
          <p className="mfly-tagline">Where Foresight Becomes Fortune</p>
          <p className="mfly-lede">
            Gamified Prediction Markets on the Blockchain. Prediction markets are boring — we made them an MMORPG.
          </p>
        </div>
      </header>

      <div className="mfly-mid">
        <div className="mfly-beats" aria-label="How it plays (1–2)">
          {BEATS.slice(0, 2).map((b, i) => (
            <Beat key={b.t} b={b} n={i + 1} />
          ))}
        </div>

        <section className="mfly-axial" aria-label="The seven cults">
          {AXIAL.map(({ slot, id }) => {
            const c = getCult(id);
            return (
              <figure key={id} className="mfly-cult" data-slot={slot}>
                <span className="mfly-cult__eye">
                  <MeyEye element={c.element} emblem glow={false} fluid />
                </span>
                <MeyCultName name={c.name} color={c.color} className="mfly-cult__name" />
              </figure>
            );
          })}
        </section>

        <div className="mfly-beats" aria-label="How it plays (3–4)">
          {BEATS.slice(2).map((b, i) => (
            <Beat key={b.t} b={b} n={i + 3} />
          ))}
        </div>
      </div>

      <section className="mfly-access colorable" aria-label="Early access">
        <span className="mfly-access__arrow" aria-hidden="true" />

        <div className="mfly-access__main">
          <div className="mfly-access__left">
            <MeyGlyphFrieze count={12} size={12} color="#c08400" className="mfly-access__frieze" />
            <ol className="mfly-access__steps">
              <li className="mfly-step">
                <span className="mfly-step__n">1</span>
                <div className="mfly-step__body">
                  <h3 className="mfly-step__title">Take the mark</h3>
                  <p className="mfly-step__text">Create your account.</p>
                </div>
              </li>
              <li className="mfly-step">
                <span className="mfly-step__n">2</span>
                <div className="mfly-step__body">
                  <h3 className="mfly-step__title">Choose your cult</h3>
                  <p className="mfly-step__text">Pick your allegiance.</p>
                </div>
              </li>
              <li className="mfly-step">
                <span className="mfly-step__n">3</span>
                <div className="mfly-step__body">
                  <h3 className="mfly-step__title">Claim your coin</h3>
                  <p className="mfly-step__text">Redeem your Golden Ticket below.</p>
                </div>
              </li>
            </ol>
            <MeyGlyphFrieze count={12} size={12} color="#c08400" className="mfly-access__frieze" />
          </div>

          <div className="mfly-access__right">
            <h2 className="mfly-access__title">Register for Early Access</h2>
            <p className="mfly-access__sub">Register now and these are yours.</p>
            <ul className="mfly-access__bonus">
              <li>
                <b>2</b> booster packs
              </li>
              <li>
                <b>222</b> <MeyCryptoName crypto={cult.crypto} color={cult.color} />
              </li>
              <li>
                <b>+222</b> <MeyCryptoName crypto={cult.crypto} color={cult.color} /> on app install
              </li>
            </ul>
            <p className="mfly-access__unveil">
              <span>The Unveil</span>
              <strong>Fri 23 Oct 2026 · 19:00 SAST</strong>
            </p>
          </div>
        </div>

        <span className="mfly-access__arrow" aria-hidden="true" />
      </section>

      <GoldenTicket cult={cult} code={code} />
    </>
  );
}
