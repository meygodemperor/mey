"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MeyCard } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import PracticeSession from "@/components/PracticeSession";
import { lessonStore, type ExerciseClient } from "@/lib/offline";

function SkillPractice() {
  const params = useSearchParams();
  const skillId = params.get("skill") ?? "";
  const [exercises, setExercises] = useState<ExerciseClient[] | null>(null);
  const [title, setTitle] = useState("Skill practice");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const client = getBrowserClient();
      const { data: exData } = await client
        .from("meylearn_exercises")
        .select("id,lesson_id,skill_id,kind,prompt,prompt_data,hint,sort")
        .eq("skill_id", skillId)
        .order("sort");
      const { data: skill } = await client
        .from("meylearn_skills")
        .select("title")
        .eq("id", skillId)
        .maybeSingle();
      if (!live) return;
      if (skill?.title) setTitle(`Review: ${skill.title as string}`);
      if (exData && exData.length > 0) {
        setExercises(exData as ExerciseClient[]);
        return;
      }
      // Offline: gather the skill's exercises from cached lesson bundles.
      const bundles = await lessonStore.readAll();
      const fromCache = bundles.flatMap((b) => b.exercises).filter((e) => e.skill_id === skillId);
      if (live) {
        if (fromCache.length) setExercises(fromCache);
        else setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [skillId]);

  if (failed) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <MeyCard>
          <p style={{ color: "var(--mey-text-muted)" }}>
            No exercises found for this skill{skillId ? ` (${skillId})` : ""} in cache or online.
          </p>
        </MeyCard>
      </div>
    );
  }
  if (!exercises) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <MeyCard>
          <p style={{ color: "var(--mey-text-muted)" }}>Loading review exercises…</p>
        </MeyCard>
      </div>
    );
  }
  return <PracticeSession exercises={exercises} title={title} doneHref="/reviews" doneLabel="Back to reviews" />;
}

export default function PracticePage() {
  return (
    <Suspense>
      <SkillPractice />
    </Suspense>
  );
}
