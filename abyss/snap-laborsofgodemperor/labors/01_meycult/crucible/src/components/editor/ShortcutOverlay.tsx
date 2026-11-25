import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface ShortcutGroup {
  name: string;
  shortcuts: { keys: string; action: string }[];
}

const SHORTCUTS: ShortcutGroup[] = [
  {
    name: "Tools",
    shortcuts: [
      { keys: "V", action: "Select / Move" },
      { keys: "R", action: "Rectangle" },
      { keys: "O", action: "Ellipse" },
      { keys: "L", action: "Line" },
      { keys: "T", action: "Text" },
      { keys: "I", action: "Eyedropper" },
      { keys: "H", action: "Hand / Pan" },
      { keys: "Z", action: "Zoom" },
    ],
  },
  {
    name: "Editing",
    shortcuts: [
      { keys: "Ctrl+Z", action: "Undo" },
      { keys: "Ctrl+Shift+Z", action: "Redo" },
      { keys: "Delete", action: "Delete selected layer" },
      { keys: "Ctrl+D", action: "Duplicate selected" },
      { keys: "Ctrl+A", action: "Select all layers" },
      { keys: "Esc", action: "Deselect / Cancel" },
    ],
  },
  {
    name: "Layers",
    shortcuts: [
      { keys: "Ctrl+]", action: "Bring Forward" },
      { keys: "Ctrl+[", action: "Send Backward" },
      { keys: "Ctrl+Shift+]", action: "Bring to Front" },
      { keys: "Ctrl+Shift+[", action: "Send to Back" },
      { keys: "Ctrl+G", action: "Group" },
      { keys: "Ctrl+Shift+G", action: "Ungroup" },
    ],
  },
  {
    name: "View",
    shortcuts: [
      { keys: "Ctrl++", action: "Zoom In" },
      { keys: "Ctrl+-", action: "Zoom Out" },
      { keys: "Ctrl+0", action: "Fit to Screen" },
      { keys: "Space + drag", action: "Pan Canvas" },
    ],
  },
  {
    name: "Nudge",
    shortcuts: [
      { keys: "Arrow Keys", action: "Move 1px" },
      { keys: "Shift+Arrow", action: "Move 10px" },
    ],
  },
];

function ShortcutOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const filtered = SHORTCUTS
    .map((g) => ({
      ...g,
      shortcuts: g.shortcuts.filter(
        (s) =>
          s.keys.toLowerCase().includes(search.toLowerCase()) ||
          s.action.toLowerCase().includes(search.toLowerCase()),
      ),
    }))
    .filter((g) => g.shortcuts.length > 0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <div className="mb-3">
          <Input
            placeholder="Search shortcuts…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-sm"
            autoFocus
          />
        </div>
        <div className="max-h-80 space-y-4 overflow-auto">
          {filtered.map((group) => (
            <div key={group.name}>
              <h4 className="mb-2 text-xs font-heading uppercase tracking-wider text-muted-foreground">
                {group.name}
              </h4>
              <div className="space-y-1">
                {group.shortcuts.map((s) => (
                  <div key={s.action} className="flex items-center justify-between rounded px-2 py-1 text-sm">
                    <span>{s.action}</span>
                    <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { ShortcutOverlay, SHORTCUTS };
