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
    /* BlockNote's pinned mobile scroll container: the desk scrolls inside
     * the visual viewport, so the caret and card frame follow above the
     * keyboard instead of behind it. App spacing for the fixed chrome
     * lives on `.bn-scroll-container` in globals.css. */
    <div className="bn-scroll-container">
      <section className="av-section-tight">
        <div className="av-container">
          <JournalEditor />
        </div>
      </section>
    </div>
  );
}
