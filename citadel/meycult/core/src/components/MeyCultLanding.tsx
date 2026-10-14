import { Fragment } from "react";
import { MEY_CULTS } from "../cults";
import MeyCultHero from "./MeyCultHero";
import MeyCultIndex from "./MeyCultIndex";
import MeyCultSteps from "./MeyCultSteps";
import MeyCultInterlude from "./MeyCultInterlude";
import MeyCultSection from "./MeyCultSection";
import MeyCultDivider from "./MeyCultDivider";

/**
 * MeyCultLanding — hero, manifesto, seven-seals index, then the seven
 * cult sections split into two movements by the interlude, with glyph
 * dividers pacing the descent.
 */
export default function MeyCultLanding() {
  const first = MEY_CULTS.slice(0, 4);
  const second = MEY_CULTS.slice(4);
  return (
    <>
      <MeyCultHero />
      <section
        aria-label="What this is"
        className="relative z-10 mx-auto w-full max-w-[800px] px-6 pb-6 pt-2 text-center"
      >
        <p className="text-xl font-light leading-relaxed text-text-muted sm:text-2xl">
          Prediction markets are boring.{" "}
          <span className="text-white">We made them an RPG.</span>
        </p>
        <p className="mt-2 text-sm text-text-muted">
          Seven cults. Seven cryptos. One prophecy. Pick your cult — the rest follows.
        </p>
      </section>
      <MeyCultSteps />
      <MeyCultIndex />
      {first.map((cult, i) => (
        <Fragment key={cult.id}>
          {i > 0 && <MeyCultDivider />}
          <MeyCultSection cult={cult} flip={i % 2 === 1} index={i} />
        </Fragment>
      ))}
      <MeyCultDivider />
      {second.map((cult, i) => (
        <Fragment key={cult.id}>
          {i > 0 && <MeyCultDivider />}
          <MeyCultSection
            cult={cult}
            flip={(i + first.length) % 2 === 1}
            index={i + first.length}
          />
        </Fragment>
      ))}
      <MeyCultDivider />
      <MeyCultInterlude />
    </>
  );
}
