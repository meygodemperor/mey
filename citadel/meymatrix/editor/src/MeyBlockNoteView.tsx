/**
 * MeyBlockNoteView — stock BlockNote, no custom skin.
 *
 * Uses `BlockNoteView` from `@blocknote/shadcn`, which supplies BlockNote's
 * own stock `ComponentsContext` (slash menu, side menu, formatting toolbar —
 * all default UI enabled). No Mey component overrides, no editor.css, no
 * theme vars. Re-skin one surface at a time from here — never all at once.
 */
"use client";

import type { BlockNoteViewProps } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/core/style.css";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/shadcn/style.css";

export interface MeyBlockNoteViewProps extends BlockNoteViewProps<any, any, any> {}

export function MeyBlockNoteView(props: MeyBlockNoteViewProps) {
  return <BlockNoteView {...props} />;
}
