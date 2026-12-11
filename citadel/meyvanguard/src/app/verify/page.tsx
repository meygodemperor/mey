import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyInput, MeyLabel } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { certificateUrl } from "@/lib/storage";

export const metadata: Metadata = {
  title: "Verify a certificate",
  description: "Verify a MeyVanguard Academy certificate by its code — minted at 100% track completion.",
  alternates: { canonical: "/verify" },
};

/**
 * Certificate verification — public by design: paste a code
 * (MV-XXXXXXXX) and the ledger answers whether it was minted, to
 * whom, and links the certificate file.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const clean = (code ?? "").trim().toUpperCase();
  let found: { heroName: string; code: string; track: string; issuedAt: string; fileUrl: string | null } | null = null;
  let searched = false;
  if (clean) {
    searched = true;
    const sb = await createServerSupabaseClient();
    const { data } = await sb
      .from("meyvanguard_certificates")
      .select("code, track, file_path, issued_at, meyvanguard_heroes(name, slug, display_name)")
      .eq("code", clean)
      .maybeSingle();
    if (data) {
      const h = (data as unknown as { meyvanguard_heroes?: { name: string; display_name: string } | { name: string; display_name: string }[] | null }).meyvanguard_heroes;
      const hero = Array.isArray(h) ? h[0] : h;
      found = {
        heroName: hero?.display_name || hero?.name || "A hero",
        code: data.code,
        track: data.track,
        issuedAt: data.issued_at,
        fileUrl: certificateUrl(data.file_path),
      };
    }
  }
  const muted = { color: "var(--mey-text-muted)" } as React.CSSProperties;
  return (
    <section className="vg-section">
      <div className="mx-auto w-full max-w-xl">
        <p className="text-center font-mono text-[11px] uppercase tracking-[0.3em]" style={muted}>MeyVanguard Academy</p>
        <h1 className="mt-2 text-center text-4xl font-bold" style={{ color: "var(--mey-text)" }}>Verify an oath</h1>
        <p className="mt-3 text-center text-sm leading-relaxed" style={muted}>
          Certificates mint at 100% of the Academy track. Enter the code on the
          certificate — the ledger answers in the open.
        </p>
        <MeyCard className="mt-6 p-6 text-left">
          <form method="get" action="/verify" className="grid gap-3">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="verify-code">Certificate code</MeyLabel>
              <MeyInput id="verify-code" name="code" defaultValue={clean} placeholder="MV-XXXXXXXX" required />
            </div>
            <MeyButton type="submit" size="lg">Verify</MeyButton>
          </form>
          {searched && found && (
            <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }} role="status">
              <p className="text-lg font-semibold" style={{ color: "#16a34a" }}>✓ Genuine — minted on the roll.</p>
              <p className="mt-1 text-sm" style={muted}>
                <strong style={{ color: "var(--mey-text)" }}>{found.heroName}</strong> · {found.track} · code{" "}
                <span className="font-mono">{found.code}</span> · issued{" "}
                {new Date(found.issuedAt).toLocaleDateString("en-ZA")}
              </p>
              {found.fileUrl && (
                <p className="mt-2 text-sm">
                  <a href={found.fileUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4" style={{ color: "var(--mey-text)" }}>
                    Open the certificate file →
                  </a>
                </p>
              )}
            </div>
          )}
          {searched && !found && (
            <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }} role="status">
              <p className="text-lg font-semibold" style={{ color: "var(--mey-danger)" }}>No certificate with that code.</p>
              <p className="mt-1 text-sm" style={muted}>Check the code on the printed oath — it starts MV-.</p>
            </div>
          )}
        </MeyCard>
        <p className="mt-4 text-center text-xs" style={muted}>
          <Link href="/academy" className="underline underline-offset-4">Take the Academy track →</Link>
        </p>
      </div>
    </section>
  );
}
