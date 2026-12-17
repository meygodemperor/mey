import { MeyCard, MeyMandalaTabChain, MeyTag } from "@meymatrix/ui";
import { formatNumber } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { RoomForm } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

const KIND_ELEMENT: Record<string, "sun" | "air" | "earth" | "abyss" | "lightning"> = {
  sensor: "air",
  light: "sun",
  lock: "abyss",
  climate: "air",
  power: "lightning",
  security: "abyss",
  other: "earth",
};

/** Homes seat — the floor-plan-ish room map. Each room is a blueprint
 * cell on the home grid; its chain slot walks Home → Room → Devices,
 * and every device state is the one the household recorded. */
export default async function HomesPage() {
  const data = await loadCitadel();
  const maxRow = Math.max(0, ...data.rooms.map((r) => r.gridY + r.gridH - 1));

  return (
    <SeatPage
      data={data}
      eye="earth"
      kicker="Homes & rooms"
      title="The room map"
      description="Rooms sit on a blueprint grid (the household places them). Tapping a room's chain walks to its devices; states shown are recorded entries, never sensed."
    >
      <MeyCard>
        <div className="paradise-room-grid" role="img" aria-label={`Room map: ${data.rooms.map((r) => r.name).join(", ")}`}>
          {data.rooms.map((room) => {
            const roomDevices = data.devices.filter((d) => d.roomId === room.id);
            return (
              <div
                key={room.id}
                className="paradise-room-cell"
                style={{ gridColumn: `${room.gridX + 1} / span ${room.gridW}`, gridRow: `${room.gridY + 1} / span ${room.gridH}` }}
              >
                <p className="font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
                  {room.level} · {room.kind || "room"}
                </p>
                <p className="mt-1 text-base font-bold">{room.name}</p>
                <p className="text-xs opacity-70">
                  {formatNumber(room.deviceCount)} device{room.deviceCount === 1 ? "" : "s"} recorded
                </p>
                <div className="mt-2">
                  <MeyMandalaTabChain
                    eyes={[
                      { element: "sky", label: "Citadel", href: "/dashboard" },
                      { element: "earth", label: room.name, href: "/homes" },
                      ...roomDevices.slice(0, 4).map((d) => ({
                        element: KIND_ELEMENT[d.kind] ?? "earth",
                        label: d.name,
                        href: "/devices",
                      })),
                    ]}
                  />
                </div>
                {roomDevices.length > 0 ? (
                  <ul className="mt-2 flex flex-col gap-1 text-xs">
                    {roomDevices.slice(0, 4).map((d) => (
                      <li key={d.id} className="flex flex-wrap items-center gap-1">
                        <span>{d.name}</span>
                        <MeyTag variant="secondary">{d.state || "state not recorded"}</MeyTag>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs opacity-70">
          Grid rows in use: {formatNumber(maxRow + 1)}. Cells are placed by each room&apos;s grid coordinates — a plan the household draws, not a scan of the house.
        </p>
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Add a room</h2>
        <RoomForm />
      </MeyCard>

      <MeyCard>
        <h2 className="text-lg font-bold">Household on this home</h2>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {data.members.map((m) => (
            <li key={m.id}>
              {m.displayName} — {m.role}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs opacity-70">
          Members share this home&apos;s rooms, devices, readings, routines and ledger. Superium links are made from the Superium seat.
        </p>
      </MeyCard>
    </SeatPage>
  );
}
