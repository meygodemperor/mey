import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTable, MeyTag } from "@meymatrix/ui";
import { getWebhookEvents } from "@/lib/data";
import { formatWhen, shortId } from "@/lib/format";
import ReplayButton from "@/components/ReplayButton";
import LiveRefresh from "@/components/LiveRefresh";

export const dynamic = "force-dynamic";

export default async function WebhooksPage() {
  const events = await getWebhookEvents(150);
  const count = (status: string) => events.filter((e) => e.status === status).length;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Simulator deliveries"
        title="Webhook log"
        description={
          <p>
            Every delivery, signed and judged: signatures verified by HMAC, duplicates deduped by event id, and
            out-of-order events ignored until replayed. Replay any row to re-deliver it through the front door.
          </p>
        }
        eye="coin"
        actions={<LiveRefresh tables={["meypay_webhook_events", "meypay_payments"]} />}
      />

      <section aria-label="Webhook tallies" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Processed", count("processed") + count("replayed")],
          ["Duplicates deduped", count("duplicate")],
          ["Ignored out of order", count("ignored_out_of_order")],
          ["Rejected signatures", count("rejected_signature")],
        ].map(([label, n]) => (
          <MeyCard key={label as string} className="p-5">
            <p className="font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-text-muted)" }}>{label}</p>
            <p className="ledger-rule mt-2 pb-2 font-mono text-3xl font-bold">{n}</p>
          </MeyCard>
        ))}
      </section>

      <MeyCard className="p-5">
        <MeyTable
          caption="Webhook deliveries, newest first"
          columns={[
            { key: "event", label: "Event" },
            { key: "payment", label: "Payment" },
            { key: "sig", label: "Signature" },
            { key: "status", label: "Status" },
            { key: "when", label: "Received" },
            { key: "replay", label: "" },
          ]}
          rows={events.map((e) => ({
            event: (
              <span>
                <span className="font-mono text-xs">{e.provider_event_id}</span>
                <br />
                {e.type}
              </span>
            ),
            payment: e.payment_id ? (
              <Link href={`/payments/${e.payment_id}`} style={{ color: "var(--mey-accent)" }}>
                {shortId(e.payment_id)}…
              </Link>
            ) : (
              "—"
            ),
            sig: e.signature_valid ? <MeyTag variant="secondary">HMAC valid</MeyTag> : <MeyTag variant="outline">invalid</MeyTag>,
            status: e.status.replaceAll("_", " "),
            when: formatWhen(e.received_at),
            replay: <ReplayButton eventRowId={e.id} />,
          }))}
        />
        {!events.length ? (
          <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Nothing delivered yet — run a checkout and watch this log fill (twice per event while duplicates are on).
          </p>
        ) : null}
      </MeyCard>
    </div>
  );
}
