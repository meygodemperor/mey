import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { formatDateShort } from "@/lib/format";

export const metadata: Metadata = {
  title: "Certificate verification",
  description: "Verify a MeyLearn certificate code.",
};

/** Public verify page — anonymous readers resolve codes through the
 * meylearn_verify_certificate RPC (granted to anon), no seat required. */
export default async function VerifyCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const client = await createServerSupabaseClient();
  const { data, error } = await client.rpc("meylearn_verify_certificate", {
    p_code: decodeURIComponent(code).toUpperCase(),
  });
  const row = !error && data && data.length > 0 ? data[0] : null;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="MeyLearn certificate"
        title={row ? "Certificate verified" : "Not a MeyLearn certificate"}
        description={
          row ? (
            <p>This code resolves to a certificate minted server-side by MeyLearn.</p>
          ) : (
            <p>No certificate with that code exists. Check the code and try again.</p>
          )
        }
      />
      {row ? (
        <MeyCard>
          <dl className="m-0 flex flex-col gap-2">
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Learner</dt>
              <dd className="m-0 font-semibold">{row.learner_name as string}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Course</dt>
              <dd className="m-0 font-semibold">{row.course_title as string}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Issued</dt>
              <dd className="m-0 font-mono">{formatDateShort(row.issued_at as string)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Code</dt>
              <dd className="m-0 font-mono font-bold" style={{ color: "var(--mey-accent)" }}>{row.code as string}</dd>
            </div>
          </dl>
        </MeyCard>
      ) : (
        <MeyCard>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Codes look like <span className="font-mono">MLRN-XXXXXX</span> and are printed on the certificate
            file stored in MeyLearn&apos;s certificates bucket.
          </p>
        </MeyCard>
      )}
      <Link href="/verify" className="text-sm font-semibold underline" style={{ color: "var(--mey-accent)" }}>
        Verify another code
      </Link>
    </div>
  );
}
