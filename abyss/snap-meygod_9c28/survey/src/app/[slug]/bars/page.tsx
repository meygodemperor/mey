import { notFound } from "next/navigation";
import { getSurvey } from "@/surveys/registry";
import { BarCard } from "@/components/BarCard";
import { StoneLink } from "@/components/ui";

export default async function BarsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const bundle = getSurvey(slug);
  if (!bundle) notFound();
  return (
    <main className="relative z-10 mx-auto max-w-2xl px-5 py-16">
      <h1 className="section-title text-center">The crawl shortlist</h1>
      <p className="section-subtitle">20 crawl-friendly rooms. Start Barcadia 19:00, then drift Bree → Long → Kloof. Map-pin cards — tap through for real photos.</p>
      <div className="flex flex-col gap-4">
        {bundle.bars.map((b) => <BarCard key={b.slug} bar={b} />)}
      </div>
      <div className="flex justify-center mt-8">
        <StoneLink href={`/${slug}`}>Back to the altar</StoneLink>
      </div>
    </main>
  );
}
