/**
 * The Medium-style journal editor — borderless title, eye picker, BlockNote
 * body. Shared by new (`entry` undefined) and edit. Saves markdown, then
 * lands on the entry.
 */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useCreateBlockNote } from "@meymatrix/editor";
import { MeyBlockNoteView } from "@meymatrix/editor";
import { MeyCard, MeyFABSection, MeyShrineEyePicker, type MeyGatewayElement } from "@meymatrix/ui";
import { SaMonthGrid, SaMonthTitle } from "@/components/calendar/SaCalendar";
import { calendarFromDate, calendarFromIsoDay, isoDayFromCalendar } from "@/lib/calendar";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { meyBlockNoteOptions } from "@/lib/blocknote";
import {
  createMeyJournalEntry,
  formatJournalDay,
  updateMeyJournalEntry,
  type MeyJournalRow,
} from "@/lib/enlighten";
import { meyToday } from "@/lib/transcend";

const JOURNAL_EYES = Object.keys(GATEWAY_TAGS) as MeyGatewayElement[];

export default function JournalEditor({ entry }: { entry?: MeyJournalRow }) {
  const router = useRouter();
  const editor = useCreateBlockNote(meyBlockNoteOptions({ spellcheck: true }));
  const [title, setTitle] = useState(entry?.title ?? "");
  const [eye, setEye] = useState<MeyGatewayElement>(entry?.eye ?? "sun");
  const [day, setDay] = useState(entry?.day ?? meyToday());
  const [ready, setReady] = useState(!entry?.content);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => calendarFromIsoDay(entry?.day ?? meyToday())?.year ?? 1);
  const [viewMonth, setViewMonth] = useState(() => calendarFromIsoDay(entry?.day ?? meyToday())?.monthIndex ?? 0);
  const todayCal = calendarFromDate(
    new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())),
  );
  const dateRef = useRef<HTMLDivElement>(null);

  function stepViewMonth(delta: number) {
    let month = viewMonth + delta;
    let year = viewYear;
    while (month < 0) {
      month += 12;
      year -= 1;
    }
    while (month >= 12) {
      month -= 12;
      year += 1;
    }
    setViewMonth(month);
    setViewYear(year);
  }

  useEffect(() => {
    if (!dateOpen) return;
    const onDown = (e: PointerEvent) => {
      if (dateRef.current && !dateRef.current.contains(e.target as HTMLDivElement)) setDateOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDateOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [dateOpen]);

  useEffect(() => {
    if (!entry?.content) return;
    let cancelled = false;
    void (async () => {
      try {
        const blocks = await editor.tryParseMarkdownToBlocks(entry.content);
        if (!cancelled) {
          editor.replaceBlocks(editor.document, blocks);
          setReady(true);
        }
      } catch {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editor, entry?.content]);

  async function save() {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const content = await editor.blocksToMarkdownLossy(editor.document);
      if (!title.trim() && !content.trim()) {
        setError("Write something first — a title or a line.");
        return;
      }
      if (entry) {
        await updateMeyJournalEntry(entry.id, { title, eye, day, content });
        router.push(`/enlighten/${entry.id}`);
      } else {
        const row = await createMeyJournalEntry({ title, eye, day, content });
        router.push(`/enlighten/${row.id}`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <MeyCard
        element="sun"
        className="mx-auto w-full max-w-4xl"
        style={{ "--card-radius": "0px" } as CSSProperties}
      >
        <div className="grid justify-items-center gap-4 pt-2 text-center">
        <MeyShrineEyePicker
          element="sun"
          eyes={JOURNAL_EYES}
          value={eye}
          onChange={setEye}
          labels={GATEWAY_TAGS}
          label="Entry eye"
        />
        <div className="grid justify-items-center gap-0.5">
          <div ref={dateRef} className="relative w-fit">
          <button
            type="button"
            onClick={() => {
              if (!dateOpen) {
                const cal = calendarFromIsoDay(day);
                if (cal) {
                  setViewYear(cal.year);
                  setViewMonth(cal.monthIndex);
                }
              }
              setDateOpen((v) => !v);
            }}
            aria-haspopup="dialog"
            aria-expanded={dateOpen}
            aria-label="Entry date"
            className="av-kicker-tight m-0 w-fit cursor-pointer"
          >
            {formatJournalDay(day)}
          </button>
          {dateOpen && (
            <div
              className="absolute left-1/2 top-[calc(100%+0.4rem)] z-30 w-[21rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border-2 border-av-ink bg-white p-3 shadow-[4px_4px_0_#1a0b0b]"
              role="dialog"
              aria-label="Entry date"
            >
              <SaMonthTitle
                year={viewYear}
                monthIndex={viewMonth}
                onPrev={() => stepViewMonth(-1)}
                onNext={() => stepViewMonth(1)}
                onPick={(y, m) => {
                  setViewYear(y);
                  setViewMonth(m);
                }}
              />
              <div className="mt-3">
                <SaMonthGrid
                  year={viewYear}
                  monthIndex={viewMonth}
                  selected={calendarFromIsoDay(day)}
                  today={todayCal}
                  onSelect={(date) => {
                    setDay(isoDayFromCalendar(date.year, date.monthIndex, date.day));
                    setDateOpen(false);
                  }}
                  onAdjacentSelect={(date) => {
                    setViewYear(date.year);
                    setViewMonth(date.monthIndex);
                  }}
                />
              </div>
            </div>
          )}
        </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            aria-label="Entry title"
            className="w-full bg-transparent text-center font-heading text-3xl font-bold outline-none placeholder:text-av-ink/30"
          />
        </div>
      </div>
      {ready ? (
        // Same left-measure as the reader: inherit nothing centered from
        // `.av-container`; explicit per-block alignment still wins.
        <div className="mt-3 w-full text-left">
          <MeyBlockNoteView editor={editor} theme="light" />
        </div>
      ) : (
        <p className="av-body">Opening…</p>
      )}
      {error && (
        <p className="m-0 text-sm font-bold" role="alert">
          {error}
        </p>
      )}
      </MeyCard>
      <MeyFABSection
        element="sun"
        items={[
          {
            id: "save",
            label: busy ? "Saving…" : entry ? "Save entry" : "Write entry",
            icon: "check",
            color: "air",
            onClick: () => void save(),
            disabled: busy || !ready,
          },
          {
            id: "cancel",
            label: "Back",
            icon: "arrowLeft",
            color: "sun",
            onClick: () => router.push(entry ? `/enlighten/${entry.id}` : "/enlighten/journal"),
          },
        ]}
      />
    </div>
  );
}
