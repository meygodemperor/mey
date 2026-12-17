import { MeyCard, MeyConsole, MeyTag } from "@meymatrix/ui";
import { formatDateShort } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { RoutineForm, RoutineToggle, TaskForm, TaskToggle } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

/** Routines seat — the visible rule list, its run history, and the
 * action checklist routines create. A rule fires only when a
 * user-logged reading crosses its threshold; every firing is a row. */
export default async function RoutinesPage() {
  const data = await loadCitadel();

  return (
    <SeatPage
      data={data}
      eye="fire"
      kicker="Routines engine"
      title="Rules, runs & the checklist"
      description="Deterministic and in the open: when a logged reading crosses a threshold, the routine records a run and creates its action task. Switch a rule off and it simply stops being evaluated."
    >
      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">The rule list</h2>
        <ul className="flex flex-col gap-3">
          {data.routines.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 border-b pb-3 last:border-b-0" style={{ borderColor: "var(--mey-line)" }}>
              <span className="min-w-0 flex-[1_1_16rem]">
                <strong>{r.name}</strong>{" "}
                <MeyTag variant={r.enabled ? "default" : "secondary"}>{r.enabled ? "watching" : "paused"}</MeyTag>
                <span className="block text-sm opacity-80">
                  When {r.triggerDeviceName} logs {r.operator} {r.threshold} {r.metric} → “{r.actionText}”
                </span>
                {r.description ? <span className="block text-xs opacity-70">{r.description}</span> : null}
              </span>
              <RoutineToggle routine={r} />
            </li>
          ))}
          {data.routines.length === 0 ? <li className="text-sm opacity-70">No routines yet — write the first below.</li> : null}
        </ul>
      </MeyCard>

      <MeyCard>
        <h2 className="mb-2 text-lg font-bold">Run history</h2>
        {data.routineRuns.length > 0 ? (
          <MeyConsole
            label="Routine firings"
            rows={data.routineRuns.map((run) => ({
              id: run.id,
              severity: "info" as const,
              message: run.outcome || run.routineName,
              source: `${run.routineName}${run.firedValue != null ? ` · fired at ${run.firedValue}` : ""} · ${formatDateShort(run.createdAt)}`,
            }))}
          />
        ) : (
          <p className="text-sm opacity-70">
            Nothing has fired yet. Log a reading on the Devices seat that crosses a threshold — for example a Hall Thermostat
            reading below 16 °C — and the Cold snap run will land here with its task.
          </p>
        )}
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Action checklist</h2>
        <ul className="flex flex-col gap-3">
          {data.tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 border-b pb-3 last:border-b-0" style={{ borderColor: "var(--mey-line)" }}>
              <TaskToggle task={t} />
              <span className="min-w-0 flex-[1_1_14rem]">
                <strong style={t.status === "done" ? { textDecoration: "line-through", opacity: 0.65 } : undefined}>{t.title}</strong>
                <span className="block text-xs opacity-70">
                  {t.status === "done" ? "done" : "open"} · {formatDateShort(t.createdAt)}
                  {t.routineName ? ` · from routine ${t.routineName}` : ""}
                  {t.detail ? ` · ${t.detail}` : ""}
                </span>
              </span>
            </li>
          ))}
          {data.tasks.length === 0 ? <li className="text-sm opacity-70">Checklist empty.</li> : null}
        </ul>
        <div className="mt-4">
          <TaskForm />
        </div>
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Write a routine</h2>
        <RoutineForm devices={data.devices} />
      </MeyCard>
    </SeatPage>
  );
}
