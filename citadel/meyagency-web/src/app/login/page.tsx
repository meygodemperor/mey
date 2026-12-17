import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyCard, MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to build worlds, run quests, stake points and settle markets.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full min-w-0 max-w-md">
          <MeyCard>
            <div className="flex flex-col gap-4">
              <div>
                <p
                  className="font-mono text-xs uppercase tracking-[0.2em]"
                  style={{ color: "var(--mey-accent2)" }}
                >
                  MeyAgency seat
                </p>
                <h1 className="m-0 mt-1 text-4xl leading-tight font-bold" style={{ color: "var(--mey-text)" }}>
                  Take your seat, hero.
                </h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
                  Demo accounts:{" "}
                  {DEMO_SEATS.map((s) => (
                    <span key={s.slug} className="font-mono">{s.email}</span>
                  )).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, " and ", el] : [el]), [])}{" "}
                  — password <span className="font-mono">{DEMO_PASSWORD}</span>, or use the one-tap buttons.
                  Browsing is public; building, running and staking need a seat.
                </p>
              </div>
              <Suspense>
                <AuthForm mode="login" />
              </Suspense>
            </div>
          </MeyCard>
        </div>
      </section>
    </>
  );
}
