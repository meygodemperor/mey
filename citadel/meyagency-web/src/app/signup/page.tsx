import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your MeyAgency account — one account across every Mey app.",
  alternates: { canonical: "/signup" },
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div
          className="w-full min-w-0 max-w-md rounded border p-8 shadow-sm"
          style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)" }}
        >
          <p className="text-xs font-semibold tracking-widest uppercase opacity-60">Mey account</p>
          <h1 className="mt-2 text-3xl font-bold">Become <em>one of us.</em></h1>
          <p className="mt-3 text-sm opacity-80">
            One account across every Mey app. Create it here — it takes an email and a password.
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm mode="signup" />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
