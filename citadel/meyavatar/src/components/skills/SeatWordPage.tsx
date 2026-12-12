/**
 * SeatWordPage — the generic slug page at depth two under Skills. One
 * slug takes one word of the Skills mandala: the header shows the eye
 * chain (the sun eye that represents Skills, then this word's own eye)
 * above the word as title. Below it, the whole remaining screen is the
 * MeyGraphEditor canvas — blocks are created/edited through its dialog,
 * selected, dragged, and linked there; the graph persists locally per
 * slug (live on every change) until the sync table lands.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MeyGraphEditor, type MeyGraphEditorValue } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { loadSkillGraph, saveSkillGraph } from "@/lib/skill-graph";
import { slugifyWord, skillsWordEntries, useSkillsMandala } from "./SkillsTabs";

export default function SeatWordPage({ slug }: { slug: string }) {
  const { rows, mandala } = useSkillsMandala();
  const [graph, setGraph] = useState<MeyGraphEditorValue>({ nodes: [], edges: [] });
  const loadedSlugRef = useRef<string | null>(null);

  useEffect(() => {
    setGraph(loadSkillGraph(slug));
    loadedSlugRef.current = slug;
  }, [slug]);

  function handleChange(next: MeyGraphEditorValue) {
    setGraph(next);
    if (loadedSlugRef.current === slug) saveSkillGraph(slug, next);
  }

  const entries = mandala ? skillsWordEntries(mandala) : [];
  const index = entries.findIndex((e) => slugifyWord(e.word) === slug);
  const entry = index >= 0 ? entries[index] : undefined;

  if (rows === null) {
    return (
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-body">Opening…</p>
        </div>
      </section>
    );
  }

  if (!mandala || !entry) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-4">
          <p className="av-body">That page isn&apos;t here — it may not be seated in Skills yet.</p>
          <Link className="av-link" href="/evolve/skills">
            Back to Skills
          </Link>
        </div>
      </section>
    );
  }

  const prevEntry = entries.length > 1 ? entries[(index - 1 + entries.length) % entries.length] : null;
  const nextEntry = entries.length > 1 ? entries[(index + 1) % entries.length] : null;
  const hrefFor = (word: string) => `/evolve/skills/${slugifyWord(word)}`;

  return (
    <section className="av-section-tight">
      <div className="av-container grid gap-6">
        {/* One tab box at the top: the depth header itself (parent eye,
            own eye, title, prev/next) — fixed, never scrolling away. */}
        <SeatSlugHeader
          title={entry.word}
          centerHref="/evolve/skills"
          eyes={[
            { element: "earth", label: "Evolve", href: "/evolve" },
            { element: "sun", label: "Skills", href: "/evolve/skills" },
            { element: entry.eye, label: entry.word, href: hrefFor(entry.word) },
          ]}
          prev={prevEntry ? { label: prevEntry.word, href: hrefFor(prevEntry.word) } : null}
          next={nextEntry ? { label: nextEntry.word, href: hrefFor(nextEntry.word) } : null}
        />
        {/* The drawing canvas: below the fixed tab bar, down to the
            bottom of the screen (see .skill-canvas in globals). */}
        <div className="skill-canvas rounded-lg border-2 border-black">
          <MeyGraphEditor
            value={graph}
            onChange={handleChange}
            defaultEye={entry.eye}
            label={`${entry.word} graph canvas`}
          />
        </div>
      </div>
    </section>
  );
}
