# @meymatrix/editor

BlockNote, wrapped once: `MeyBlockNoteView` + `useCreateBlockNote` + the
`Block` type. Apps must never import `@blocknote/*` directly — this
package owns the editor surface and its comic-card skin (`editor.css`).

## Use

```tsx
import { MeyBlockNoteView, useCreateBlockNote } from "@meymatrix/editor";

const editor = useCreateBlockNote();
<MeyBlockNoteView editor={editor} initialContent={blocks} onChange={save} />
```

The view is a client component (`"use client"` inside). `react-dom` is a
required peer (BlockNote needs it).

## Reference wiring

MeyAvatar journal (`src/components/**/JournalEditor.tsx`,
`JournalReader.tsx`). For a different skin, extend `editor.css` variables
(`--font-body`) in the app — don't fork the wrapper.
