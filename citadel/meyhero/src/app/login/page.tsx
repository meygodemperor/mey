import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyCard, MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to log deeds, attest neighbours, join squads and run campaign acceptances.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full max-w-md">
          <MeyCard className="water-beam">
            <div className="flex flex-col gap-4">
              <div>
                <p
                  className="font-mono text-xs uppercase tracking-[0.2em]"
                  style={{ color: "var(--mey-accent2)" }}
                >
                  MeyHero seat
                </p>
                <h1 className="m-0 mt-1 text-4xl leading-tight font-bold" style={{ color: "var(--mey-text)" }}>
                  Take your seat, hero.
                </h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
                  Browsing is public; acting needs a seat.
                </p>
              </div>
              <Suspense>
                <AuthForm next={next ?? null} />
              </Suspense>
            </div>
          </MeyCard>
        </div>
      </section>
    </>
  );
}
