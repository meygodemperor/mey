import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Mey account to enter the seats of MeyAvatar.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full max-w-md rounded border-2 border-av-ink bg-white p-8 shadow-aw">
          <p className="av-kicker">Mey account</p>
          <h1 className="av-h1">
            Log <em>in.</em>
          </h1>
          <p className="av-lede">
            The seats beyond the landing are for account holders. Log in — you return to where
            you were headed.
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm mode="login" />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
