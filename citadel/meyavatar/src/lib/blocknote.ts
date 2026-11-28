/**
 * Shared BlockNote creation options for the journal surfaces (read + write).
 *
 * Long-form comfort: ProseMirror only scrolls the cursor into view once it
 * reaches the very edge of the viewport (threshold 0). That forces the
 * active line to the bottom of the screen while writing. A bottom
 * `scrollThreshold` makes the page scroll earlier, so the active line rides
 * higher — ~35% of the viewport on desktop, clear of the mobile dock on
 * small screens. The top threshold keeps the line out from under the fixed
 * desktop nav. Stable singleton: the same object every render, so the
 * editor is never recreated.
 */
export interface MeyBlockNoteComfortOptions {
  _tiptapOptions: {
    editorProps: {
      scrollThreshold: { top: number; right: number; bottom: number; left: number };
    };
  };
}

let cached: MeyBlockNoteComfortOptions | null = null;

export function meyBlockNoteOptions(): MeyBlockNoteComfortOptions {
  if (cached) return cached;
  const desktop =
    typeof window !== "undefined" && window.innerWidth >= 640;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  cached = {
    _tiptapOptions: {
      editorProps: {
        scrollThreshold: desktop
          ? { top: 128, right: 0, bottom: Math.round(vh * 0.35), left: 0 }
          : { top: 0, right: 0, bottom: 140, left: 0 },
      },
    },
  };
  return cached;
}
