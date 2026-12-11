import Link from "next/link";
import { MeyEye } from "@meymatrix/ui";
import HeroAvatar from "./HeroAvatar";
import ReactionBar from "./ReactionBar";
import { formatDateShort, formatNumber } from "@/lib/format";
import type { DeedView } from "@/lib/types";

/** A deed as a black ink panel floating on the red ground (deck phone mocks). */
export default function DeedCard({
  deed,
  myHeroId,
  showStory = true,
}: {
  deed: DeedView;
  myHeroId: string | null;
  showStory?: boolean;
}) {
  return (
    <article
      className="overflow-hidden rounded-[18px] border-2"
      style={{
        background: "var(--mey-surface)",
        color: "var(--mey-text)",
        borderColor: "var(--mey-line-strong)",
        boxShadow: "var(--mey-shadow)",
      }}
    >
      <div className="relative">
        {deed.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={deed.photo.url} alt={deed.title} className="h-52 w-full object-cover" loading="lazy" />
        ) : (
          <div className="pow-halftone grid h-52 place-items-center" style={{ background: "var(--mey-bg)" }}>
            <MeyEye element="burst" size={110} emblem crop />
          </div>
        )}
        <span
          className="absolute top-3 left-3 rounded-full border-2 px-3 py-1 font-mono text-[0.68rem] font-black tracking-[0.14em] uppercase"
          style={{
            background: "var(--mey-accent)",
            color: "var(--mey-accent-ink)",
            borderColor: "var(--mey-text)",
            boxShadow: "3px 3px 0 rgba(20,6,9,0.9)",
          }}
        >
          {deed.category}
        </span>
        <span
          className="absolute top-3 right-3 rounded-full border-2 px-3 py-1 font-mono text-[0.68rem] font-black tracking-[0.14em] uppercase"
          style={{ background: "#140609", color: "#ffb300", borderColor: "#ffb300" }}
        >
          Impact +{formatNumber(deed.impact_points)}
        </span>
      </div>
      <div className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Link href={`/heroes/${deed.hero.slug}`} aria-label={deed.hero.display_name} className="shrink-0">
            <HeroAvatar hero={deed.hero} size={44} />
          </Link>
          <div className="min-w-0">
            <Link
              href={`/heroes/${deed.hero.slug}`}
              className="block truncate text-base font-bold"
              style={{ fontFamily: "var(--mey-font-heading)", letterSpacing: "0.02em" }}
            >
              {deed.hero.display_name}
            </Link>
            <p className="m-0 truncate text-xs" style={{ color: "var(--mey-text-muted)" }}>
              {deed.hero.title_line} · {formatDateShort(deed.created_at)}
            </p>
          </div>
        </div>
        <Link href={`/deed/${deed.id}`} className="mt-3 block">
          <h3
            className="m-0 text-xl leading-tight font-bold uppercase"
            style={{ fontFamily: "var(--mey-font-heading)", letterSpacing: "0.01em" }}
          >
            {deed.title}
          </h3>
        </Link>
        {showStory && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
            {deed.story}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ReactionBar
            deedId={deed.id}
            heroId={deed.hero_id}
            myHeroId={myHeroId}
            supports={deed.supports}
            inspired={deed.inspired}
            myReactions={deed.myReactions}
          />
          <Link
            href={`/deed/${deed.id}`}
            className="font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase underline underline-offset-4"
            style={{ color: "var(--mey-accent2)" }}
          >
            Read the deed
          </Link>
        </div>
        {deed.photo?.credit && (
          <p className="mt-3 mb-0 truncate font-mono text-[0.62rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
            {deed.photo.credit}
          </p>
        )}
      </div>
    </article>
  );
}
