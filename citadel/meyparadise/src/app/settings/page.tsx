import { MeyCard } from "@meymatrix/ui";
import { formatNumber } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";

export const dynamic = "force-dynamic";

/** Settings seat — who you are in this home and how the numbers
 * derive. Mode switching and sign-out live in the footer account bar
 * (eyes-only nav law), on every page including this one. */
export default async function SettingsPage() {
  const data = await loadCitadel();

  return (
    <SeatPage
      data={data}
      eye="sky"
      kicker="Settings"
      title="Your seat in the citadel"
      description="Account, mode and sign-out controls sit in the footer bar below — the axial nav row carries eyes only."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <MeyCard>
          <h2 className="text-lg font-bold">Signed in</h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            <li>
              <strong>{data.profile.displayName}</strong> ({data.profile.role})
            </li>
            <li>Home: {data.home.name}</li>
            <li>
              {data.home.city}, {data.home.country}
            </li>
          </ul>
          <p className="mt-3 text-sm opacity-80">
            Use <strong>Sign out</strong> in the footer bar to leave this seat. The Blueprint/Draft switch there flips
            this app between its dark blueprint ink and light draft paper.
          </p>
        </MeyCard>

        <MeyCard>
          <h2 className="text-lg font-bold">How the numbers derive</h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            <li>Energy tariff: {formatNumber(data.home.tariffCentsPerKwh)}c per kWh (entered on the home).</li>
            <li>Daily energy cost = that day&apos;s entered kWh × tariff, rounded to cents.</li>
            <li>Ledger total = meter-derived energy + manually entered costs.</li>
            <li>Routine firing = a user-logged reading crossing a visible rule&apos;s threshold.</li>
            <li>Current lock/arm state = the latest recorded security entry of that kind.</li>
          </ul>
          <p className="mt-3 text-sm opacity-80">
            Nothing is sensed: there are no live devices, no telemetry feed, and no actuators. MeyCitadelOS keeps the
            record the household enters, and derives honestly from it.
          </p>
        </MeyCard>
      </div>
    </SeatPage>
  );
}
