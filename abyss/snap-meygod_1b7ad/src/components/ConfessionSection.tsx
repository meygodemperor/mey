"use client";

import { useEffect, useState, useCallback } from "react";
import { getComments, addComment } from "@/lib/supabase/client";
import { RippleButton } from "@/components/ui/ripple-button";

interface Comment {
  id: number;
  page_slug: string;
  author_name: string;
  content: string;
  created_at: string;
}

interface ConfessionSectionProps {
  pageSlug: string;
}

export function ConfessionSection({ pageSlug }: ConfessionSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [name, setName] = useState("");
  const [confession, setConfession] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    getComments(pageSlug).then(setComments);
  }, [pageSlug]);

  const handleSubmit = useCallback(async () => {
    if (!confession.trim()) return;
    setSubmitting(true);
    await addComment(pageSlug, name || "Anonymous", confession);
    setConfession("");
    setSubmitting(false);
    setDone(true);
    const fresh = await getComments(pageSlug);
    setComments(fresh);
  }, [confession, name, pageSlug]);

  return (
    <section className="relative mt-16 pt-8 border-t border-line/10 not-prose">
      <h3 className="text-lg font-bold text-text mb-6">Confession</h3>

      <div className="mb-6 space-y-3">
        <input
          type="text"
          placeholder="Your name (or leave blank)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-4 py-2 rounded-lg bg-surface border border-line/20 text-text placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors text-sm"
        />
        <textarea
          placeholder="Speak your confession..."
          value={confession}
          onChange={(e) => setConfession(e.target.value)}
          rows={3}
          className="w-full px-4 py-2 rounded-lg bg-surface border border-line/20 text-text placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors text-sm resize-none"
        />
        <RippleButton
          onClick={handleSubmit}
          disabled={submitting || !confession.trim()}
          rippleColor="rgba(255,6,6,0.4)"
          className="rounded-lg font-bold tracking-wider px-6 py-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: "linear-gradient(135deg, #0d0303, #5c0d0d)", color: "#ffffff", border: "2px solid var(--color-accent)" }}
        >
          {submitting ? "Submitting..." : done ? "Confessed. Speak more." : "Confess"}
        </RippleButton>
      </div>

      {comments.length > 0 && (
        <div className="space-y-4">
          {comments.map((c) => (
            <div key={c.id} className="p-4 rounded-lg bg-surface/90 border border-line/10">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-accent-2">{c.author_name}</span>
                <span className="text-[10px] text-text-muted">
                  {new Date(c.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
              <p className="text-sm text-text-muted leading-relaxed">{c.content}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
