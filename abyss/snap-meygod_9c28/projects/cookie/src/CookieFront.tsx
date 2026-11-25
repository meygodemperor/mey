import { FestivalHero, Sigil } from "@meygod/core";
import {
  COOKIE_BADGES,
  COOKIE_FOOTER,
  COOKIE_TAGLINE,
} from "./cookie";

/**
 * CookieFront — same component as /festival hero (FestivalHero):
 * sigil + BrandName (MeyGOD) + godWord COOKIE in Ruthless red + tagline.
 * Only the copy differs: badges + footer replace countdown/share context.
 */
export default function CookieFront() {
  return (
    <FestivalHero
      godWord="COOKIE"
      tagline={COOKIE_TAGLINE}
      dateLine={COOKIE_FOOTER}
      shareTitle="MeyGOD COOKIE — 66mg CBD. The awakening you can taste."
      shareUrl="https://meygod.com/festival"
      sigil={
        <div className="flex flex-col items-center mt-8">
          <div className="w-[200px] sm:w-[400px] mb-1">
            <Sigil size={160} />
          </div>
        </div>
      }
      extraCta={
        <div className="flex flex-wrap justify-center gap-2">
          {COOKIE_BADGES.map((b) => (
            <span
              key={b}
              className="text-[10px] uppercase tracking-[0.25em] px-3 py-1 rounded-full border border-line"
            >
              {b}
            </span>
          ))}
        </div>
      }
    />
  );
}
