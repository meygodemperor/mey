/**
 * The read eye's page — target, note and book log under tabs, config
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
  READ_DEFAULTS,
  READ_UNITS,
  formatBookName,
  formatReadAmount,
  type MeyReadUnit,
} from "@/lib/transcend-read";
import {
  latestYesBookLocal,
  meyTranscendReadConfigStore,
  meyTranscendReadStore,
  meyTranscendStore,
  writeMeyTranscend,
  writeMeyTranscendReadConfig,
  writeMeyTranscendReadSets,
  type MeyTranscendReadConfig,
  type MeyTranscendReadSet,
  type MeyTranscendStatus,
} from "@/lib/transcend";
import { useMeyToday } from "@/lib/use-mey-today";
import { getBrowserClient } from "@meymatrix/supabase/client";

interface LogRow {
  id: number;
  book: string;
  amount: string;
  verdict: MeyVerdictValue;
}

export default function TranscendRead({ element }: { element: MeyGatewayElement }) {
  // Live snapshots — any `null`/`undefined` means still loading (cold start
  // only). After the first prime, remounts serve storage synchronously. The
  // day is reactive so the wallpaper board resets to ink on its own at 3am
  // without a tab switch remount.
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const setsRows = useMeyStoreRows(meyTranscendReadStore);
  const cfg = useMeyStoreRow(meyTranscendReadConfigStore, element);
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
    <ReadForm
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

function unusedBook(books: string[], rows: LogRow[]): string {
  return books.find((name) => !rows.some((row) => row.book === name)) ?? books[0] ?? "";
}

function ReadForm({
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
  storedSets: MeyTranscendReadSet[];
  storedCfg: MeyTranscendReadConfig | null;
}) {
  const router = useRouter();
  const [tab, setTab] = useState("today");
  const [note, setNote] = useState(boardNote);
  const [targetUnit, setTargetUnit] = useState<MeyReadUnit>(
    (storedCfg?.targetUnit as MeyReadUnit) || READ_DEFAULTS.targetUnit,
  );
  const [targetAmount, setTargetAmount] = useState<string>(
    storedCfg && storedCfg.targetAmount !== "" ? storedCfg.targetAmount : READ_DEFAULTS.targetAmount,
  );
  const [books, setBooks] = useState<string[]>(
    storedCfg && storedCfg.books.length > 0 ? [...storedCfg.books] : [...READ_DEFAULTS.books],
  );
  const [rows, setRows] = useState<LogRow[]>(() =>
    storedSets.map((s) => ({ id: nextRowId++, book: s.book, amount: s.amount, verdict: s.verdict })),
  );
  const [status, setStatus] = useState<MeyTranscendStatus>(boardStatus);
  const [busy, setBusy] = useState(false);
  const initial = useRef<{ status: MeyTranscendStatus; note: string }>({
    status: boardStatus,
    note: boardNote,
  });
  const hasConfig = useRef(storedCfg !== null);
  const seedRef = useRef<string | null>(null);
  const seededRef = useRef(storedSets.length > 0);
  // Once the form is touched, live snapshot moves pause — the store must
  // never clobber mid-edit typing. Navigation resets the latch.
  const dirtyRef = useRef(false);
  const touch = () => {
    dirtyRef.current = true;
  };

  // While untouched, follow the live snapshots (realtime marks from other
  // sessions land here without a fetch).
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const setsRows = useMeyStoreRows(meyTranscendReadStore);
  const cfg = useMeyStoreRow(meyTranscendReadConfigStore, element);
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
      if (cfg.targetUnit) setTargetUnit((prev) => ((cfg.targetUnit as MeyReadUnit) === prev ? prev : (cfg.targetUnit as MeyReadUnit)));
      if (cfg.targetAmount !== "") setTargetAmount((prev) => (prev === cfg.targetAmount ? prev : cfg.targetAmount));
      if (cfg.books.length > 0) {
        setBooks((prev) => (JSON.stringify(prev) === JSON.stringify(cfg.books) ? prev : [...cfg.books]));
        prevBooks.current = [...cfg.books];
      }
    }
    if (setsRows.some((s) => s.element === element && s.day === day)) {
      seedRef.current = null;
      seededRef.current = true;
      setRows((prev) => {
        const mine = setsRows
          .filter((s) => s.element === element && s.day === day)
          .sort((a, b) => a.idx - b.idx);
        const next = mine.map((s) => ({ book: s.book, amount: s.amount, verdict: s.verdict }));
        const prevBare = prev.map(({ book, amount, verdict }) => ({ book, amount, verdict }));
        return JSON.stringify(prevBare) === JSON.stringify(next)
          ? prev
          : mine.map((s) => ({ id: nextRowId++, book: s.book, amount: s.amount, verdict: s.verdict }));
      });
    }
  }, [boardRows, setsRows, cfg, element, day]);

  // Empty today with books to log: seed one row from the latest completed
  // book (server, else local mirror), else the first book in the list. Runs
  // once, only after the mirror confirms the log is really empty.
  useEffect(() => {
    if (seededRef.current || dirtyRef.current || books.length === 0 || rows.length > 0) return;
    let alive = true;
    seededRef.current = true;
    void (async () => {
      let seed: string | null = null;
      try {
        const client = getBrowserClient();
        const { data: userData } = await client.auth.getUser();
        if (userData.user) {
          const { data, error } = await client
            .from("meyavatar_transcend_read")
            .select("book")
            .eq("user_id", userData.user.id)
            .eq("element", element)
            .eq("verdict", "yes")
            .order("day", { ascending: false })
            .order("idx", { ascending: false })
            .limit(1);
          if (!error) seed = data?.[0]?.book ?? null;
        }
      } catch {
        seed = null;
      }
      if (!alive || dirtyRef.current) return;
      if (!seed) seed = await latestYesBookLocal(element);
      if (!alive || dirtyRef.current) return;
      if (!seed) seed = books[0] ?? null;
      if (!seed) return;
      seedRef.current = seed;
      const amount = targetAmount;
      setRows([{ id: nextRowId++, book: seed, amount, verdict: null }]);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [element]);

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

  const setRow = (id: number, patch: Partial<LogRow>) => {
    touch();
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = () => {
    touch();
    if (books.length === 0) return;
    const book = unusedBook(books, rows);
    setRows((prev) => [
      ...prev,
      {
        id: nextRowId++,
        book,
        amount: targetAmount,
        verdict: null,
      },
    ]);
  };

  const prevBooks = useRef<string[]>([...books]);

  function isDefaultState(): boolean {
    return (
      targetUnit === READ_DEFAULTS.targetUnit &&
      targetAmount === READ_DEFAULTS.targetAmount &&
      books.length === 0 &&
      rows.length === 0
    );
  }

  // Single persist point: anything that diverges from the untouched defaults
  // gets written (mirror + outbox). Fresh mounts, pure server loads and
  // untouched seeds stay silent, so no rows are created before the user acts.
  useEffect(() => {
    if (!hasConfig.current && isDefaultState()) return;
    hasConfig.current = true;
    const seed = seedRef.current;
    const untouchedSeed =
      seed !== null &&
      rows.length === 1 &&
      rows[0].book === seed &&
      rows[0].amount === targetAmount &&
      rows[0].verdict === null;
    if (!untouchedSeed) {
      void writeMeyTranscendReadSets(
        element,
        day,
        rows.map(({ book, amount, verdict }) => ({ book, amount, verdict })),
      ).catch((err) => console.error("[transcend] read sets persist failed:", err));
    }
    void writeMeyTranscendReadConfig(element, {
      targetUnit,
      targetAmount,
      books,
    }).catch((err) => console.error("[transcend] read config persist failed:", err));
  }, [rows, targetUnit, targetAmount, books]);

  const changeBooks = (next: string[]) => {
    touch();
    // Duplicate names would make rows untargetable — ignore the edit.
    const seen = new Set(next.map((n) => n.trim().toLowerCase()));
    if (seen.size < next.length) return;
    // Renames (same length) propagate old→new so rows track the edited item
    // keystroke by keystroke instead of snapping away. Adds/removes re-home
    // anything left dangling. The target is unit-only, so it never moves.
    const prev = prevBooks.current;
    if (next.length === prev.length) {
      const i = next.findIndex((name, idx) => name !== prev[idx]);
      if (i >= 0) {
        const oldName = prev[i];
        setRows((rs) => rs.map((r) => (r.book === oldName ? { ...r, book: next[i] } : r)));
      }
    } else {
      setRows((rs) => rs.map((r) => (next.includes(r.book) ? r : { ...r, book: next[0] ?? "" })));
    }
    prevBooks.current = next;
    setBooks(next);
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
              <MeyTabLabel value="today" icon={<GameIcon name="check" size={15} />} label="Today" />
            </MeyTabsTrigger>
            <MeyTabsTrigger value="config" aria-label="Config" title="Config">
              <MeyTabLabel value="config" icon={<GameIcon name="target" size={15} />} label="Config" />
            </MeyTabsTrigger>
          </MeyTabsList>
          <p className="av-kicker m-0 av-pulse" style={{ fontSize: "1.5rem" }}>
            Target: {formatReadAmount(targetAmount, targetUnit)}
          </p>
          <MeyTabsContent value="today" className="grid w-full justify-items-center gap-4">
            <div className="grid w-full gap-2">
              {books.length === 0 ? (
                <p
                  className="font-heading m-0 text-center text-red-600 uppercase"
                  style={{ fontSize: "0.85rem", fontWeight: 700, letterSpacing: "0.18em" }}
                >
                  No books yet. Add one in Config.
                </p>
              ) : (
                <>
                  {rows.map((row) => (
                  <div key={row.id} className="flex flex-nowrap items-center gap-2">
                    <MeySelect
                      value={row.book}
                      onChange={(e) => {
                        const book = e.target.value;
                        setRow(row.id, {
                          book,
                          ...(!row.amount ? { amount: targetAmount } : {}),
                        });
                      }}
                      className="min-w-0 flex-1"
                      aria-label="Book"
                    >
                      {books.map((name) => (
                        <option key={name} value={name}>
                          {formatBookName(name)}
                        </option>
                      ))}
                    </MeySelect>
                    <MeyInput
                      type="number"
                      min="0"
                      value={row.amount}
                      onChange={(e) => setRow(row.id, { amount: e.target.value })}
                      placeholder="0"
                      aria-label={`Amount in ${targetUnit}`}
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
                </>
              )}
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
                Target
              </MeyLabel>
              <div className="flex items-center gap-2">
                <MeySelect
                  id="transcend-target"
                  value={targetUnit}
                  onChange={(e) => {
                    touch();
                    setTargetUnit(e.target.value as MeyReadUnit);
                  }}
                  className="min-w-0 flex-1"
                >
                  {READ_UNITS.map((unit) => (
                    <option key={`target-${unit}`} value={unit}>
                      {unit}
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
              <MeyLabel>Books</MeyLabel>
              <div className="[&_input]:capitalize">
                <MeyEditableList
                  items={books}
                  onChange={changeBooks}
                  addButton="action"
                  actionElement="water"
                  removeElement="cross"
                  addPosition="top"
                />
              </div>
            </div>
          </MeyTabsContent>
        </MeyTabs>
      </div>
    </section>
  );
}
