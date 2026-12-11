import { MeyCard, MeyPageHeader, MeyTable, MeyTag } from "@meymatrix/ui";
import { createHash } from "node:crypto";
import { getSimConfig } from "@/lib/data";
import { TEST_CARDS } from "@/lib/types";
import SettingsPanel from "@/components/SettingsPanel";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const config = await getSimConfig();
  const secret = process.env.MEYPAY_WEBHOOK_SECRET ?? "";
  const fingerprint = secret ? createHash("sha256").update(secret).digest("hex").slice(0, 8) : null;
  const serviceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Operator desk"
        title="Settings"
        description={
          <p>
            Simulator behaviour, the retry worker, and masked secret status. Secrets live in gitignored
            environment only — this page shows fingerprints, never values.
          </p>
        }
        eye="coin"
      />

      <SettingsPanel
        initial={
          config ?? {
            id: 1,
            duplicate_webhooks: true,
            out_of_order: false,
            updated_at: new Date().toISOString(),
          }
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <MeyCard className="grid content-start gap-3 p-5">
          <h2 className="font-heading text-xl font-semibold">Secret status (masked)</h2>
          <dl className="grid gap-2 font-mono text-sm">
            <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
              <dt style={{ color: "var(--mey-text-muted)" }}>Webhook signing secret</dt>
              <dd>
                {secret ? (
                  <MeyTag variant="secondary">configured</MeyTag>
                ) : (
                  <MeyTag variant="outline">unset — dev fallback in use</MeyTag>
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
              <dt style={{ color: "var(--mey-text-muted)" }}>Fingerprint</dt>
              <dd>{fingerprint ? `sha256:${fingerprint}…` : "—"}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
              <dt style={{ color: "var(--mey-text-muted)" }}>Supabase service role</dt>
              <dd>{serviceRole ? <MeyTag variant="secondary">configured (server-only)</MeyTag> : <MeyTag variant="outline">unset</MeyTag>}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
              <dt style={{ color: "var(--mey-text-muted)" }}>Cron secret</dt>
              <dd>{process.env.MEYPAY_CRON_SECRET ? <MeyTag variant="secondary">configured</MeyTag> : <MeyTag variant="outline">unset (cron open)</MeyTag>}</dd>
            </div>
          </dl>
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Verification is HMAC-SHA256 over the raw body, header{" "}
            <code className="font-mono">x-meypay-signature: sha256=…</code>, compared in constant time.
          </p>
        </MeyCard>

        <MeyCard className="p-5">
          <h2 className="font-heading text-xl font-semibold">Scripted test cards</h2>
          <div className="mt-4">
            <MeyTable
              caption="Simulator test cards and their scripted outcomes"
              columns={[
                { key: "card", label: "Number" },
                { key: "outcome", label: "Outcome" },
                { key: "blurb", label: "Behaviour" },
              ]}
              rows={TEST_CARDS.map((c) => ({
                card: `${c.brand} ${c.number}`,
                outcome: c.outcome,
                blurb: c.blurb,
              }))}
            />
          </div>
        </MeyCard>
      </div>
    </div>
  );
}
