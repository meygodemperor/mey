import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";

export const metadata: Metadata = {
  title: "Cards",
  description: "Cards — the shadow seat of MeyAvatar.",
  alternates: { canonical: "/cards" },
  robots: { index: false, follow: true },
};

/** The shadow seat — card games. The stage lands here next. */
export default function CardsPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="mx-auto w-full max-w-2xl px-5 pt-28 text-center sm:pt-40">
        <p className="av-kicker-tight">Shadow</p>
        <h1 className="font-heading text-4xl font-bold">Cards</h1>
        <p className="mt-4 text-av-ink-soft">
          The card tables are still being set up — check back soon.
        </p>
      </section>
    </>
  );
}
