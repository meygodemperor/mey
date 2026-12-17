import { MeyCard, MeyTable, MeyTag } from "@meymatrix/ui";
import { formatNumber, formatRand } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { MeterForm } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

/** Energy seat — manual meter entries, their derived daily costs, and
 * the Open-Meteo weather those days are read against. Weather is the
 * only external feed; it fails soft to its own unavailable state. */
export default async function EnergyPage() {
  const data = await loadCitadel();
  const latest = data.meterEntries[0] ?? null;
  const derivedTotal = data.meterEntries.reduce((s, m) => s + m.costCents, 0);

  return (
    <SeatPage
      data={data}
      eye="water"
      kicker="Energy dashboard"
      title="Meter reads & derived cost"
      description={`One meter read per day, entered by hand. Each day's cost is derived here (kWh × ${formatNumber(data.home.tariffCentsPerKwh)}c/kWh tariff) — the Ledger sums the same derivation.`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Weather — {data.weather.placeLabel}
          </p>
          {data.weather.available ? (
            <>
              <p className="mt-2 text-3xl font-bold">{data.weather.temperatureC} °C</p>
              <p className="mt-1 text-sm opacity-80">
                Today {data.weather.todayMinC}–{data.weather.todayMaxC} °C · humidity {data.weather.humidityPct}% ·
                solar radiation today {data.weather.radiationToday} MJ/m².
              </p>
              <p className="mt-2 text-sm">
                Correlation read:{" "}
                {latest
                  ? `the latest meter day used ${latest.kwh} kWh (derived ${formatRand(latest.costCents)}). On bright, mild days this home reads low; on cold, still days it climbs — check the table against today's ${data.weather.todayMaxC} °C high.`
                  : "enter a meter read to correlate against the weather."}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm opacity-80">
              Weather unavailable right now — the meter ledger below is unaffected. (Open-Meteo feed, fail-soft by design.)
            </p>
          )}
        </MeyCard>

        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Derived energy cost, {formatNumber(data.meterEntries.length)} days
          </p>
          <p className="mt-2 text-3xl font-bold">{formatRand(derivedTotal)}</p>
          <p className="mt-1 text-sm opacity-80">
            {formatNumber(Math.round(data.meterTotalKwh * 10) / 10)} kWh entered by hand across the days below. Costs
            recompute from kWh × tariff — change a read and the Ledger total moves with it.
          </p>
        </MeyCard>
      </div>

      <MeyCard>
        <MeyTable
          caption="Manual meter entries with derived daily cost"
          columns={[
            { key: "day", label: "Day" },
            { key: "kwh", label: "kWh (entered)" },
            { key: "calc", label: "Derivation" },
            { key: "cost", label: "Derived cost" },
            { key: "note", label: "Note" },
          ]}
          rows={data.meterEntries.map((m) => ({
            day: m.day,
            kwh: `${m.kwh} kWh`,
            calc: `${m.kwh} × ${m.tariffCentsPerKwh}c`,
            cost: <MeyTag variant="secondary">{formatRand(m.costCents)}</MeyTag>,
            note: m.note || "—",
          }))}
        />
        {data.meterEntries.length === 0 ? (
          <p className="mt-2 text-sm opacity-70">No meter reads yet — enter the first below.</p>
        ) : null}
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Enter a meter read</h2>
        <MeterForm />
      </MeyCard>
    </SeatPage>
  );
}
