import { MeyButton, MeyCard, MeyTag } from "@meymatrix/ui";
import { formatDateShort, formatNumber, formatRand } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";

export const dynamic = "force-dynamic";

/** Citadel seat — the selector page: sky enthroned in the mandala above,
 * and the home's recorded state in one glance. Everything here derives
 * from rows the household entered; there are no live sensors. */
export default async function DashboardPage() {
  const data = await loadCitadel();
  const openTasks = data.tasks.filter((t) => t.status === "open");
  const enabledRoutines = data.routines.filter((r) => r.enabled);

  return (
    <SeatPage
      data={data}
      eye="sky"
      kicker="MeyCitadelOS · seat 1 of 7"
      title={data.home.name}
      description={`${data.home.city}, ${data.home.country}. Signed in as ${data.profile.displayName} (${data.profile.role}). Every state and reading below was entered by the household and labelled as such — MeyParadise senses nothing on its own.`}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Recorded security state
          </p>
          <p className="mt-2 text-lg font-bold">
            {data.currentLock ? `Door ${data.currentLock.state}` : "No lock entry recorded"}
          </p>
          <p className="mt-1 text-sm opacity-80">
            {data.currentArm ? `Alarm ${data.currentArm.state}` : "No arm entry recorded"}
            {data.currentLock ? ` · logged ${formatDateShort(data.currentLock.recordedAt)} by ${data.currentLock.recordedByName}` : ""}
          </p>
        </MeyCard>

        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Open routine tasks
          </p>
          <p className="mt-2 text-3xl font-bold">{formatNumber(openTasks.length)}</p>
          <ul className="mt-1 flex flex-col gap-1 text-sm">
            {openTasks.slice(0, 3).map((t) => (
              <li key={t.id}>· {t.title}</li>
            ))}
            {openTasks.length === 0 ? <li className="opacity-70">Checklist clear.</li> : null}
          </ul>
        </MeyCard>

        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Energy, last {formatNumber(data.meterEntries.length)} meter days
          </p>
          <p className="mt-2 text-3xl font-bold">{formatNumber(Math.round(data.meterTotalKwh * 10) / 10)} kWh</p>
          <p className="mt-1 text-sm opacity-80">
            Derived cost {formatRand(data.meterEntries.reduce((s, m) => s + m.costCents, 0))} at{" "}
            {formatNumber(data.home.tariffCentsPerKwh)}c/kWh. Ledger runs at {formatRand(data.ledgerTotalCents)} all-in.
          </p>
          <div className="mt-3">
            <MeyButton href="/ledger" variant="outline" size="sm">Open the ledger</MeyButton>
          </div>
        </MeyCard>

        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Routines watching
          </p>
          <p className="mt-2 text-3xl font-bold">{formatNumber(enabledRoutines.length)}</p>
          <ul className="mt-1 flex flex-col gap-1 text-sm">
            {enabledRoutines.map((r) => (
              <li key={r.id}>
                · {r.name}: {r.triggerDeviceName} {r.operator} {r.threshold} {r.metric}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs opacity-70">
            {formatNumber(data.routineRuns.length)} firing{data.routineRuns.length === 1 ? "" : "s"} recorded in run history.
          </p>
        </MeyCard>

        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Latest user-logged readings
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {data.readings.slice(0, 5).map((r) => (
              <li key={r.id}>
                {r.deviceName}: <strong>{r.value} {r.unit}</strong>{" "}
                <MeyTag variant="secondary">user-logged</MeyTag>
              </li>
            ))}
            {data.readings.length === 0 ? <li className="opacity-70">No readings logged yet.</li> : null}
          </ul>
        </MeyCard>

        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Household &amp; Superium
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {data.members.map((m) => (
              <li key={m.id}>
                {m.displayName} <span className="opacity-70">({m.role})</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm opacity-80">
            {formatNumber(data.citadels.length)} citadels in the Superium directory ·{" "}
            {formatNumber(data.citadels.filter((c) => c.myLinkStatus === "pending").length)} link request pending.
          </p>
          <p className="mt-1 text-sm opacity-70">
            {data.weather.available
              ? `${data.weather.placeLabel}: ${data.weather.temperatureC} °C now, ${data.weather.todayMinC}–${data.weather.todayMaxC} °C today.`
              : "Weather unavailable right now (Open-Meteo)."}
          </p>
        </MeyCard>
      </div>

      <MeyCard>
        <p className="text-sm">
          {data.home.blurb}
        </p>
      </MeyCard>
    </SeatPage>
  );
}
