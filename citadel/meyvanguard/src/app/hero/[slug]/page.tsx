import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MeyCard } from "@meymatrix/ui";
import DirectionHeader from "@/components/DirectionHeader";
import HeroCardView from "@/components/HeroCard";
import { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import { getHeroCard } from "@/lib/server-data";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const card = await getHeroCard(slug);
  if (!card) return { title: "Hero not found" };
  return {
    title: `${card.displayName} — Hero Card`,
    description: `${card.displayName} (${card.handle}) — rank ${card.rank}, ${card.points} points from ${card.verifiedActs} verified acts in ${card.wardName}.`,
    alternates: { canonical: `/hero/${card.slug}` },
  };
}

/**
 * The public Hero Card — /hero/<slug> is the one public page under a
 * guarded prefix: avatar, ledger-derived rank, badges, stewardship
 * offices and the deed timeline, readable signed-out.
 */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = await getHeroCard(slug);
  if (!card) notFound();
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.sun,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.sun,
  } as React.CSSProperties;
  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="sun"
        title="Hero Card"
        accentLine={`${card.displayName} · rank ${card.rank} ${card.rankTitle}`}
        intro="The open ledger doesn't hide: acts, endorsements and points, verified in public."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <HeroCardView card={card} />
        <MeyCard className="p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
            Deed timeline
          </p>
          {card.acts.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No acts on the ledger yet.</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {card.acts.map((a) => (
                <li key={a.id} className="border-t pt-3" style={{ borderColor: "var(--mey-line)" }}>
                  <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }}>
                    {a.title}{" "}
                    <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
                      style={a.status === "verified" ? { background: "rgba(22,163,74,.18)", color: "#16a34a" } : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                      {a.status}
                    </span>
                  </p>
                  <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {a.kind} · {a.points} pts · {a.endorsements}/{a.quorum} endorsements · {a.createdLabel}
                    {a.campaignTitle ? ` · ${a.campaignTitle}` : ""}
                  </p>
                  {a.detail && <p className="mt-0.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>{a.detail}</p>}
                </li>
              ))}
            </ul>
          )}
        </MeyCard>
        <p className="text-center text-xs" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/hero" className="underline underline-offset-4">Your own Hero seat →</Link>
        </p>
      </div>
    </section>
  );
}
