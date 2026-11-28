/**
 * The read-only journal surface — the same BlockNote renderer as the editor,
 * locked. Loads the stored markdown into blocks on mount.
 */
"use client";

import { useEffect, useState } from "react";
import { useCreateBlockNote } from "@meymatrix/editor";
import { MeyBlockNoteView } from "@meymatrix/editor";
import { meyBlockNoteOptions } from "@/lib/blocknote";

export default function JournalReader({ markdown }: { markdown: string }) {
  const editor = useCreateBlockNote(meyBlockNoteOptions());
  const [ready, setReady] = useState(!markdown);

  useEffect(() => {
    if (!markdown) return;
    let cancelled = false;
    void (async () => {
      try {
        const blocks = await editor.tryParseMarkdownToBlocks(markdown);
        if (!cancelled) {
          editor.replaceBlocks(editor.document, blocks);
          setReady(true);
        }
      } catch {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editor, markdown]);

  if (!ready) return <p className="av-body">Opening…</p>;
  // Left-measure: `.av-container` centers text, and default BlockNote blocks
  // inherit it (only explicit per-block alignment wins). Without this, any
  // paragraph wrapping past one line renders centered instead of left.
  return (
    <div className="mx-auto w-full max-w-2xl text-left">
      <MeyBlockNoteView editor={editor} editable={false} theme="light" />
    </div>
  );
}
