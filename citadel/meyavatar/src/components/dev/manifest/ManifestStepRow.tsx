/**
 * Dev manifest step row — checkbox text only. Quest part row pattern.
 */
"use client";

import { useState } from "react";
import { MeyActionButton } from "@meymatrix/ui";
import { removeDevStep, toggleDevStep } from "@/lib/dev/manifest";

export default function ManifestStepRow({
  manifestId,
  milestoneId,
  step,
  locked,
}: {
  manifestId: string;
  milestoneId: string;
  step: { id: string; text: string; done: boolean };
  locked: boolean;
}) {
  const [busy, setBusy] = useState(false);

  function run(fn: () => void) {
    if (busy || locked) return;
    setBusy(true);
    try {
      fn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <p className={step.done ? "m-0 min-w-0 flex-1 truncate line-through opacity-60" : "m-0 min-w-0 flex-1 truncate"}>
        {step.text}
      </p>
      {!locked &&
        (step.done ? (
          <MeyActionButton
            element="sun"
            color="cross"
            icon="x"
            label={`Unmark ${step.text}`}
            disabled={busy}
            onClick={() => run(() => toggleDevStep(manifestId, milestoneId, step.id, false))}
            className="shrink-0"
          />
        ) : (
          <MeyActionButton
            element="sun"
            color="air"
            icon="check"
            label={`Complete ${step.text}`}
            disabled={busy}
            onClick={() => run(() => toggleDevStep(manifestId, milestoneId, step.id, true))}
            className="shrink-0"
          />
        ))}
      {!locked && (
        <MeyActionButton
          element="sun"
          color="cross"
          icon="x"
          label={`Remove ${step.text}`}
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Remove "${step.text}"?`)) run(() => removeDevStep(manifestId, milestoneId, step.id));
          }}
          className="shrink-0 opacity-60"
        />
      )}
    </div>
  );
}
