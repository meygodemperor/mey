"use client";

import { MeyEye, type EyeVariant } from "@/eye";
import { toEyeMotion, useTheme } from "@/lib/store";
import RankBox from "@/components/RankBox";
import {
  abyssRank,
  calcPower,
  elementRank,
  formatElement,
  formatMult,
  formatPower10,
  powerRank,
  skyRank,
  type Rank,
  type TrialInputs,
} from "@/lib/trials/scores";
import {
  CENTER_BUMP,
  NODE_SIZE,
  slotPos,
  type MandalaSlotId,
} from "@/lib/trials/mandala-geometry";

export type { MandalaSlotId };

export interface MandalaSlotDef {
  id: MandalaSlotId;
  variant: EyeVariant;
  brand: string;
  training: string;
}

/** Slot defs — canon fills from SYMBOLISM.md. Position is owned by
 * mandala-geometry.ts (60% star points); this file owns only identity. */
export const MANDALA_SLOTS: MandalaSlotDef[] = [
  { id: "sky", variant: "empire", brand: "#44ffff", training: "transcend" },
  { id: "fire", variant: "cult", brand: "#FFE600", training: "exercise" },
  { id: "air", variant: "buddy", brand: "#22e06a", training: "meditation" },
  { id: "water", variant: "hero", brand: "#0066ff", training: "reading" },
  { id: "earth", variant: "foundry", brand: "#cc00ff", training: "hero's labor" },
  { id: "abyss", variant: "vanguard", brand: "#ff0066", training: "failure" },
];

export const GOD_BRAND = "#ff0606";

export interface MeyMandalaProps {
  values: TrialInputs;
  /** container max width px. */
  size?: number;
  /** selected rite marker (reserved for future selection display). */
  focus?: MandalaSlotId | null;
  /** extension point: custom renderer under a sigil (fonts / component types). */
  slotRenderer?: (slot: MandalaSlotDef, ctx: { rank: Rank; value: string }) => React.ReactNode;
  /** spin the satellite eyes; default off. Pupil motion untouched. */
  spin?: boolean | { durationS?: number; clockwise?: boolean };
  motion?: "auto" | "full" | "off";
  onSelect?: (id: MandalaSlotId | "sun") => void;
  className?: string;
}

function rankForSlot(id: MandalaSlotId, values: TrialInputs): Rank {
  if (id === "sky") return skyRank(values.sky);
  if (id === "abyss") return abyssRank(values.abyss);
  if (id === "air") return elementRank(values.air);
  if (id === "water") return elementRank(values.water);
  if (id === "earth") return elementRank(values.earth);
  return elementRank(values.fire);
}

function valueForSlot(id: MandalaSlotId, values: TrialInputs): string {
  if (id === "sky" || id === "abyss") return formatMult(id === "sky" ? values.sky : values.abyss);
  if (id === "air") return formatElement(values.air);
  if (id === "water") return formatElement(values.water);
  if (id === "earth") return formatElement(values.earth);
  return formatElement(values.fire);
}

export default function MeyMandala({
  values,
  size = 640,
  focus = null,
  slotRenderer,
  spin = false,
  motion,
  onSelect,
  className = "",
}: MeyMandalaProps) {
  const storeMotion = useTheme((s) => s.motion);
  const eyeMotion = motion ?? toEyeMotion(storeMotion);
  const power = calcPower(values);
  const grade = powerRank(power);
  const spinStyle =
    spin ?
      {
        animation: `meymandala-spin ${(typeof spin === "object" ? spin.durationS : undefined) ?? 60}s linear infinite${typeof spin === "object" && spin.clockwise === false ? " reverse" : ""}`,
      }
    : undefined;
  const centerLabel = `Power — grade ${grade}, ${formatPower10(power)}`;
  const centerEye = (
    <MeyEye
      variant="god"
      fluid
      glow={false}
      sticker={{ width: 6, edgeWidth: 12 }}
      motion={eyeMotion}
      label="MeyGOD — power"
    />
  );

  return (
    <div className={`mx-auto w-full ${className}`} style={{ maxWidth: size }}>
      <div className="relative aspect-square w-full">
        {/* center — MeyGOD enthroned, always */}
        <div
          className="absolute text-center"
          style={{
            left: "50%",
            top: "50%",
            width: `${NODE_SIZE * CENTER_BUMP * 100}%`,
            transform: "translate(-50%,-50%)",
          }}
        >
          {onSelect ? (
            <button type="button" aria-label={centerLabel} onClick={() => onSelect("sun")} className="block w-full">
              {centerEye}
            </button>
          ) : (
            centerEye
          )}
          <div className="relative z-10 -mt-[18%]">
            <RankBox
              responsive
              rank={grade}
              value={formatPower10(power)}
              numberClassName="relative z-10 -mt-1 whitespace-nowrap"
            />
          </div>
        </div>
        {/* satellites — floating sigils on the 60% star points, all stickered. */}
        {MANDALA_SLOTS.map((slot) => {
          const rank = rankForSlot(slot.id, values);
          const value = valueForSlot(slot.id, values);
          const label = `${slot.training} — rank ${rank}, ${value}`;
          const pos = slotPos(slot.id);
          const inner = (
            <div className="w-full text-center">
              <div className="w-full" style={spinStyle}>
                <MeyEye
                  variant={slot.variant}
                  fluid
                  glow={false}
                  sticker={{ width: 6, edgeWidth: 12 }}
                  motion={eyeMotion}
                  label={`${slot.training} sigil`}
                />
              </div>
              {slotRenderer ? (
                slotRenderer(slot, { rank, value })
              ) : (
                <RankBox compact rank={rank} value={value} className="relative z-10 -mt-[18%]" numberClassName="relative z-10 -mt-1 whitespace-nowrap" />
              )}
            </div>
          );
          return (
            <div
              key={slot.id}
              className="absolute"
              style={{ ...pos, width: `${NODE_SIZE * 100}%`, transform: "translate(-50%,-50%)" }}
            >
              {onSelect ? (
                <button
                  type="button"
                  aria-label={label}
                  onClick={() => onSelect(slot.id)}
                  className="block w-full"
                >
                  {inner}
                </button>
              ) : (
                inner
              )}
            </div>
          );
        })}
      </div>
      <style>{`@keyframes meymandala-spin { to { transform: rotate(360deg); } } @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`}</style>
    </div>
  );
}
