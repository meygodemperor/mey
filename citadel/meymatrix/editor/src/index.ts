/**
 * @meymatrix/editor — BlockNote lives here (never in @meymatrix/ui)
 * so the base kit stays light. Stock BlockNote only, no custom skin.
 * Apps import the view and the editor factory from this package —
 * never `@blocknote/*` directly.
 */
export { MeyBlockNoteView, type MeyBlockNoteViewProps } from "./MeyBlockNoteView";

// Editor factory + block types, re-exported so apps need no direct
// @blocknote/* imports.
export { useCreateBlockNote } from "@blocknote/react";
export type { Block } from "@blocknote/core";
