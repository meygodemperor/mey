/**
 * The blank desk — client boundary that owns the no-SSR editor import
 * (`ssr: false` is illegal in Server Components, so it lives here, not in
 * the page). Saving lands on the new entry.
 */
"use client";

import dynamic from "next/dynamic";

const JournalEditor = dynamic(() => import("./JournalEditor"), {
  ssr: false,
  loading: () => (
    <section className="av-section-tight">
      <div className="av-container">
        <p className="av-body">Opening…</p>
      </div>
    </section>
  ),
});

export default function JournalNewStage() {
  return (
    <section className="av-section-tight">
      <div className="av-container">
        <JournalEditor />
      </div>
    </section>
  );
}
