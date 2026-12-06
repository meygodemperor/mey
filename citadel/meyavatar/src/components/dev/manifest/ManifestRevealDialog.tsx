/**
 * Dev manifest reveal — name a mystery milestone. Mirrors the mandala dialog.
 */
"use client";

import { useEffect, useState } from "react";
import { MeyActionButton, MeyDialog, MeyInput } from "@meymatrix/ui";
import { revealDevMystery } from "@/lib/dev/manifest";

export default function ManifestRevealDialog({
  open,
  manifestId,
  milestoneId,
  onClose,
}: {
  open: boolean;
  manifestId: string;
  milestoneId: string | null;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setName("");
    setError(null);
  }, [open ]);

  function reveal() {
    if (!milestoneId || !name.trim()) {
      setError("Give the revealed milestone a name.");
      return;
    }
    try {
      revealDevMystery(manifestId, milestoneId, name);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reveal — try again.");
    }
  }

  return (
    <MeyDialog element="sun" open={open} onClose={onClose} label="Reveal the mystery" size="sm">
      <div className="grid gap-4 select-text">
        <p className="av-h3 m-0">What was hiding here?</p>
        <MeyInput
          element="sun"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              reveal();
            }
          }}
          placeholder="Name the revealed milestone"
          aria-label="Revealed milestone name"
          autoFocus
        />
        {error && <p className="av-body m-0" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <MeyActionButton element="sun" color="air" icon="check" label="Reveal milestone" text="Reveal" onClick={reveal} />
          <MeyActionButton element="sun" icon="x" label="Cancel" text="Cancel" onClick={onClose} />
        </div>
      </div>
    </MeyDialog>
  );
}
