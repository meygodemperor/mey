import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";
import DemoSeats from "@/components/DemoSeats";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your MeySingularity account to enter the seats.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div
          className="w-full max-w-md rounded border p-8 shadow-sm"
          style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)" }}
        >
          <p className="text-xs font-semibold tracking-widest uppercase opacity-60">Mey account</p>
          <h1 className="mt-2 text-3xl font-bold">Log <em>in.</em></h1>
          <p className="mt-3 text-sm opacity-80">
            The seats beyond the landing are for account holders. Log in — you return to where you were headed.
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm mode="login" />
            </Suspense>
          </div>
          <div className="mt-8 border-t pt-6" style={{ borderColor: "var(--mey-line)" }}>
            <Suspense>
              <DemoSeats />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
