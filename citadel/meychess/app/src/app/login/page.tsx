import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Mey account to reach your MeyChess board and archive.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full max-w-md rounded border-2 border-ch-ink bg-ch-panel p-8 text-ch-ink shadow-ch">
          <p className="ch-kicker">Mey account</p>
          <h1 className="ch-h1 text-ch-ink">
            Log <em>in.</em>
          </h1>
          <p className="ch-lede">
            The board and the archive belong to your account. Log in — you return to where you were
            headed.
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm />
            </Suspense>
          </div>
          <p className="mt-6 text-xs text-ch-ink/50">
            Same account as {SITE.name} everywhere — one archive behind it.
          </p>
        </div>
      </section>
    </>
  );
}
