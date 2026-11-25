import { Fragment } from "react";
import { MEY_CULTS } from "../cults";
import MeyCultHero from "./MeyCultHero";
import MeyCultInterlude from "./MeyCultInterlude";
import MeyCultSection from "./MeyCultSection";
import MeyCultDivider from "./MeyCultDivider";

export interface MeyCultLandingProps {
  /** Signed-in: hide the Initiate CTAs (you're already in). */
  authed?: boolean;
}

/**
 * MeyCultLanding — hero, manifesto, the "How it plays" break, then the
 * seven cult sections with glyph dividers pacing the descent.
 */
export default function MeyCultLanding({ authed = false }: MeyCultLandingProps) {
  const first = MEY_CULTS.slice(0, 4);
  const second = MEY_CULTS.slice(4);
  return (
    <>
      <MeyCultHero authed={authed} />
      <MeyCultInterlude />
      {first.map((cult, i) => (
        <Fragment key={cult.id}>
          {i > 0 && <MeyCultDivider />}
          <MeyCultSection cult={cult} flip={i % 2 === 1} index={i} authed={authed} />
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
            authed={authed}
          />
        </Fragment>
      ))}
    </>
  );
}
