"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import type { Profile, Skill } from "@/lib/board-types";

/**
 * AssessmentForm — the manual half of skill progression. A trainee
 * assesses themself; a coach assesses any trainee assigned to them
 * (the server checks, RLS agrees). The latest assessment feeds the
 * shown level alongside the session-derived one.
 */
export default function AssessmentForm({
  skills,
  traineeOptions,
  defaultTraineeId,
}: {
  skills: Skill[];
  traineeOptions: Profile[];
  defaultTraineeId: string;
}) {
  const router = useRouter();
  const [traineeId, setTraineeId] = useState(defaultTraineeId);
  const [skillId, setSkillId] = useState(skills[0]?.id ?? "");
  const [level, setLevel] = useState("3");
  const [noteText, setNoteText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    const res = await fetch("/api/assessments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        trainee_id: traineeId,
        skill_id: skillId,
        level: Number(level),
        note: noteText,
      }),
    });
    const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    setBusy(false);
    if (!res.ok) {
      setNote(String(j.error ?? "assessment failed"));
      return;
    }
    setNoteText("");
    setNote("Assessment recorded. The Skills board now shows it beside the derived level.");
    router.refresh();
  }

  const field = "grid gap-1.5";
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {traineeOptions.length > 1 && (
        <div className={field}>
          <MeyLabel htmlFor="af-trainee">Trainee</MeyLabel>
          <MeySelect
            id="af-trainee"
            aria-label="Trainee being assessed"
            value={traineeId}
            onChange={(e) => setTraineeId(e.target.value)}
          >
            {traineeOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.display_name}
              </option>
            ))}
          </MeySelect>
        </div>
      )}
      <div className={field}>
        <MeyLabel htmlFor="af-skill">Skill</MeyLabel>
        <MeySelect
          id="af-skill"
          aria-label="Skill being assessed"
          value={skillId}
          onChange={(e) => setSkillId(e.target.value)}
        >
          {skills.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </MeySelect>
      </div>
      <div className={field}>
        <MeyLabel htmlFor="af-level">Level (1–6)</MeyLabel>
        <MeySelect
          id="af-level"
          aria-label="Assessed level, one to six"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={String(n)}>
              Level {n}
            </option>
          ))}
        </MeySelect>
      </div>
      <div className={`${field} sm:col-span-2`}>
        <MeyLabel htmlFor="af-note">Note (optional)</MeyLabel>
        <MeyInput
          id="af-note"
          placeholder="What did you actually see?"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <MeyButton type="submit" disabled={busy}>
          {busy ? "Recording…" : "Record assessment"}
        </MeyButton>
        {note && (
          <span role="status" className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {note}
          </span>
        )}
      </div>
    </form>
  );
}
