/**
 * New mandala — title and type. The type picker is the eye carousel: sun,
 * lightning and wheel, each wearing a bottom tag that names the option
 * (sun/lightning seat axials, wheel seats the way gateway). Creating lands
 * on the mandala's own page.
 */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyAxialCarousel,
  MeyDialog,
  MeyEyeTag,
  MeyInput,
  type MeyCoreElement,
} from "@meymatrix/ui";
import { createMeyMandala, type MeyMandalaType } from "@/lib/mandala";

const TYPE_OPTIONS: Array<{ element: MeyCoreElement; type: MeyMandalaType; label: string }> = [
  { element: "sun", type: "sun", label: "Sun" },
  { element: "lightning", type: "lightning", label: "Lightning" },
  { element: "wheel", type: "way", label: "Way" },
];

export default function NewMandalaDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A cancelled dialog reopens blank.
  useEffect(() => {
    if (open) return;
    setTitle("");
    setIndex(0);
    setError(null);
    setBusy(false);
  }, [open]);

  async function create() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const row = await createMeyMandala({ title, type: TYPE_OPTIONS[index].type });
      onClose();
      router.push(`/enlighten/mandala/${row.id}`);
    } catch {
      setError("Could not create the mandala — try again.");
    } finally {
      setBusy(false);
    }
  }

  const typeTag = (element: MeyCoreElement) => {
    const option = TYPE_OPTIONS.find((o) => o.element === element);
    if (!option) return undefined;
    return {
      bottomTag: (
        // Fixed type — the eye's cqi tag rule balloons on a picker-sized eye,
        // and the enthroned slot scales it further (×2.2), so size down again.
        <MeyEyeTag element="sun" variant="solid" size="sm" style={{ fontSize: "0.3rem" }}>
          {option.label}
        </MeyEyeTag>
      ),
    };
  };

  return (
    <MeyDialog element="sun" open={open} onClose={onClose} label="New mandala" size="lg">
      <div className="grid gap-4">
        <p className="av-h3 m-0">New mandala</p>
        <MeyInput
          element="sun"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void create();
            }
          }}
          placeholder="Title"
          aria-label="Mandala title"
          autoFocus
          disabled={busy}
        />
        <MeyAxialCarousel
          origin={null}
          elements={TYPE_OPTIONS.map((o) => o.element)}
          value={index}
          onChange={setIndex}
          tags={typeTag}
          label="Mandala type"
        />
        {error && <p className="av-body m-0">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <MeyActionButton
            element="sun"
            color="water"
            icon="check"
            label="Create mandala"
            text="Create"
            onClick={() => void create()}
            disabled={busy}
          />
          <MeyActionButton
            element="sun"
            icon="x"
            label="Cancel"
            text="Cancel"
            onClick={onClose}
            disabled={busy}
          />
        </div>
      </div>
    </MeyDialog>
  );
}
