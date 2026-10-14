import type { MeySpellGlyph } from "@meygod/core";
import { ELEMENTS, SUN, type ElementMeta } from "@meygod/core/trials";

/**
 * Every direction's training is cast as a TRAIN spell. The sequence is always
 * `god · foundry · <sigil>` — MeyGod enthroned, MeyFoundry (Earth = Trials) as
 * the working hand, then the direction's own sigil. The id is the spell's
 * registry key: `meygod-meyfoundry-<sigil>`.
 */

export type SpellType = "TRAIN";

export interface TrainSpell {
  /** Registry key, e.g. "meygod-meyfoundry-buddy". */
  id: string;
  type: SpellType;
  /** The glyph crown, left → right. */
  glyphs: MeySpellGlyph[];
  /** The spell's name — worn on the seal's base tag. */
  name: string;
  /** The direction this spell trains. */
  card: ElementMeta["id"];
}

/** The middle glyph — Earth / Trials — is constant across every TRAIN spell. */
const FOUNDRY: MeySpellGlyph = { brand: "foundry", title: "MeyFoundry — Trials" };
const GOD: MeySpellGlyph = { brand: "god", title: "MeyGod" };

function spellFor(meta: ElementMeta): TrainSpell {
  return {
    id: `meygod-meyfoundry-${meta.brand}`,
    type: "TRAIN",
    glyphs: [GOD, FOUNDRY, { brand: meta.brand, title: `${meta.label} — ${meta.attribute}` }],
    name: meta.label,
    card: meta.id,
  };
}

/** Every direction's TRAIN spell, in mandala order. */
export const TRAIN_SPELLS: TrainSpell[] = [...ELEMENTS, SUN].map(spellFor);

const BY_CARD = new Map(TRAIN_SPELLS.map((s) => [s.card, s]));

export function trainSpell(card: ElementMeta["id"]): TrainSpell {
  return BY_CARD.get(card) ?? TRAIN_SPELLS[0];
}
