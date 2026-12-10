/**
 * The festival sticker — the paper caption box that used to read "One day ·
 * every hero". It is the same canon sticker the kit draws under the lockup
 * (white paper, 2px ink frame, 8px radius, hard offset shadow, −6° tilt, mono
 * caps), ruled here so the countdown can run it oversized without fighting the
 * kit's own stylesheet.
 *
 * `aria-hidden` because the page's real heading lives in an `sr-only` h1.
 */
export default function FestivalSticker({ className = "" }: { className?: string }) {
  return (
    <p
      aria-hidden="true"
      className={[
        "relative z-10 inline-block -rotate-6 rounded-[8px] border-2 border-av-ink bg-white whitespace-nowrap",
        "px-[0.7em] py-[0.38em] font-mono leading-none font-bold tracking-[0.2em] text-av-ink uppercase",
        "shadow-[4px_4px_0_var(--mey-text)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      Superhero Festival
    </p>
  );
}
