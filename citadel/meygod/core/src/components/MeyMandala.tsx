"use client";

import { MeyEye } from "../eye";
import type { MeyEyeBrand } from "../eye/brands";
import {
  choiceRank,
  elementMeta,
  emptyEntry,
  entryAbyssMult,
  entryPower,
  entryPowerRank,
  entrySkyMult,
  entrySkyRank,
  formatMult,
  resolvedAbyss,
  skyRankToRank,
  CENTER_BUMP,
  NODE_SIZE,
  ORBIT_R,
  SLOT_ANGLES,
  type ChoiceElementId,
  type MandalaSlotId,
  type Rank,
  type TrialEntry,
} from "../trials";
import MeyRankBox from "./MeyRankBox";

export type { MandalaSlotId };

const SLOTS: MandalaSlotId[] = ["sky", "fire", "air", "water", "earth", "abyss"];

/** Mini seals spread wider and ride bigger eyes so each letter stamp sits
 * on its own sigil without bleeding into its neighbours. */
const MINI_ORBIT_R = 0.34;
const MINI_NODE = 0.2;
const MINI_CENTER_BUMP = 1.1;

function slotPosWith(id: MandalaSlotId, radius: number): { left: string; top: string } {
  const a = (SLOT_ANGLES[id] * Math.PI) / 180;
  return {
    left: `${(0.5 + radius * Math.cos(a)) * 100}%`,
    top: `${(0.5 + radius * Math.sin(a)) * 100}%`,
  };
}

interface SlotDisplay {
  rank: Rank;
  /** The small score tag beneath the letter. Only sky/abyss carry one —
   * the four elements wear their letter alone. */
  value?: string;
}

function slotDisplay(entry: TrialEntry, id: MandalaSlotId): SlotDisplay {
  if (id === "sky") {
    return {
      rank: skyRankToRank(entrySkyRank(entry)),
      value: formatMult(entrySkyMult(entry)),
    };
  }
  if (id === "abyss") {
    return {
      rank: choiceRank(resolvedAbyss(entry)),
      value: formatMult(entryAbyssMult(entry)),
    };
  }
  const mark = entry.marks[id as ChoiceElementId] ?? "refusal";
  return { rank: choiceRank(mark) };
}

export interface MeyMandalaProps {
  /** Training entry feeding the rank stamps. Optional in eyesOnly mode. */
  entry?: TrialEntry;
  /** container max width px. */
  size?: number;
  /** Fill the parent box (which owns the square) instead of capping to `size`. */
  fluid?: boolean;
  /** compact seal — eyes only, no satellite stamps (for history cards). */
  mini?: boolean;
  /**
   * Eyes-only seal — every node renders its bare sigil, no MeyRankBox stamps
   * anywhere. `entry` becomes optional (defaults to an empty entry).
   * For print, posters, cards — anywhere the mandala is emblem, not score.
   */
  eyesOnly?: boolean;
  /** Enthroned eye at the center. Default "god" (trials canon). */
  center?: MeyEyeBrand;
  /** Die-cut sticker outline on every eye. Default true (trials canon). */
  sticker?: boolean;
  motion?: "auto" | "full" | "off";
  onSelect?: (id: MandalaSlotId | "sun") => void;
  className?: string;
}

/** MeyMandala — the six lights orbiting the enthroned eye. Every node
 * wears a rank stamp: all seven share one tag size, the letter alone on the
 * four elements, with sky/abyss adding their multiplier and the sun its Power.
 * An untouched day reads all F. `mini` shrinks the whole seal for history
 * cards. `eyesOnly` drops every stamp for a pure sigil seal. */
export default function MeyMandala({
  entry,
  size = 640,
  fluid = false,
  mini = false,
  eyesOnly = false,
  center = "god",
  sticker = true,
  motion = "auto",
  onSelect,
  className = "",
}: MeyMandalaProps) {
  const resolved: TrialEntry = entry ?? emptyEntry();
  const power = entryPower(resolved);
  const sunRank = entryPowerRank(resolved);
  const centerLabel = `Power — rank ${sunRank}, ${power}`;

  const node = mini ? MINI_NODE : NODE_SIZE;
  const orbit = mini ? MINI_ORBIT_R : ORBIT_R;
  const bump = mini ? MINI_CENTER_BUMP : CENTER_BUMP;
  /** Every stamp — the enthroned sun and all six satellites — wears the same
   * size. The mini seal keeps them compact; the full seal rides large. */
  const stampSize = mini ? "sm" : "lg";

  const centerEye = (
    <MeyEye
      brand={center}
      fluid
      glow={false}
      sticker={sticker}
      motion={motion}
      label="MeyMandala — power"
    />
  );

  return (
    <div className={`mx-auto w-full ${className}`} style={fluid ? undefined : { maxWidth: size }}>
      <div className="relative aspect-square w-full">
        {/* center — enthroned eye, always */}
        <div
          className="absolute text-center"
          style={{
            left: "50%",
            top: "50%",
            width: `${node * bump * 100}%`,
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
          {!eyesOnly && (
            <div className={`pointer-events-none relative z-10 flex justify-center ${mini ? "-mt-[8%]" : "-mt-[12%]"}`}>
              <MeyRankBox rank={sunRank} value={mini ? undefined : String(power)} size={stampSize} />
            </div>
          )}
        </div>

        {/* satellites */}
        {SLOTS.map((id) => {
          const meta = elementMeta(id);
          const d = slotDisplay(resolved, id);
          const pos = slotPosWith(id, orbit);
          const label = `${meta.label} — ${meta.attribute}, rank ${d.rank}, ${d.value}`;
          return (
            <div
              key={id}
              className="absolute"
              style={{ ...pos, width: `${node * 100}%`, transform: "translate(-50%,-50%)" }}
            >
              <div className="relative">
                {onSelect ? (
                  <button type="button" aria-label={label} onClick={() => onSelect(id)} className="block w-full">
                    <MeyEye
                      brand={meta.brand}
                      fluid
                      glow={false}
                      sticker={sticker}
                      motion={motion}
                      label={`${meta.label} sigil`}
                    />
                  </button>
                ) : (
                  <MeyEye
                    brand={meta.brand}
                    fluid
                    glow={false}
                    sticker={sticker}
                    motion={motion}
                    label={`${meta.label} sigil`}
                  />
                )}
                {!eyesOnly && (
                  <div className={`pointer-events-none relative z-10 flex justify-center ${mini ? "-mt-[6%]" : "-mt-[18%]"}`}>
                    <MeyRankBox rank={d.rank} value={mini ? undefined : d.value} size={stampSize} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
