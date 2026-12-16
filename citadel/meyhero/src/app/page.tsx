import { MeyCard, MeyIcon, MeyPageHeader } from "@meymatrix/ui";
import { COMPARE, MANIFESTO, PATHS, STEPS } from "@/lib/data";
import { DeedFeed } from "@/components/DeedFeed";
import { Faq } from "@/components/Faq";
import { Hero } from "@/components/Hero";
import { Leaderboard } from "@/components/Leaderboard";
import { ShieldCheckIcon, SparklesIcon } from "@/components/icons";
import { Waitlist } from "@/components/Waitlist";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 py-20";
const MOCK = (
  <span className="align-middle font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
    {" "}
    (mock)
  </span>
);

function ManifestoIcon({ icon }: { icon: (typeof MANIFESTO)[number]["icon"] }) {
  const style = { color: "var(--mey-info)" };
  if (icon === "shield") return <span style={style}><ShieldCheckIcon size={22} /></span>;
  if (icon === "sparkles") return <span style={style}><SparklesIcon size={22} /></span>;
  return <span style={style}><MeyIcon name="users" size={22} /></span>;
}

export default function Home() {
  return (
    <>
      <Hero />

      <section className={SECTION}>
        <MeyPageHeader
          align="center"
          title="The Manifesto"
          description={<p>Three tenets. One inversion of the entire social game.</p>}
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {MANIFESTO.map((m) => (
            <MeyCard key={m.title} className="p-6 text-left">
              <div className="mb-3">
                <ManifestoIcon icon={m.icon} />
              </div>
              <h3 className="mb-2 font-semibold" style={{ color: "var(--mey-text)" }}>
                {m.title}
              </h3>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {m.body}
              </p>
            </MeyCard>
          ))}
        </div>
      </section>

      <section className={SECTION}>
        <MeyPageHeader
          align="center"
          title="Heroes, Not Influencers"
          description={<p>Stop scrolling heroes. Start being one.</p>}
        />
        <MeyCard className="mx-auto mt-10 max-w-2xl overflow-hidden" style={{ padding: 0 }}>
          {COMPARE.map(([left, right], i) => (
            <div
              key={left}
              className={`grid grid-cols-2 text-sm${i > 0 ? " border-t" : ""}`}
              style={{ borderColor: "var(--mey-line)" }}
            >
              <span
                className="px-5 py-3 line-through opacity-80"
                style={{ color: "#fda4af" }}
              >
                {left}
              </span>
              <span className="px-5 py-3" style={{ color: "var(--mey-text)" }}>
                {right}
              </span>
            </div>
          ))}
        </MeyCard>
        <p className="mt-3 text-center text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Not for clout-chasers. For real-life champions.
        </p>
      </section>

      <section id="how" className={SECTION}>
        <MeyPageHeader
          align="center"
          title="How Points Work"
          description={<p>Do → Prove → Rise. Simple enough for a kid, strict enough for skeptics.</p>}
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <MeyCard key={s.n} className="p-6 text-left">
              <div className="font-mono text-xs" style={{ color: "var(--mey-warning)" }}>
                {s.n}
              </div>
              <h3 className="mb-2 mt-1 text-xl font-semibold" style={{ color: "var(--mey-text)" }}>
                {s.title}
              </h3>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {s.body}
              </p>
            </MeyCard>
          ))}
        </div>
      </section>

      <section id="deeds" className={SECTION}>
        <MeyPageHeader
          align="center"
          title={<>Live Deed Feed{MOCK}</>}
          description={<p>One number per card: attests. Verified deeds glow gold.</p>}
        />
        <div className="mt-10">
          <DeedFeed />
        </div>
      </section>

      <section id="leaderboard" className={SECTION}>
        <MeyPageHeader
          align="center"
          title={<>Impact Leaderboard{MOCK}</>}
          description={<p>Silver League — ends Sunday. Top 3 promote. Feels winnable, unlike global fame.</p>}
        />
        <div className="mt-10">
          <Leaderboard />
        </div>
      </section>

      <section id="paths" className={SECTION}>
        <MeyPageHeader
          align="center"
          title="Pick Your Path"
          description={<p>Like a class pick — each path boosts the deeds it stands for.</p>}
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map((p) => (
            <MeyCard key={p.name} className="p-6 text-left">
              <div className="mb-2 text-2xl" aria-hidden="true">
                {p.glyph}
              </div>
              <h3 className="mb-1 font-semibold" style={{ color: "var(--mey-text)" }}>
                {p.name}
              </h3>
              <p className="mb-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {p.blurb}
              </p>
              <p className="font-mono text-[11px]" style={{ color: "var(--mey-warning)" }}>
                {p.boost}
              </p>
            </MeyCard>
          ))}
        </div>
      </section>

      <section id="faq" className={SECTION}>
        <MeyPageHeader
          align="center"
          title="Questions"
          description={<p>The objections, answered straight.</p>}
        />
        <div className="mt-10">
          <Faq />
        </div>
      </section>

      <section id="waitlist" className={SECTION}>
        <Waitlist />
      </section>
    </>
  );
}
