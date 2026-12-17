import { MeyCard, MeyTable, MeyTag } from "@meymatrix/ui";
import type { AssessmentRow, Catalogue, SessionRow } from "@/lib/board-types";
import { deriveAllSkills } from "@/lib/matrix";
import { LevelPips, EmptyNote } from "./BoardBits";

export function SkillProgression({
  catalogue,
  sessions,
  assessments,
}: {
  catalogue: Catalogue;
  sessions: SessionRow[];
  assessments: AssessmentRow[];
}) {
  const skills = deriveAllSkills(catalogue, sessions, assessments);
  if (!sessions.length) {
    return (
      <MeyCard className="p-6">
        <EmptyNote>
          No session rows yet, so every skill is unrated. Import a headset export or log a
          scored practice run and this board derives levels from it — the formula is on the
          progression shelf.
        </EmptyNote>
      </MeyCard>
    );
  }
  return (
    <div className="grid gap-4">
      <MeyCard className="p-5">
        <MeyTable
          caption="Skill levels: derived from sessions, beside manual assessments"
          columns={[
            { key: "skill", label: "Skill" },
            { key: "level", label: "Shown" },
            { key: "derived", label: "Derived" },
            { key: "assessed", label: "Assessed" },
            { key: "evidence", label: "Evidence" },
          ]}
          rows={skills.map((s) => ({
            skill: (
              <span>
                <strong>{s.skill.title}</strong>
                {s.manualNote && (
                  <span className="block text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    “{s.manualNote}”
                  </span>
                )}
              </span>
            ),
            level: (
              <span className="inline-flex items-center gap-2">
                <LevelPips level={s.level} />
                {s.level > 0 ? `${s.level}/6` : "unrated"}
              </span>
            ),
            derived:
              s.derivedLevel > 0
                ? `level ${s.derivedLevel} (avg ${Math.round(s.avgScore ?? 0)}, best ${s.bestScore})`
                : "no scored evidence",
            assessed: s.manualLevel ? `level ${s.manualLevel}` : "—",
            evidence: `${s.scoredCount} scored of ${s.sessionCount} rows`,
          }))}
        />
      </MeyCard>
      <div className="flex flex-wrap gap-2">
        {skills
          .filter((s) => s.level === 0)
          .map((s) => (
            <MeyTag key={s.skill.id} variant="secondary">
              Unrated: {s.skill.title}
            </MeyTag>
          ))}
      </div>
    </div>
  );
}
