/**
 * One mandala card — the type eye and the title. Clicking opens the mandala.
 */
"use client";

import { useRouter } from "next/navigation";
import { MeyCard, MeyEye } from "@meymatrix/ui";
import { MANDALA_TYPE_EYE, type MeyMandalaRow } from "@/lib/mandala";

const CARD_EYE_SIZE = 66;

export default function MandalaCard({ mandala }: { mandala: MeyMandalaRow }) {
  const router = useRouter();

  return (
    <MeyCard
      element="sun"
      interactive
      onClick={() => router.push(`/enlighten/mandala/${mandala.id}`)}
      className="mx-auto w-full max-w-2xl cursor-pointer text-left"
      data-mandala-card
      data-mandala-id={mandala.id}
    >
      <div className="flex min-w-0 max-w-2xl items-center gap-4">
        <MeyEye
          element={MANDALA_TYPE_EYE[mandala.type]}
          size={CARD_EYE_SIZE}
          crop
          className="shrink-0"
        />
        <span className="font-heading block truncate text-xl leading-tight font-bold">
          {mandala.title}
        </span>
      </div>
    </MeyCard>
  );
}
