import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyCard, MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to vote, delegate, squad up and advance your modules on MeyVanguard.",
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
          <MeyCard>
            <div className="flex flex-col gap-4">
              <div>
                <p
                  className="font-mono text-xs tracking-[0.2em] uppercase"
                  style={{ color: "var(--mey-accent2)" }}
                >
                  MeyVanguard seat
                </p>
                <h1 className="m-0 mt-1" style={{ fontSize: "2.4rem", lineHeight: 1, color: "var(--mey-text)" }}>
                  Take your seat, hero.
                </h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
                  Demo accounts:{" "}
                  {DEMO_SEATS.map((s) => (
                    <span key={s.slug} className="font-mono">{s.email}</span>
                  )).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, " and ", el] : [el]), [])}{" "}
                  — password <span className="font-mono">{DEMO_PASSWORD}</span>, or use the
                  one-tap demo buttons. The manifesto is public; the seven seats need a seat.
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
