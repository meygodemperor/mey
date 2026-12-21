/**
 * The exercise eye's page — target, note and set log under tabs, config
 * beside it. Stored rows and config paint on first render via the live
 * snapshots; the form only mounts once the mirror confirms them, so there
 * is no defaults-first flash.
 */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyButton,
  MeyEditableList,
  MeyEye,
  MeyEyeTag,
  MeyInput,
  MeyLabel,
  MeySelect,
  MeySkeletonText,
  MeyTabLabel,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTextarea,
  type MeyGatewayElement,
  type MeyVerdictValue,
  MeyVerdict,
} from "@meymatrix/ui";
import GameIcon from "@/components/manifest/GameIcon";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { useMeyStoreRow, useMeyStoreRows } from "@meymatrix/pwa/react";
import {
  EXERCISE_DEFAULTS,
  EXERCISE_UNITS,
  EXERCISE_UNIT_DEFAULTS,
  formatExerciseAmount,
  formatExerciseName,
  type MeyExerciseUnit,
} from "@/lib/transcend-exercise";
import {
  meyTranscendExerciseConfigStore,
  meyTranscendExerciseStore,
  meyTranscendStore,
  writeMeyTranscend,
  writeMeyTranscendConfig,
  writeMeyTranscendSets,
  type MeyTranscendExerciseConfig,
  type MeyTranscendSet,
  type MeyTranscendStatus,
} from "@/lib/transcend";
import { useMeyToday } from "@/lib/use-mey-today";

interface LogRow {
  id: number;
  exercise: string;
  amount: string;
  verdict: MeyVerdictValue;
}

export default function TranscendExercise({ element }: { element: MeyGatewayElement }) {
  // Live snapshots — any `null`/`undefined` means still loading (cold start
  // only). After the first prime, remounts serve storage synchronously. The
  // day is reactive so the wallpaper board resets to ink on its own at 3am
  // without a tab switch remount.
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const setsRows = useMeyStoreRows(meyTranscendExerciseStore);
  const cfg = useMeyStoreRow(meyTranscendExerciseConfigStore, element);
  const day = useMeyToday();
  if (boardRows === null || setsRows === null || cfg === undefined) {
    return (
      <section className="av-section">
        <div className="av-container grid justify-items-center gap-6">
          <h1 className="sr-only">{GATEWAY_TAGS[element]}</h1>
          <MeyEye element={element} size={222} crop />
          <div className="grid w-full max-w-md gap-1.5">
            <MeySkeletonText element="sun" lines={4} />
          </div>
        </div>
      </section>
    );
  }
  const found = boardRows.find((r) => r.element === element && r.day === day);
  const sets = setsRows.filter((s) => s.element === element && s.day === day);
  return (
    <ExerciseForm
      key={`${element}:${day}`}
      element={element}
      day={day}
      boardStatus={found?.status ?? "off"}
      boardNote={found?.note ?? ""}
      storedSets={sets}
      storedCfg={cfg}
    />
  );
}

let nextRowId = 1;

function unusedExercise(exercises: string[], rows: LogRow[]): string {
  return exercises.find((name) => !rows.some((row) => row.exercise === name)) ?? exercises[0] ?? "";
}

/** Canonical units signature — key order must not count as a change. */
function sortedUnits(un: Record<string, MeyExerciseUnit>): string {
  return JSON.stringify(Object.keys(un).sort().map((k) => [k, un[k]]));
}

