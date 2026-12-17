import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { getCatalogue, getHomeStats } from "@/lib/server-data";
import { formatCents } from "@/lib/board-types";
import { formatNumber } from "@/lib/format";
import type { ItemRow } from "@/lib/board-types";

function photoLabel(item: ItemRow): string {
  if (item.photo_source === "commons") return "Commons illustration";
  if (item.photo_source === "upload") return "Builder photo";
  return "No photo yet";
}

export default async function Home() {
  const [stats, catalogue] = await Promise.all([getHomeStats(), getCatalogue()]);
  const featured = catalogue.slice(0, 3);
  const stat = (n: number | undefined) => (stats ? formatNumber(n ?? 0) : "—");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 pb-14 pt-36 sm:pt-40">
      <section className="earth-grid rounded-2xl px-6 py-12 text-center sm:px-12">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] opacity-70">
          MeyFoundry · earth · equipment layer
        </p>
        <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">
          Superhero Gadgets <span className="earth-gradient">&amp; Suits.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed opacity-80">
          The first fabrication factory. Catalogue the gear, commission the build, reserve the
          stock, fire the forge, pass quality check, deliver it to the hero — every number on
          the floor derived from the materials ledger, never typed twice.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/catalogue">
            <MeyButton>Browse the catalogue</MeyButton>
          </Link>
          <Link href="/orders">
            <MeyButton variant="outline">Enter the workshop</MeyButton>
          </Link>
          <Link href="/forge">
            <MeyButton variant="ghost">Open the 3D forge</MeyButton>
          </Link>
        </div>
      </section>

      <section aria-label="Factory numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MeyCard className="p-5">
          <p className="font-heading text-3xl font-semibold">{stat(stats?.items)}</p>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>catalogue builds</p>
        </MeyCard>
        <MeyCard className="p-5">
          <p className="font-heading text-3xl font-semibold">{stats ? formatCents(stats.stock_value_cents) : "—"}</p>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>stock on hand (ledger-derived)</p>
        </MeyCard>
        <MeyCard className="p-5">
          <p className="font-heading text-3xl font-semibold">{stat(stats?.orders_open)}</p>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>orders on the floor</p>
        </MeyCard>
        <MeyCard className="p-5">
          <p className="font-heading text-3xl font-semibold">{stats ? `${stat(stats.low_stock_count)} / ${stat(stats.materials)}` : "—"}</p>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>materials at reorder point</p>
        </MeyCard>
      </section>

      <section>
        <h2 className="font-heading text-3xl font-semibold">From the catalogue</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {featured.map((item) => (
            <MeyCard key={item.id} className="overflow-hidden">
              {item.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photo_url} alt={item.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
              ) : (
                <div className="earth-grid flex aspect-[4/3] items-center justify-center font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
                  Spec plate — no photo yet
                </div>
              )}
              <div className="p-5">
                <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--mey-accent)" }}>
                  {item.kind} · {photoLabel(item)}
                </p>
                <h3 className="mt-1 font-heading text-xl font-semibold">{item.name}</h3>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{item.description}</p>
                <p className="mt-3 font-mono text-sm font-bold">{formatCents(item.price_cents)}</p>
              </div>
            </MeyCard>
          ))}
          {featured.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>The catalogue shelves are being stocked.</p>
          ) : null}
        </div>
        <p className="mt-4">
          <Link href="/catalogue" className="font-mono text-xs font-bold uppercase tracking-[0.14em] underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
            Full catalogue →
          </Link>
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Design", body: "A hero commissions a build with its bill of materials. Nothing is reserved yet — the design is just paper." },
          { title: "Reserve → Forge", body: "The forgemaster reserves lots against the order, then consumption books when the build hits the bench. Stock moves in the ledger, atomically with the flip." },
          { title: "Quality check", body: "Every build passes the bench before it ships. Fail it and it goes back in the forge — the history keeps both stamps." },
          { title: "Delivered + loadout", body: "Handed to the hero and planned into a loadout: worn, carried, stowed. Costs roll up from the ledger, per order." },
        ].map((f) => (
          <MeyCard key={f.title} className="p-5">
            <h3 className="font-heading text-xl font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed opacity-75">{f.body}</p>
          </MeyCard>
        ))}
      </section>

      <section className="earth-grid rounded-2xl px-6 py-10 text-center sm:px-12">
        <h2 className="font-heading text-3xl font-semibold">Design the hero before you build the gear.</h2>
        <p className="mx-auto mt-3 max-w-xl leading-relaxed opacity-80">
          The 3D costume forge assembles a superhero piece by piece in the browser — suit, cape,
          mask, belt — then the workshop fabricates what the design specifies.
        </p>
        <div className="mt-6">
          <Link href="/forge">
            <MeyButton>Open the 3D forge</MeyButton>
          </Link>
        </div>
      </section>
    </main>
  );
}
