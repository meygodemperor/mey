import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyCard, MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Mey account — one account across every Mey app.",
  alternates: { canonical: "/signup" },
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <MeyCard className="w-full max-w-md p-8">
          <p className="av-kicker">Mey account</p>
          <h1 className="av-h1">
            Become <em>one of us.</em>
          </h1>
          <p className="av-lede">
            One account across every Mey app. Create it here — it takes an email and a password.
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm mode="signup" />
            </Suspense>
          </div>
        </MeyCard>
      </section>
    </>
  );
}