function ExerciseForm({
  element,
  day,
  boardStatus,
  boardNote,
  storedSets,
  storedCfg,
}: {
  element: MeyGatewayElement;
  day: string;
  boardStatus: MeyTranscendStatus;
  boardNote: string;
  storedSets: MeyTranscendSet[];
  storedCfg: MeyTranscendExerciseConfig | null;
}) {
  const router = useRouter();
  const [tab, setTab] = useState("today");
  const [note, setNote] = useState(boardNote);
  const [targetExercise, setTargetExercise] = useState<string>(
    storedCfg?.targetExercise || EXERCISE_DEFAULTS.targetExercise,
  );
  const [targetAmount, setTargetAmount] = useState<string>(
    storedCfg && storedCfg.targetAmount !== "" ? storedCfg.targetAmount : EXERCISE_DEFAULTS.targetAmount,
  );
  const [exercises, setExercises] = useState<string[]>(() => {
    const names = storedCfg?.exercises.map((e) => e.name) ?? [];
    return names.length > 0 ? names : [...EXERCISE_DEFAULTS.exercises];
  });
  const [units, setUnits] = useState<Record<string, MeyExerciseUnit>>(() => {
    if (storedCfg && storedCfg.exercises.length > 0) {
      return Object.fromEntries(storedCfg.exercises.map((e) => [e.name, e.unit])) as Record<
        string,
        MeyExerciseUnit
      >;
    }
    return { ...EXERCISE_UNIT_DEFAULTS };
  });
  const [addUnit, setAddUnit] = useState<MeyExerciseUnit>("unit");
  const [rows, setRows] = useState<LogRow[]>(() =>
    storedSets.length > 0
      ? storedSets.map((s) => ({ id: nextRowId++, exercise: s.exercise, amount: s.amount, verdict: s.verdict }))
      : [
          {
            id: nextRowId++,
            exercise: storedCfg?.targetExercise || EXERCISE_DEFAULTS.targetExercise,
            amount: storedCfg && storedCfg.targetAmount !== "" ? storedCfg.targetAmount : EXERCISE_DEFAULTS.targetAmount,
            verdict: null,
          },
        ],
  );
  const [status, setStatus] = useState<MeyTranscendStatus>(boardStatus);
  const [busy, setBusy] = useState(false);
  const initial = useRef<{ status: MeyTranscendStatus; note: string }>({
    status: boardStatus,
    note: boardNote,
  });
  const hasConfig = useRef(storedCfg !== null);
  // Once the form is touched, live snapshot moves pause — the store must
  // never clobber mid-edit typing. Navigation resets the latch.
  const dirtyRef = useRef(false);
  const touch = () => {
    dirtyRef.current = true;
  };

  // While untouched, follow the live snapshots (realtime marks from other
  // sessions land here without a fetch).
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const setsRows = useMeyStoreRows(meyTranscendExerciseStore);
  const cfg = useMeyStoreRow(meyTranscendExerciseConfigStore, element);
  useEffect(() => {
    if (dirtyRef.current || boardRows === null || setsRows === null || cfg === undefined) return;
    const found = boardRows.find((r) => r.element === element && r.day === day);
    const loaded = { status: found?.status ?? "off", note: found?.note ?? "" } as {
      status: MeyTranscendStatus;
      note: string;
    };
    initial.current = loaded;
    setStatus((prev) => (prev === loaded.status ? prev : loaded.status));
    setNote((prev) => (prev === loaded.note ? prev : loaded.note));
    if (cfg) {
      hasConfig.current = true;
      if (cfg.targetExercise) setTargetExercise((prev) => (prev === cfg.targetExercise ? prev : cfg.targetExercise));
      if (cfg.targetAmount !== "") setTargetAmount((prev) => (prev === cfg.targetAmount ? prev : cfg.targetAmount));
      if (cfg.exercises.length > 0) {
        const names = cfg.exercises.map((e) => e.name);
        setExercises((prev) => (JSON.stringify(prev) === JSON.stringify(names) ? prev : names));
        prevExercises.current = [...names];
        const nextUnits = Object.fromEntries(cfg.exercises.map((e) => [e.name, e.unit])) as Record<
          string,
          MeyExerciseUnit
        >;
        setUnits((prev) => (sortedUnits(prev) === sortedUnits(nextUnits) ? prev : nextUnits));
      }
    }
    const mine = setsRows.filter((s) => s.element === element && s.day === day).sort((a, b) => a.idx - b.idx);
    if (mine.length > 0) {
      setRows((prev) => {
        const next = mine.map((s) => ({ exercise: s.exercise, amount: s.amount, verdict: s.verdict }));
        const prevBare = prev.map(({ exercise, amount, verdict }) => ({ exercise, amount, verdict }));
        return JSON.stringify(prevBare) === JSON.stringify(next)
          ? prev
          : mine.map((s) => ({ id: nextRowId++, exercise: s.exercise, amount: s.amount, verdict: s.verdict }));
      });
    }
  }, [boardRows, setsRows, cfg, element, day]);

  const back = () => router.replace("/transcend");

  async function persistBoard(next: MeyTranscendStatus, text: string) {
    if (next === initial.current.status && text === initial.current.note) {
      back();
      return;
    }
    setBusy(true);
    try {
      await writeMeyTranscend(element, next, text);
    } finally {
      setBusy(false);
    }
    back();
  }

  function persistSets(next: LogRow[]) {
    void writeMeyTranscendSets(
      element,
      day,
      next.map(({ exercise, amount, verdict }) => ({ exercise, amount, verdict })),
    ).catch((err) => console.error("[transcend] sets persist failed:", err));
  }

  function configSnapshot(
    tE: string,
    tA: string,
    ex: string[],
    un: Record<string, MeyExerciseUnit>,
  ) {
    return {
      targetExercise: tE,
      targetAmount: tA,
      exercises: ex.map((name) => ({ name, unit: un[name] ?? ("unit" as MeyExerciseUnit) })),
    };
  }

  function isDefaultConfig(snap: { targetExercise: string; targetAmount: string; exercises: Array<{ name: string; unit: string }> }): boolean {
    if (snap.targetExercise !== EXERCISE_DEFAULTS.targetExercise) return false;
    if (snap.targetAmount !== EXERCISE_DEFAULTS.targetAmount) return false;
    const defs = EXERCISE_DEFAULTS.exercises;
    if (snap.exercises.length !== defs.length) return false;
    return snap.exercises.every(
      (e, i) => e.name === defs[i] && e.unit === (EXERCISE_UNIT_DEFAULTS[e.name] ?? "unit"),
    );
  }

  const setRow = (id: number, patch: Partial<LogRow>) => {
    touch();
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = () => {
    touch();
    const exercise = unusedExercise(exercises, rows);
    setRows((prev) => [
      ...prev,
      {
        id: nextRowId++,
        exercise,
        amount: exercise === targetExercise ? targetAmount : "",
        verdict: null,
      },
    ]);
  };

  const prevExercises = useRef<string[]>([...exercises]);

  function rowsAreDefault(rs: LogRow[]): boolean {
    return (
      rs.length === 1 &&
      rs[0].exercise === EXERCISE_DEFAULTS.targetExercise &&
      rs[0].amount === EXERCISE_DEFAULTS.targetAmount &&
      rs[0].verdict === null
    );
  }

  // Single persist point: anything that diverges from the untouched defaults
  // gets written (mirror + outbox). Fresh mounts and pure server loads stay
  // silent, so no rows are created before the user acts.
  useEffect(() => {
    const snap = configSnapshot(targetExercise, targetAmount, exercises, units);
    if (!hasConfig.current && isDefaultConfig(snap) && rowsAreDefault(rows)) return;
    hasConfig.current = true;
    persistSets(rows);
    void writeMeyTranscendConfig(element, snap).catch((err) =>
      console.error("[transcend] config persist failed:", err),
    );
  }, [rows, targetExercise, targetAmount, exercises, units]);
  const changeExercises = (next: string[]) => {
    touch();
    // Duplicate names would make rows untargetable — ignore the edit.
    const seen = new Set(next.map((n) => n.trim().toLowerCase()));
    if (seen.size < next.length) return;
    // Renames (same length) propagate old→new so the target, rows and units
    // track the edited item keystroke by keystroke instead of snapping away.
    // Adds/removes re-home anything left dangling.
    const prev = prevExercises.current;
    if (next.length === prev.length) {
      const i = next.findIndex((name, idx) => name !== prev[idx]);
      if (i >= 0) {
        const oldName = prev[i];
        if (targetExercise === oldName) setTargetExercise(next[i]);
        setRows((rs) => rs.map((r) => (r.exercise === oldName ? { ...r, exercise: next[i] } : r)));
        setUnits((us) => {
          const { [oldName]: carried, ...rest } = us;
          void carried;
          return next[i] ? { ...rest, [next[i]]: us[oldName] ?? "unit" } : rest;
        });
      }
    } else {
      if (next.length > prev.length) {
        const added = next.find((n) => !prev.includes(n));
        if (added) setUnits((us) => ({ ...us, [added]: addUnit }));
        setAddUnit("unit");
      }
      const kept = new Set(next);
      if (!kept.has(targetExercise)) setTargetExercise(next[0] ?? "");
      setRows((rs) => rs.map((r) => (next.includes(r.exercise) ? r : { ...r, exercise: next[0] ?? "" })));
      setUnits((us) =>
        Object.fromEntries(Object.entries(us).filter(([name]) => kept.has(name))) as Record<
          string,
          MeyExerciseUnit
        >,
      );
    }
    prevExercises.current = next;
    setExercises(next);
  };

  // Auto-completed eyes wear black ink on the solid tag — the same
  // generalized rule as the board mandala (any eye, not abyss-only).
  const liveBoardRow = boardRows?.find((r) => r.element === element && r.day === day);
  const autoDone = !!liveBoardRow?.auto && liveBoardRow.status === "done" && status === "done";

  return (
    <section className="av-section">
      <div className="av-container grid justify-items-center gap-6">
        <h1 className="sr-only">{GATEWAY_TAGS[element]}</h1>
        <MeyEye
          element={element}
          size={222}
          crop
          bottomTag={
            <MeyEyeTag
              element="sun"
              variant={status === "done" ? "solid" : "ink"}
              size="lg"
              cssVars={autoDone ? ({ "--primary-foreground": "#1a0b0b" } as CSSProperties) : undefined}
            >
              {GATEWAY_TAGS[element]}
            </MeyEyeTag>
          }
        />
        <MeyTabs value={tab} onValueChange={setTab} className="grid w-full max-w-md justify-items-center gap-4">
          <MeyTabsList className="max-w-full">
            <MeyTabsTrigger value="today" aria-label="Today" title="Today">
              <MeyTabLabel value="today" icon={<GameIcon name="bolt" size={15} />} label="Today" />
            </MeyTabsTrigger>
            <MeyTabsTrigger value="config" aria-label="Config" title="Config">
              <MeyTabLabel value="config" icon={<GameIcon name="target" size={15} />} label="Config" />
            </MeyTabsTrigger>
          </MeyTabsList>
          <p className="av-kicker m-0 av-pulse" style={{ fontSize: "1.5rem" }}>
            Target: {formatExerciseAmount(targetAmount, targetExercise, units[targetExercise] ?? "unit")}
          </p>
          <MeyTabsContent value="today" className="grid w-full justify-items-center gap-4">
            <div className="grid w-full gap-2">
              {rows.map((row) => (
                <div key={row.id} className="flex flex-nowrap items-center gap-2">
                  <MeySelect
                    value={row.exercise}
                    onChange={(e) => {
                      const exercise = e.target.value;
                      setRow(row.id, {
                        exercise,
                        ...(exercise === targetExercise && !row.amount
                          ? { amount: targetAmount }
                          : {}),
                      });
                    }}
                    className="min-w-0 flex-1"
                    aria-label="Exercise"
                  >
                    {exercises.map((name) => (
                      <option key={name} value={name}>
                        {formatExerciseName(name)}
                      </option>
                    ))}
                  </MeySelect>
                  <MeyInput
                    type="number"
                    min="0"
                    value={row.amount}
                    onChange={(e) => setRow(row.id, { amount: e.target.value })}
                    placeholder="0"
                    aria-label="Amount"
                    className="shrink-0"
                    style={{ width: "3.5rem" }} /* kit CSS is unlayered so classes can't override its width */
                  />
                  <span className="shrink-0">
                    <MeyVerdict
                      value={row.verdict}
                      yesElement="air"
                      noElement="cross"
                      onChange={(verdict) => setRow(row.id, { verdict })}
                    />
                  </span>
                </div>
              ))}
              <MeyActionButton
                color="water"
                icon="plus"
                label="Add set"
                onClick={addRow}
                className="justify-self-center"
              />
            </div>
            <div className="grid w-full gap-1.5 text-left">
              <MeyLabel htmlFor="transcend-note">
                Note
              </MeyLabel>
              <MeyTextarea
                id="transcend-note"
                value={note}
                onChange={(e) => {
                  touch();
                  setNote(e.target.value);
                }}
                disabled={busy}
                rows={4}
                placeholder="What did this ask of you?"
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <MeyButton
                variant="ghost"
                disabled={busy}
                onClick={() => void persistBoard("off", note)}
              >
                Cancel
              </MeyButton>
              <MeyButton
                disabled={busy}
                onClick={() => {
                  setRows((prev) => prev.map((row) => ({ ...row, verdict: row.verdict ?? "yes" })));
                  void persistBoard("done", note);
                }}
              >
                {busy ? "Marking…" : "Complete"}
              </MeyButton>
            </div>
          </MeyTabsContent>
          <MeyTabsContent value="config" className="grid w-full justify-items-center gap-4">
            <div className="grid w-full gap-1.5 text-left">
              <MeyLabel htmlFor="transcend-target">
                Target exercise
              </MeyLabel>
              <div className="flex items-center gap-2">
                <MeySelect
                  id="transcend-target"
                  value={targetExercise}
                  onChange={(e) => {
                    touch();
                    setTargetExercise(e.target.value);
                  }}
                  className="min-w-0 flex-1"
                >
                  {exercises.map((name) => (
                    <option key={`target-${name}`} value={name}>
                      {formatExerciseName(name)}
                    </option>
                  ))}
                </MeySelect>
                <MeyInput
                  type="number"
                  min="0"
                  value={targetAmount}
                  onChange={(e) => {
                    touch();
                    setTargetAmount(e.target.value);
                  }}
                  aria-label="Target amount"
                  className="shrink-0"
                  style={{ width: "3.5rem" }} /* kit CSS is unlayered so classes can't override its width */
                />
              </div>
            </div>
            <div className="grid w-full gap-1.5 text-left">
              <MeyLabel>Exercises</MeyLabel>
              <div className="[&_input]:capitalize">
                <MeyEditableList
                  items={exercises}
                  onChange={changeExercises}
                  minItems={1}
                  addButton="action"
                  actionElement="water"
                  removeElement="cross"
                  addPosition="top"
                  rowSuffix={(item) => (
                    <MeySelect
                      value={units[item] ?? "unit"}
                      onChange={(e) => {
                        touch();
                        setUnits((us) => ({ ...us, [item]: e.target.value as MeyExerciseUnit }));
                      }}
                      aria-label={`Unit for ${formatExerciseName(item)}`}
                      className="shrink-0"
                      style={{ width: "4.5rem" }}
                    >
                      {EXERCISE_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </MeySelect>
                  )}
                  addSuffix={
                    <MeySelect
                      value={addUnit}
                      onChange={(e) => {
                        touch();
                        setAddUnit(e.target.value as MeyExerciseUnit);
                      }}
                      aria-label="Unit for new exercise"
                      className="shrink-0"
                      style={{ width: "4.5rem" }}
                    >
                      {EXERCISE_UNITS.map((unit) => (
                        <option key={`add-${unit}`} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </MeySelect>
                  }
                />
              </div>
            </div>
          </MeyTabsContent>
        </MeyTabs>
      </div>
    </section>
  );
}
