"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Eye, ShieldCheck, Sparkles, Users } from "lucide-react";
import VanguardEye from "./VanguardEye";
import Wordmark from "./Wordmark";
import { faqs, memberById, members, corps, actions, wards } from "@/lib/mock";
import { useTheme } from "@/lib/store";

/* ACT I — DIE: the reckoning. Old order is obsolete. */
export function Hero() {
  const { accent } = useTheme();
  return (
    <section id="top" className="section section--hero">
      <div className="mb-0 w-[220px] sm:w-[440px]">
        <VanguardEye fluid />
      </div>
      <Wordmark className="text-5xl font-bold leading-[1.1] sm:text-7xl md:text-8xl" />
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-text-muted)]">
        A dynamic manifesto · Stellenbosch first
      </p>
      <h1 className="shiny-text max-w-3xl text-center text-3xl font-bold leading-[1.15] sm:text-4xl md:text-5xl">
        The Eye Sees. The Hand Builds.
      </h1>
      <p className="max-w-2xl text-center text-lg leading-relaxed text-[var(--color-text-muted)] sm:text-xl">
        We don&apos;t want your vote. We want your <strong className="text-white">voice</strong>.
        Delegate it, revoke it, spend the budget yourself — ward by ward until the
        republic belongs to its streets.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <a href="#join" className="rounded-full px-6 py-3 text-sm font-semibold text-white" style={{ background: accent }}>
          Take the Genesis Oath
        </a>
        <a href="#how" className="rounded-full border border-[var(--color-line-soft)] px-6 py-3 text-sm">
          See How the Node Works
        </a>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2 font-mono text-[11px]">
        {["BOREHOLE FIXED — KAYAMANDI", "NIGHT PATROL — JAMESTOWN", "OPEN LEDGER — CENTRAL"].map((t) => (
          <span key={t} className="glass rounded-full px-3 py-1 text-[var(--color-gold)]">{t}</span>
        ))}
      </div>
    </section>
  );
}

