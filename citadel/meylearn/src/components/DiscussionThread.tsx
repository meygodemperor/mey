"use client";

import { useEffect, useRef, useState } from "react";
import { MeyButton, MeyCard, MeyTextarea } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import { formatDateTime } from "@/lib/learn";

interface Post {
  id: string;
  lesson_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

/** Live lesson discussion: initial fetch under RLS, then Realtime INSERTs. */
export default function DiscussionThread({ lessonId, currentUserId }: { lessonId: string; currentUserId: string }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const client = getBrowserClient();
    let live = true;
    (async () => {
      const { data } = await client
        .from("meylearn_discussions")
        .select("id,lesson_id,author_id,body,created_at")
        .eq("lesson_id", lessonId)
        .order("created_at", { ascending: true })
        .limit(66);
      if (!live || !data) return;
      setPosts(data as Post[]);
      const authorIds = [...new Set((data as Post[]).map((p) => p.author_id))];
      if (authorIds.length) {
        const { data: profiles } = await client
          .from("meylearn_profiles")
          .select("id,display_name")
          .in("id", authorIds);
        if (live && profiles) {
          setNames(new Map(profiles.map((p) => [p.id as string, p.display_name as string])));
        }
      }
    })();
    const unsubscribe = subscribeTableChanges(client, {
      table: "meylearn_discussions",
      filter: `lesson_id=eq.${lessonId}`,
      onEvent: (change) => {
        if (change.event !== "INSERT") return;
        const rec = change.record as unknown as Post;
        if (!rec.id || rec.lesson_id !== lessonId) return;
        setPosts((prev) => (prev.some((p) => p.id === rec.id) ? prev : [...prev, rec]));
      },
    });
    return () => {
      live = false;
      unsubscribe();
    };
  }, [lessonId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [posts.length]);

  async function post() {
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/discussions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lesson_id: lessonId, body: text }),
    });
    const data = (await res.json().catch(() => ({}))) as { post?: Post; error?: string };
    if (!res.ok || !data.post) {
      setError(data.error ?? "could not post");
    } else {
      setDraft("");
      setPosts((prev) => (prev.some((p) => p.id === data.post!.id) ? prev : [...prev, data.post!]));
      setNames((m) => (m.has(currentUserId) ? m : new Map(m).set(currentUserId, "You")));
    }
    setBusy(false);
  }

  return (
    <MeyCard>
      <div className="flex flex-col gap-4">
        <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.4rem", margin: 0 }}>Lesson discussion</h2>
        {posts.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No posts yet — ask the first question about this lesson.
          </p>
        ) : (
          <ol className="flex flex-col gap-3" aria-label="Posts">
            {posts.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border px-3 py-2"
                style={{
                  borderColor: "var(--mey-line)",
                  background: p.author_id === currentUserId ? "var(--mey-surface-muted)" : "transparent",
                }}
              >
                <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {names.get(p.author_id) ?? (p.author_id === currentUserId ? "You" : "Learner")} ·{" "}
                  {formatDateTime(p.created_at)}
                </p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{p.body}</p>
              </li>
            ))}
          </ol>
        )}
        <div ref={bottomRef} />
        <div className="flex flex-col gap-2">
          <label htmlFor={`disc-${lessonId}`} className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Post to this lesson
          </label>
          <MeyTextarea
            id={`disc-${lessonId}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            placeholder="Ask, explain, or show your working…"
          />
          {error && (
            <p role="alert" className="text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
              {error}
            </p>
          )}
          <MeyButton type="button" disabled={busy || !draft.trim()} onClick={() => void post()} className="w-fit">
            {busy ? "Posting…" : "Post"}
          </MeyButton>
        </div>
      </div>
    </MeyCard>
  );
}
