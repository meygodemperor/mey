import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyCard, MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to MeyLearn to continue the fractions → decimals → percentages path.",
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
                  style={{ color: "var(--mey-accent)", margin: 0 }}
                >
                  MeyLearn seat
                </p>
                <h1
                  style={{
                    fontFamily: "var(--mey-font-heading)",
                    fontSize: "2.2rem",
                    lineHeight: 1.05,
                    margin: "0.35rem 0 0",
                  }}
                >
                  Log <em>in.</em>
                </h1>
                <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  The learning path lives behind your seat. Demo accounts:{" "}
                  <span className="font-mono">learner@meylearn.demo</span> (mid-path, reviews due) and{" "}
                  <span className="font-mono">mentor@meylearn.demo</span> (cohort view) — use the fill
                  buttons, or type password <span className="font-mono">meylearn-demo-11</span>.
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
