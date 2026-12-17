"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { fetchAndCacheLesson, lessonStore, type LessonBundleRow } from "@/lib/offline";
import DiscussionThread from "./DiscussionThread";

/** Render **bold** spans in reading-step bodies (seed content is trusted). */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export default function LessonView({ lessonId, currentUserId }: { lessonId: string; currentUserId: string }) {
  const rows = useMeyStoreRows(lessonStore);
  const [fetched, setFetched] = useState<LessonBundleRow | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const bundle = await fetchAndCacheLesson(getBrowserClient(), lessonId);
        if (live) {
          if (bundle) setFetched(bundle);
          else setFailed(true);
        }
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [lessonId]);

  const bundle = rows?.find((r) => r.id === lessonId) ?? fetched;

  if (!bundle) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
        <MeyCard>
          <p style={{ color: "var(--mey-text-muted)" }}>
            {failed
              ? "This lesson is not in the offline cache and could not be fetched. Reconnect and revisit — lessons you open online are cached in IndexedDB for offline reading."
              : "Loading lesson — first open caches it offline…"}
          </p>
        </MeyCard>
      </div>
    );
  }

  const { lesson, steps, exercises } = bundle;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          Lesson · {steps.length} reading steps · {exercises.length} exercises
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.7rem,5vw,2.6rem)", lineHeight: 1.1, margin: 0 }}>
          {lesson.title}
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>{lesson.summary}</p>
      </header>

      {steps.map((step) => (
        <MeyCard key={step.id}>
          <div className="flex flex-col gap-2">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.3rem", margin: 0 }}>{step.title}</h2>
            <p className="leading-relaxed">
              <RichText text={step.body} />
            </p>
          </div>
        </MeyCard>
      ))}

      <MeyCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.3rem", margin: 0 }}>Practise this lesson</h2>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {exercises.length} exercises — multiple choice, numeric, matching and the fraction-bar slider.
              Attempts are graded on the server.
            </p>
          </div>
          <Link href={`/lessons/${lesson.id}/practice`}>
            <MeyButton>Start exercises</MeyButton>
          </Link>
        </div>
      </MeyCard>

      <DiscussionThread lessonId={lesson.id} currentUserId={currentUserId} />
    </div>
  );
}
