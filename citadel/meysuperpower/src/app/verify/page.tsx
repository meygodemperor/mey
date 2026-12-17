import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import VerifyForm from "@/components/VerifyForm";

export const metadata: Metadata = {
  title: "Verify a credential",
  description: "Check a MeySuperpower credential code against the public register.",
  alternates: { canonical: "/verify" },
};

export default function VerifyPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <MeyPageHeader
        eye="lightning"
        kicker="Public register"
        title="Verify a credential"
        description={
          <p>
            Every MeySuperpower credential carries a code like{" "}
            <span className="font-mono">MSSP-XXXXXX</span>. Enter it to resolve the learner, course
            and issue date from the register — no account needed.
          </p>
        }
      />
      <VerifyForm />
    </div>
  );
}
