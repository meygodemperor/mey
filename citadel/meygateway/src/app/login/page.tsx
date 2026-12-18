import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyCard, MeyShell } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Mey account — one account across every Mey app.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <MeyShell theme="way">
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <MeyCard className="w-full max-w-md p-8">
          <p className="gw-kicker">Mey account</p>
          <h1 className="gw-h2 mt-3">
            Log <em>in.</em>
          </h1>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
            One account across every Mey app. Log in — you return to where you were headed.
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm />
            </Suspense>
          </div>
        </MeyCard>
      </section>
    </MeyShell>
  );
}
