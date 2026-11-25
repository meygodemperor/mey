import { MeyHeroWordmark } from "@meymatrix/ui";
import { FESTIVAL } from "./mock-data";

/**
 * FestivalLockup — the festival's identity worn exactly as the countdown page
 * wears it: the date tag above the MeyAvatar wordmark, the "Superhero
 * Festival" sticker tucked up under it at the canon −6°. Every size inside is
 * em-relative, so the caller only sets a font-size.
 */
export function FestivalLockup({ className }: { className?: string }) {
  return (
    <div className={["mey-festival-lockup", className].filter(Boolean).join(" ")}>
      <MeyHeroWordmark element="sun" tag={FESTIVAL.day} caption={null} />
      <span className="mey-festival-lockup__sticker">{FESTIVAL.short}</span>
    </div>
  );
}
