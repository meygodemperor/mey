import Link from "next/link";
import type { Metadata } from "next";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { getCatalogue } from "@/lib/server-data";
import { myProfile } from "@/lib/session";
import { FactoryTabs } from "@/components/seat/FactoryTabs";
import CatalogueTools from "@/components/factory/CatalogueTools";
import { formatCents, type ItemRow } from "@/lib/board-types";

export const metadata: Metadata = {
  title: "Catalogue",
  description: "The MeyFoundry gadget and suit catalogue — every build the first fabrication factory can make.",
  alternates: { canonical: "/catalogue" },
};

function photoLabel(item: ItemRow): string {
  if (item.photo_source === "commons") return `Commons illustration · ${item.photo_credit}`;
  if (item.photo_source === "upload") return `Builder photo · ${item.photo_credit || "MeyFoundry uploads bucket"}`;
  return "No photo yet — builder photo welcome";
}

export default async function CataloguePage() {
  const [items, profile] = await Promise.all([getCatalogue(), myProfile()]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-16 sm:pt-40">
      <FactoryTabs />
      <MeyPageHeader
        eye="earth"
        kicker="earth · haven · equipment"
        title="The Catalogue"
        description={
          <p>
            Every gadget and suit the factory can build. Photos say where they came from:
            builder uploads, labelled Wikimedia Commons illustrations with credit, or an honest
            spec plate where no photo exists yet.
          </p>
        }
        actions={
          <span className="flex flex-wrap gap-2">
            <Link href="/shelves">
              <MeyButton variant="outline">Factory shelves</MeyButton>
            </Link>
            <Link href="/orders">
              <MeyButton>Commission a build</MeyButton>
            </Link>
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <MeyCard key={item.id} className="overflow-hidden">
            {item.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.photo_url} alt={item.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
            ) : (
              <div className="earth-grid flex aspect-[4/3] flex-col items-center justify-center gap-2 px-6 text-center">
                <span className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
                  Spec plate — no photo yet
                </span>
                <span className="font-mono text-sm font-bold">{item.name}</span>
              </div>
            )}
            <div className="p-5">
              <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--mey-accent)" }}>
                {item.kind}
              </p>
              <h2 className="mt-1 font-heading text-xl font-semibold">{item.name}</h2>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{item.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {Object.entries(item.specs ?? {}).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-full border px-2 py-0.5 font-mono text-[0.68rem]"
                    style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
                  >
                    {k}: {v}
                  </span>
                ))}
              </div>
              <p className="mt-3 font-mono text-base font-bold">{formatCents(item.price_cents)}</p>
              <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>{photoLabel(item)}</p>
            </div>
          </MeyCard>
        ))}
        {items.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>The shelves are empty — catalogue the first build below.</p>
        ) : null}
      </div>

      {profile ? (
        <CatalogueTools items={items} />
      ) : (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/catalogue" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
            Sign in
          </Link>{" "}
          to catalogue new builds and attach builder photos.
        </p>
      )}
    </main>
  );
}
