import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { verifyCertificateCode } from "@/lib/verify";
import { formatDateShort } from "@/lib/format";

export const metadata: Metadata = {
  title: "Credential verification",
  description: "Verify a MeySuperpower credential code.",
};

/** Public verify page — anonymous readers resolve codes through the
 * meysuperpower_verify_certificate RPC (granted to anon), no seat required. */
export default async function VerifyCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const row = await verifyCertificateCode(decodeURIComponent(code));

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <MeyPageHeader
        eye="lightning"
        kicker="MeySuperpower credential"
        title={row ? "Credential verified" : "Not a MeySuperpower credential"}
        description={
          row ? (
            <p>This code resolves to a credential minted server-side by MeySuperpower.</p>
          ) : (
            <p>No credential with that code exists. Check the code and try again.</p>
          )
        }
      />
      {row ? (
        <MeyCard>
          <dl className="m-0 flex flex-col gap-2">
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Learner</dt>
              <dd className="m-0 font-semibold">{row.learner_name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Course</dt>
              <dd className="m-0 font-semibold">{row.course_title}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Issued</dt>
              <dd className="m-0 font-mono">{formatDateShort(row.issued_at)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Code</dt>
              <dd className="m-0 font-mono font-bold" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>{row.code}</dd>
            </div>
          </dl>
        </MeyCard>
      ) : (
        <MeyCard>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Codes look like <span className="font-mono">MSSP-XXXXXX</span> and are printed on the
            credential file stored in MeySuperpower&apos;s certificates bucket.
          </p>
        </MeyCard>
      )}
      <Link href="/verify" className="text-sm font-semibold underline" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
        Verify another code
      </Link>
    </div>
  );
}
