"use client";

import { MeyDotsSeal, MeyEye, MeySpellButton, MeyTagBox } from "@meygod/core";
import type { ElementMeta } from "@meygod/core/trials";
import { guideFor } from "@/lib/trials/guides";
import { trainSpell } from "@/lib/trials/spells";

/** TrialGuide — the details beside the score card: a mini hero (the landing
 * hero, small — dots, sticker, type tag, name, caption), the brief, and the
 * doorway to the fuller practice. Page content, never a card. */
export default function TrialGuide({ meta }: { meta: ElementMeta }) {
  const guide = guideFor(meta.id);
  const spell = trainSpell(meta.id);

  return (
    <div>
      {/* Mini hero — the landing hero at scale. */}
      <div className="text-center">
        <div className="relative mx-auto w-[124px] sm:w-[150px]">
          <MeyDotsSeal color={`${meta.color}38`} className="inset-[-12%]" />
          <div className="relative z-10 w-full">
            <MeyEye
              brand={meta.brand}
              fluid
              float
              bodyMotion="full"
              glow={meta.color}
              sticker
              motion="auto"
              label={meta.attribute}
            />
          </div>
        </div>

        <div className="mt-5 inline-block">
          <div className="relative">
            <div className="absolute -top-5 right-1 z-20">
              <MeyTagBox color="red" alt size="sm">
                {meta.label}
              </MeyTagBox>
            </div>
            <span
              className="font-[family-name:var(--font-heading)] text-3xl font-bold uppercase leading-none tracking-wide sm:text-4xl"
              style={{ color: meta.color }}
            >
              {meta.attribute}
            </span>
          </div>
        </div>

        <div className="caption-row -mt-1">
          <span className="sfx-pop">
            <span className="caption-box text-[10px] sm:text-xs">{guide.tagline}</span>
          </span>
        </div>
      </div>

      <div className="mt-6 space-y-2 text-sm leading-snug text-[#1a0b0b]">
        {guide.body.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>

      {guide.cta && (
        <div className="mt-5 flex justify-center">
          <MeySpellButton
            glyphs={spell.glyphs}
            name={guide.cta.label}
            size="sm"
            tint={meta.color}
            href={guide.cta.href}
            label={guide.cta.label}
          />
        </div>
      )}
    </div>
  );
}
