import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";

const FEATURES = [
  {
    title: "Build piece by piece",
    body: "Suit, cape, mask, belt, gloves, boots, emblem — a Fallout-style selector over one shared hero rig, recolouring live.",
  },
  {
    title: "Design it agentically",
    body: "Drop in a reference photo and let the costume agent compose the hero, then iterate against live renders until it matches.",
  },
  {
    title: "Take it with you",
    body: "Export a PNG portrait or a game-ready GLB of the finished hero — forged in the browser, saved on your device.",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-14">
      <section className="earth-grid rounded-2xl px-6 py-12 text-center sm:px-12">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] opacity-70">
          MeyFoundry · earth · Haven
        </p>
        <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">
          Design your hero.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed opacity-80">
          The costume forge. Assemble a superhero from modular pieces in 3D —
          or brief the agent with a photo and watch it forge the hero for you.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/forge">
            <MeyButton>Open the Forge</MeyButton>
          </Link>
          <Link href="/forge">
            <MeyButton variant="outline">See how it works</MeyButton>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <MeyCard key={f.title} className="p-5">
            <h2 className="font-heading text-xl font-semibold">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed opacity-75">{f.body}</p>
          </MeyCard>
        ))}
      </section>
    </main>
  );
}
