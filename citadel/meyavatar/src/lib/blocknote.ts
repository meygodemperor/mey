/**
 * Shared BlockNote creation options for the journal surfaces (read + write).
 *
 * Long-form comfort: ProseMirror only scrolls the cursor into view once it
 * reaches the very edge of the viewport (threshold 0). That forces the
 * active line to the bottom of the screen while writing. A bottom
 * `scrollMargin` makes the page scroll earlier, so the active line rides
 * higher — ~30% of the viewport on desktop, clear of the mobile dock on
 * small screens — while `scrollThreshold` stays at the true edge. The
 * split matters: a fat threshold turns the whole lower third into a
 * scroll trigger, which yanks the page mid-drag when highlight-selecting
 * and overshoots the selection. The top threshold keeps the line out from
 * under the fixed desktop nav. Mobile differs (owner, 2026-12-17): the
 * editor desks pin the scroller to the visual viewport
 * (`.bn-scroll-container`, globals.css) and the container already
 * shrinks by the formatting strip, so the strip needs no margin. The
 * active line rides a fixed 80px above the container bottom — measured
 * space below the caret line inside the card (paragraph padding +
 * trailing block + card bottom padding ≈ 63px) plus a ~16px gap. (On an
 * empty last line BlockNote drops the trailing block; the JournalEditor
 * follow-pin then pins the card edge itself — see there.) Threshold
 * equals margin on mobile so ProseMirror re-pins the line to that exact
 * distance instead of letting it drift down a line at a time (the
 * random gaps). Stable singleton per flag
 * set: the same object every render, so the editor is never recreated.
 */
export interface MeyBlockNoteComfortOptions {
  _tiptapOptions: {
    editorProps: {
      scrollThreshold: { top: number; right: number; bottom: number; left: number };
      scrollMargin: { top: number; right: number; bottom: number; left: number };
      attributes?: { spellcheck?: string };
    };
  };
}

const cached: Record<string, MeyBlockNoteComfortOptions> = {};

export function meyBlockNoteOptions(opts?: {
  /**
   * Pin `spellcheck="true"` on the editable element so the browser marks
   * misspellings and offers suggestions on right-click. Nothing in the
   * stack disables it, but nothing asserts it either — browser/OS
   * defaults (and missing distro dictionaries) decide silently. Only the
   * write surface opts in; the read surface stays clean.
   */
  spellcheck?: boolean;
}): MeyBlockNoteComfortOptions {
  const key = opts?.spellcheck ? "spell" : "plain";
  const hit = cached[key];
  if (hit) return hit;
  const desktop =
    typeof window !== "undefined" && window.innerWidth >= 640;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const built: MeyBlockNoteComfortOptions = {
    _tiptapOptions: {
      editorProps: {
        // Trigger only at the true edge; the margin below does the
        // hoisting, so mid-screen drag-selections never trip a scroll.
        scrollThreshold: desktop
          ? { top: 128, right: 0, bottom: 0, left: 0 }
          : { top: 0, right: 0, bottom: 80, left: 0 },
        scrollMargin: desktop
          ? { top: 0, right: 0, bottom: Math.round(vh * 0.3), left: 0 }
          : { top: 0, right: 0, bottom: 80, left: 0 },
      },
    },
  };
  if (opts?.spellcheck) {
    built._tiptapOptions.editorProps.attributes = { spellcheck: "true" };
  }
  cached[key] = built;
  return built;
}
