import { FESTIVAL } from "./festival";
import { AvatarHeroWordmark } from "./vendored/wordmark";

/**
 * FestivalLockup — the countdown page's own stack: the date tag over the
 * MeyAvatar wordmark, with the "Superhero Festival" sticker tucked up under
 * it at the canon −6°. Everything inside is em-relative; the caller sets one
 * font-size.
 */
export function FestivalLockup({ className = "" }: { className?: string }) {
  return (
    <div className={["mey-festival-lockup", className].filter(Boolean).join(" ")}>
      <AvatarHeroWordmark tag={FESTIVAL.day} />
      <span className="mey-festival-lockup__sticker">{FESTIVAL.short}</span>
    </div>
  );
}
