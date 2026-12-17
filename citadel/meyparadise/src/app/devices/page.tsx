import { MeyCard, MeyTable, MeyTag } from "@meymatrix/ui";
import { formatDateShort } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { DeviceForm, DeviceStateForm, ReadingForm } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

/** Devices seat — the registry. State is what the owner sets/logs;
 * readings are user-logged values, labelled as such, and they are
 * what routines evaluate. There is no live telemetry in MeyParadise. */
export default async function DevicesPage() {
  const data = await loadCitadel();

  return (
    <SeatPage
      data={data}
      eye="sun"
      kicker="Devices registry"
      title="Devices & logged readings"
      description="Every state here is recorded by the household. A reading is a value you type in and label user-logged — MeyCitadelOS has no sensors and invents no telemetry."
    >
      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Log a reading</h2>
        <ReadingForm devices={data.devices} />
      </MeyCard>

      <MeyCard>
        <MeyTable
          caption="Device registry"
          columns={[
            { key: "name", label: "Device" },
            { key: "room", label: "Room" },
            { key: "kind", label: "Kind" },
            { key: "state", label: "Recorded state" },
            { key: "latest", label: "Latest user-logged reading" },
          ]}
          rows={data.devices.map((d) => ({
            name: <strong>{d.name}</strong>,
            room: d.roomName,
            kind: d.kind,
            state: (
              <span className="flex flex-col gap-1">
                <MeyTag variant="secondary">{d.state || "not recorded"}</MeyTag>
                <DeviceStateForm device={d} />
              </span>
            ),
            latest: d.latestReading ? (
              <span>
                {d.latestReading.value} {d.unit}{" "}
                <span className="opacity-70">({formatDateShort(d.latestReading.recordedAt)})</span>
              </span>
            ) : (
              <span className="opacity-70">none logged</span>
            ),
          }))}
        />
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Register a device</h2>
        <DeviceForm rooms={data.rooms} />
      </MeyCard>

      <MeyCard>
        <h2 className="mb-2 text-lg font-bold">Recent readings — all user-logged</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {data.readings.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2">
              <strong>{r.deviceName}</strong>
              <span>
                {r.value} {r.unit}
              </span>
              <MeyTag variant="outline">{r.source}</MeyTag>
              <span className="opacity-70">
                {formatDateShort(r.recordedAt)} · by {r.recordedByName}
                {r.note ? ` · “${r.note}”` : ""}
              </span>
            </li>
          ))}
          {data.readings.length === 0 ? <li className="opacity-70">No readings logged yet — log the first above.</li> : null}
        </ul>
      </MeyCard>
    </SeatPage>
  );
}
