/**
 * MeyBlockNoteView — stock BlockNote, one skin decision: the font.
 *
 * Uses `BlockNoteView` from `@blocknote/shadcn`, which supplies BlockNote's
 * own stock `ComponentsContext` (slash menu, side menu, formatting toolbar —
 * all default UI enabled). No Mey component overrides, no theme vars.
 * `editor.css` (imported last) swaps BlockNote's pinned Inter for the host
 * app's `--font-body`, and the Inter webfont is not loaded at all.
 * Re-skin one surface at a time from here — never all at once.
 */
"use client";

import type { BlockNoteViewProps } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/core/style.css";
import "@blocknote/shadcn/style.css";
import "./editor.css";

export interface MeyBlockNoteViewProps extends BlockNoteViewProps<any, any, any> {}

export function MeyBlockNoteView(props: MeyBlockNoteViewProps) {
  return <BlockNoteView {...props} />;
}
