import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import { LeagueIntroductionDeck } from "@/components/presentations/LeagueIntroductionDeck";

export const metadata: Metadata = {
  title: "MeyHero League — Introduction",
  description:
    "MeyHero League first-gathering presentation: become the hero of your own life. A founding circle in Boston, Bellville — introduce, play, talk through real problems, and leave with this week's hero move.",
  alternates: { canonical: "/presentations/introduction" },
};

/**
 * /presentations/introduction — the League's first-meeting deck, built on
 * the kit MeySlideshow. Full-bleed standalone chrome (site nav hidden,
 * like /offline); the slideshow locks the viewport while mounted.
 */
export default function LeagueIntroductionPage() {
  return (
    <div className="league-deck-route">
      <MeyPageChrome fullBleed hideNav />
      <LeagueIntroductionDeck />
    </div>
  );
}
/* HMR probe 01:15:50 */