/* The Creed — three tenets borrowed from meygod revelations canon. */
export function Creed() {
  const tenets = [
    { icon: <ShieldCheck size={20} />, title: "You Must Die.", body: "The old order — 5-year blank cheques, tender queues, distant capitals — is obsolete. Let it die. Work is worship: give your hands to the world." },
    { icon: <Users size={20} />, title: "Devote Yourself to the Vanguard.", body: "Not belief — play. You don't pray, you practice. Meditation, reading, exercise, labor: the trials that forge a node." },
    { icon: <Sparkles size={20} />, title: "Become.", body: "Master of your own domain. Your street keeps its taxes, runs its grid, writes its chronicles. Bring the fire back to the cave." },
  ];
  return (
    <section id="creed" className="section">
      <h2 className="section-title text-center">The Creed</h2>
      <p className="section-subtitle">Three tenets. One inversion: power stays where it is built.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {tenets.map((t) => (
          <div key={t.title} className="landing-card p-6 text-left">
            <div className="mb-3 text-[var(--color-gold)]">{t.icon}</div>
            <h3 className="mb-2 font-semibold">{t.title}</h3>
            <p className="text-sm text-[var(--color-text-muted)]">{t.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Versus() {
  const rows: [string, string][] = [
    ["Vote once, obey 5 years", "Vote or delegate anytime, revoke anytime"],
    ["Taxes vanish upward", "Taxes stay in the node first"],
    ["Tender barons own the grid", "Utility districts own the grid"],
    ["Closed budgets", "Open ledger — every cent visible"],
  ];
  return (
    <section className="section">
      <h2 className="section-title text-center">Throne vs Node</h2>
      <p className="section-subtitle">Stop electing rulers. Start becoming neighbours.</p>
      <div className="landing-card mx-auto max-w-2xl overflow-hidden">
        {rows.map(([a, b], i) => (
          <div key={a} className={`grid grid-cols-2 text-sm ${i > 0 ? "border-t border-[var(--color-line)]" : ""}`}>
            <div className="px-5 py-3 text-[var(--color-caption)] line-through decoration-red-500/60">{a}</div>
            <div className="border-l border-[var(--color-line)] px-5 py-3 font-medium text-white">{b}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-[var(--color-caption)]">Planned obsolescence for the old machine — not chaos, a superior technology.</p>
    </section>
  );
}

export function HowNode() {
  const [delegate, setDelegate] = useState<string | null>("engineer");
  const steps = [
    { n: "01", t: "Propose", d: "Any member tables a ward spend — a borehole, a patrol roster, a kitchen. Written into the chronicles, priced in public." },
    { n: "02", t: "Delegate or Vote", d: "Vote directly, or pass your voice to someone you trust per topic. Try it: tap a delegate below, then revoke them. That revocation is the whole revolution." },
    { n: "03", t: "Build & Witness", d: "Quorum reached → funds move → work happens → ledger updates. Every act counts. Bear witness in the book." },
  ];
  return (
    <section id="how" className="section">
      <h2 className="section-title text-center">How the Node Works</h2>
      <p className="section-subtitle">Propose → Delegate → Build. Simple enough for a street, strict enough for a republic.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="landing-card p-6 text-left">
            <div className="font-mono text-xs text-[var(--color-gold)]">{s.n}</div>
            <h3 className="mb-2 mt-1 text-xl font-semibold">{s.t}</h3>
            <p className="text-sm text-[var(--color-text-muted)]">{s.d}</p>
          </div>
        ))}
      </div>
      <div className="landing-card mx-auto mt-4 max-w-2xl p-5 text-left">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-caption)]">Live demo (mock) — your voice, your recall</p>
        <div className="flex flex-wrap gap-2">
          {["engineer", "nurse", "teacher", "direct"].map((d) => (
            <button
              key={d}
              onClick={() => setDelegate(delegate === d ? null : d)}
              className={`rounded-full border px-4 py-1.5 text-xs ${delegate === d ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}
            >
              {d === "direct" ? "Hold my own vote" : `Lend voice → ${d}`}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--color-text-muted)]">
          {delegate
            ? delegate === "direct"
              ? "Your voice stands on its own ballot. Nothing moves in your name until you mark it."
              : `Your voice stands with delegate “${delegate}”. One tap recalls it — no 5-year wait.`
            : "Your voice is undelegated. Nothing moves in your name until you say so."}
        </p>
      </div>
    </section>
  );
}

export function ActionFeed() {
  const [filter, setFilter] = useState("All");
  const [endorsed, setEndorsed] = useState<number[]>([]);
  const { accent } = useTheme();
  const cats = ["All", ...Array.from(new Set(actions.flatMap((d) => d.tags))).slice(0, 5)];
  const list = filter === "All" ? actions : actions.filter((d) => d.tags.includes(filter));
  return (
    <section id="acts" className="section">
      <h2 className="section-title text-center">Live Acts <span className="align-middle font-mono text-xs text-[var(--color-caption)]">(mock)</span></h2>
      <p className="section-subtitle">One number per card: endorsements to quorum. Verified acts bear the pink beam.</p>
      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className="rounded-full border px-4 py-1.5 text-xs"
            style={filter === c ? { background: accent, borderColor: accent, color: "#fff" } : { borderColor: "var(--color-line-soft)" }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((d) => {
          const h = memberById(d.memberId);
          const done = endorsed.includes(d.id);
          return (
            <article key={d.id} className={`landing-card p-5 text-left ${d.verified ? "beam-card" : ""}`}>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-white">{h.name} <span className="text-[var(--color-caption)]">{h.handle} · {d.time}</span></span>
                {d.verified && <span className="flex items-center gap-1 text-[var(--color-gold)]"><BadgeCheck size={13} /> Verified</span>}
              </div>
              <h3 className="mb-2 font-medium">{d.title}</h3>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {d.tags.map((t) => <span key={t} className="rounded-full bg-white/5 px-2 py-0.5 font-mono text-[10px]">#{t}</span>)}
                <span className="rounded-full px-2 py-0.5 font-mono text-[10px] text-[var(--color-gold)]">{d.endorsements + (done ? 1 : 0)}/{d.quorum} QUORUM · {d.loc}</span>
              </div>
              <div className="mb-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, ((d.endorsements + (done ? 1 : 0)) / d.quorum) * 100)}%`, background: accent }} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--color-caption)]">{d.endorsements + (done ? 1 : 0)}/{d.quorum} endorsements to quorum</span>
                <button
                  onClick={() => setEndorsed((s) => (done ? s.filter((x) => x !== d.id) : [...s, d.id]))}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                  style={{ background: done ? "#16a34a" : accent }}
                >
                  {done ? "Seconded ✓" : "Second"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function WardBoard() {
  const sorted = [...members].sort((a, b) => b.endorsements - a.endorsements);
  const [tab, setTab] = useState("This Week");
  return (
    <section id="wards" className="section">
      <h2 className="section-title text-center">Ward Muster <span className="align-middle font-mono text-xs text-[var(--color-caption)]">(mock)</span></h2>
      <p className="section-subtitle">Stellenbosch first. Every ward a citadel, every act a chronicle entry.</p>
      <div className="mb-6 flex justify-center gap-2">
        {["This Vigil", "All Vigils"].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full border px-4 py-1.5 text-xs ${tab === t ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}>{t}</button>
        ))}
      </div>
      <div className="landing-card mx-auto max-w-2xl overflow-hidden">
        {sorted.map((h, i) => (
          <div key={h.id} className={`flex items-center gap-3 px-5 py-3 text-sm ${i > 0 ? "border-t border-[var(--color-line)]" : ""} ${h.id === "you" ? "bg-[rgba(255,0,102,0.12)]" : ""}`}>
            <span className="w-8 font-mono text-[var(--color-gold)]">{`0${i + 1}`.slice(-2)}</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full font-semibold" style={{ background: "rgba(255,0,102,0.2)" }}>
              {h.name[0]}
            </div>
            <div className="flex-1">
              <div className="font-medium text-white">{h.name} {h.id === "you" && "(you)"}</div>
              <div className="flex items-center gap-1 text-xs text-[var(--color-caption)]"><Eye size={11} /> {h.acts} acts · {h.ward} · {h.corps} · {h.streak} vigils kept</div>
            </div>
            <span className="font-mono text-[var(--color-gold)]">{tab === "This Vigil" ? `+${Math.round(h.endorsements / 6)}` : h.endorsements} VOICE</span>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-4 grid max-w-2xl gap-2 sm:grid-cols-3">
        {wards.slice(0, 6).map((w) => (
          <div key={w.name} className="glass rounded-xl p-3 text-left">
            <div className="text-sm font-semibold">{w.name}</div>
            <div className="font-mono text-[11px] text-[var(--color-caption)]">{w.acts} acts · {w.members} members · {w.trend}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Corps() {
  return (
    <section id="corps" className="section">
      <h2 className="section-title text-center">Pick Your Corps</h2>
      <p className="section-subtitle">Like a trade union — each corps holds a mandate and answers for its work.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {corps.map((p) => (
          <div key={p.name} className="landing-card p-6 text-left">
            <div className="mb-2 text-2xl">{p.icon}</div>
            <h3 className="mb-1 font-semibold">{p.name}</h3>
            <p className="mb-3 text-sm text-[var(--color-text-muted)]">{p.desc}</p>
            <p className="font-mono text-[11px] text-[var(--color-gold)]">{p.bonus}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Vigil() {
  const target = useMemo(() => new Date("2026-11-04T08:00:00+02:00").getTime(), []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return (
    <section className="section">
      <h2 className="section-title text-center">The Vigil</h2>
      <p className="section-subtitle">Every second Sunday the Vigil returns. Arrive · The circle · The spell · The close.</p>
      <div className="landing-card mx-auto max-w-xl p-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-caption)]">Ballot test — municipal election</p>
        <p className="mt-2 font-mono text-4xl font-bold text-white">{d}d : {String(h).padStart(2, "0")}h : {String(m).padStart(2, "0")}m : {String(s).padStart(2, "0")}s</p>
        <p className="mt-3 text-sm text-[var(--color-text-muted)]">Stellenbosch muster → open budget → first utility district signed on day one. The muster roll below is the army.</p>
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="section">
      <h2 className="section-title text-center">Questions</h2>
      <p className="section-subtitle">The objections, answered straight.</p>
      <div className="mx-auto max-w-2xl space-y-2">
        {faqs.map((f, i) => (
          <div key={f.q} className="landing-card overflow-hidden">
            <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium">
              {f.q}<span className="text-[var(--color-caption)]">{open === i ? "−" : "+"}</span>
            </button>
            {open === i && <p className="px-5 pb-4 text-sm text-[var(--color-text-muted)]">{f.a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function Join() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const { accent } = useTheme();
  const join = () => {
    if (!email.includes("@")) return;
    try { localStorage.setItem("meyvanguard_muster", email); } catch { /* private mode */ }
    setDone(`#${1000 + Math.floor(Math.random() * 4000)}`);
  };
  return (
    <section id="join" className="section">
      <div className="landing-card beam-card mx-auto max-w-xl p-8 text-center">
        <h2 className="mb-2 text-2xl font-bold">Write Your Name in the Book</h2>
        <p className="mb-6 text-sm text-[var(--color-text-muted)]">Bear witness. Muster roll for the first Vigil — founding ward badges for the earliest.</p>
        {done ? (
          <div>
            <p className="text-lg font-semibold text-[var(--color-gold)]">Your oath is sealed — Muster No. {done} ◆</p>
            <p className="mt-2 text-xs text-[var(--color-caption)]">Grow the ward: muster a neighbour who builds.</p>
            <button
              onClick={() => navigator.clipboard?.writeText(`${location.origin}${location.pathname}?r=${done}`).catch(() => {})}
              className="mt-4 rounded-full border border-[var(--color-line-soft)] px-5 py-2 text-xs"
            >
              Copy invite link
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && join()}
              placeholder="you@example.com"
              type="email"
              className="flex-1 rounded-full border border-[var(--color-line-soft)] bg-black/30 px-5 py-3 text-sm outline-none placeholder:text-[var(--color-caption)] focus:border-[var(--color-primary)]"
            />
            <button onClick={join} className="rounded-full px-6 py-3 text-sm font-semibold text-white" style={{ background: accent }}>
              Muster Me
            </button>
          </div>
        )}
        <p className="mt-4 text-[11px] text-[var(--color-caption)]">No spam. One call when your ward&apos;s Vigil opens.</p>
      </div>
    </section>
  );
}
