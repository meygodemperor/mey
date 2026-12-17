import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { loadCurriculum, requireSeat } from "@/lib/server-data";
import { formatDateTime } from "@/lib/learn";

export default async function DiscussionsPage() {
  const { client } = await requireSeat();
  const curriculum = await loadCurriculum(client);
  const { data: posts } = await client
    .from("meylearn_discussions")
    .select("id,lesson_id,author_id,body,created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  const authorIds = [...new Set((posts ?? []).map((p) => p.author_id as string))];
  const { data: profiles } = authorIds.length
    ? await client.from("meylearn_profiles").select("id,display_name,role").in("id", authorIds)
    : { data: [] };
  const nameById = new Map((profiles ?? []).map((p) => [p.id as string, `${p.display_name as string} (${p.role as string})`]));
  const lessonTitle = new Map(curriculum.lessons.map((l) => [l.id, l.title]));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Discussions"
        title="Lesson threads"
        description={
          <p>
            Every lesson carries its own live thread — posts stream in as learners and mentors write.
            Open a lesson to join its conversation.
          </p>
        }
      />
      {(posts ?? []).length === 0 ? (
        <MeyCard>
          <p className="m-0" style={{ color: "var(--mey-text-muted)" }}>No posts yet.</p>
        </MeyCard>
      ) : (
        <div className="flex flex-col gap-3">
          {(posts ?? []).map((p) => (
            <MeyCard key={p.id as string}>
              <div className="flex flex-col gap-1">
                <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {nameById.get(p.author_id as string) ?? "Learner"} · {formatDateTime(p.created_at as string)} ·{" "}
                  <Link href={`/lessons/${p.lesson_id as string}`} className="underline" style={{ color: "var(--mey-accent)" }}>
                    {lessonTitle.get(p.lesson_id as string) ?? "Lesson"}
                  </Link>
                </p>
                <p className="m-0 text-sm leading-relaxed whitespace-pre-wrap">{p.body as string}</p>
              </div>
            </MeyCard>
          ))}
        </div>
      )}
    </div>
  );
}
