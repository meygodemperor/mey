import { MeyCard, MeyConsole, MeyTag } from "@meymatrix/ui";
import { formatDateShort } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { SecurityForm } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

/** Security seat — the recorded log. Current lock/arm states derive
 * from the latest entries; nothing here is sensed or actuated. */
export default async function SecurityPage() {
  const data = await loadCitadel();

  return (
    <SeatPage
      data={data}
      eye="abyss"
      kicker="Security log"
      title="Recorded lock & arm states"
      description="The household records lock, arm and check entries by hand. The current states below are simply the latest such entries — the log is the truth, there is no live panel behind it."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Current recorded lock state
          </p>
          <p className="mt-2 text-2xl font-bold">
            {data.currentLock ? data.currentLock.state : "None recorded"}
          </p>
          {data.currentLock ? (
            <p className="mt-1 text-sm opacity-80">
              {data.currentLock.deviceName} · {formatDateShort(data.currentLock.recordedAt)} · by{" "}
              {data.currentLock.recordedByName}
              {data.currentLock.note ? ` — “${data.currentLock.note}”` : ""}
            </p>
          ) : null}
        </MeyCard>
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Current recorded alarm state
          </p>
          <p className="mt-2 text-2xl font-bold">
            {data.currentArm ? data.currentArm.state : "None recorded"}
          </p>
          {data.currentArm ? (
            <p className="mt-1 text-sm opacity-80">
              {data.currentArm.deviceName} · {formatDateShort(data.currentArm.recordedAt)} · by{" "}
              {data.currentArm.recordedByName}
              {data.currentArm.note ? ` — “${data.currentArm.note}”` : ""}
            </p>
          ) : null}
        </MeyCard>
      </div>

      <MeyCard>
        <h2 className="mb-2 text-lg font-bold">The log</h2>
        {data.securityEvents.length > 0 ? (
          <MeyConsole
            label="Security events (recorded entries)"
            rows={data.securityEvents.map((e) => ({
              id: e.id,
              severity: e.kind === "event" ? ("warn" as const) : ("info" as const),
              message: `${e.kind} · ${e.state}${e.note ? ` — ${e.note}` : ""}`,
              source: `${e.deviceName} · ${formatDateShort(e.recordedAt)} · ${e.recordedByName}`,
            }))}
          />
        ) : (
          <p className="text-sm opacity-70">No entries recorded yet.</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <MeyTag variant="outline">recorded entries only</MeyTag>
          <MeyTag variant="outline">no live lock or panel feed</MeyTag>
        </div>
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Record an entry</h2>
        <SecurityForm />
      </MeyCard>
    </SeatPage>
  );
}
