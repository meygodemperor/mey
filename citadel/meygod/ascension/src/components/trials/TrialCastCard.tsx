"use client";

import { useState } from "react";
import { MeyCastSpellCard, MeyManifestSpellCard, MeySpellStamp } from "@meygod/core";
import { hasAnyLight, type ElementMeta } from "@meygod/core/trials";
import { useMeyAuthGate } from "@meygod/auth/gate";
import { trainSpell } from "@/lib/trials/spells";
import { useTrainingLog } from "@/lib/trials/training-log";
import TrialInput from "./TrialInput";

/** TrialCastCard — the focused direction's score card. While open it's the
 * editable cast card; once the hero stamps it, it becomes the manifested
 * (read-only) twin. The TRAIN seal straddles the bottom-right corner.
 *
 * Power's card (the sun) is special: its stamp seals the whole day, and it
 * only unlocks once at least one light rises above refusal. */
export default function TrialCastCard({ meta }: { meta: ElementMeta }) {
  const spell = trainSpell(meta.id);
  const today = useTrainingLog((s) => s.today);
  const castCard = useTrainingLog((s) => s.castCard);
  const seal = useTrainingLog((s) => s.seal);
  const { requireAuth } = useMeyAuthGate();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSun = meta.id === "sun";
  const cast = today.cast[meta.id];
  const sealed = today.sealed;

  // A sealed day is frozen — every card reads as its manifested twin.
  const manifested = sealed || cast;
  // Power's stamp seals the day, and needs at least one light above refusal.
  const blocked = isSun && !sealed && !hasAnyLight(today);
  const inert = manifested || busy || blocked;

  function onStamp() {
    setError(null);

    if (isSun) {
      if (inert) return;
      requireAuth(async () => {
        setBusy(true);
        const { error: err } = await seal();
        setBusy(false);
        if (err) setError(err);
      });
      return;
    }

    if (inert) return;
    requireAuth(() => castCard(meta.id));
  }

  const label = manifested
    ? `${spell.id} — sealed`
    : isSun
      ? `${spell.id} — seal the day`
      : `${spell.id} — cast ${meta.label}`;

  const props = {
    eyebrow: spell.type,
    title: `${meta.label} — ${meta.attribute}`,
    titleColor: meta.color,
    subtitle: spell.id,
    stamp: (
      <MeySpellStamp
        glyphs={spell.glyphs}
        name={manifested ? "Sealed" : spell.name}
        tint={meta.color}
        disabled={inert}
        onClick={inert ? undefined : onStamp}
        label={label}
      />
    ),
    children: (
      <>
        <TrialInput meta={meta} editable={!manifested} />
        {blocked && (
          <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[var(--color-text-muted)]">
            Raise at least one light above refusal to seal the day.
          </p>
        )}
        {error && (
          <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[#c1121f]">
            {error}
          </p>
        )}
      </>
    ),
  };

  return manifested ? <MeyManifestSpellCard {...props} /> : <MeyCastSpellCard {...props} />;
}
