"use client"

import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { motion } from "framer-motion"

interface RarityTier {
  tier: number
  name: string
  color: string
  ilvlMin: number
  ilvlMax: number
  prefixes: number
  suffixes: number
  effectSlots: number
}

const RARITY_TIERS: RarityTier[] = [
  { tier: 1, name: "Common", color: "#9d9d9d", ilvlMin: 1, ilvlMax: 2, prefixes: 1, suffixes: 0, effectSlots: 0 },
  { tier: 2, name: "Uncommon", color: "#1eff00", ilvlMin: 3, ilvlMax: 4, prefixes: 1, suffixes: 1, effectSlots: 1 },
  { tier: 3, name: "Rare", color: "#0070dd", ilvlMin: 5, ilvlMax: 6, prefixes: 2, suffixes: 1, effectSlots: 1 },
  { tier: 4, name: "Epic", color: "#a335ee", ilvlMin: 7, ilvlMax: 8, prefixes: 2, suffixes: 2, effectSlots: 2 },
  { tier: 5, name: "Mythic", color: "#ff8000", ilvlMin: 9, ilvlMax: 12, prefixes: 3, suffixes: 2, effectSlots: 3 },
]

interface RaritySelectorProps {
  value: number
  onChange: (tier: number) => void
  disabled?: boolean
}

export function RaritySelector({
  value,
  onChange,
  disabled = false,
}: RaritySelectorProps) {
  const selected = RARITY_TIERS.find((t) => t.tier === value) ?? RARITY_TIERS[0]

  return (
    <Card className="border-[#1a3a24]">
      <CardContent className="space-y-4 p-4">
        <div className="flex gap-3">
          {RARITY_TIERS.map((tier) => {
            const isSelected = tier.tier === value
            return (
              <motion.button
                key={tier.tier}
                type="button"
                disabled={disabled}
                whileTap={disabled ? undefined : { scale: 0.95 }}
                onClick={() => onChange(tier.tier)}
                className={cn(
                  "relative flex flex-1 flex-col items-center gap-1.5 rounded border p-3 transition-all duration-200",
                  isSelected
                    ? "z-10 -translate-y-0.5 border-2"
                    : "border border-[#1a3a24] opacity-70 hover:opacity-90",
                  disabled && "cursor-not-allowed opacity-40",
                )}
                style={{
                  borderColor: isSelected ? tier.color : undefined,
                  boxShadow: isSelected
                    ? `0 0 15px ${tier.color}40, 0 4px 12px rgba(0,0,0,0.4)`
                    : undefined,
                  background: isSelected
                    ? `${tier.color}12`
                    : undefined,
                }}
              >
                <span
                  className="font-heading text-lg font-bold"
                  style={{ color: tier.color }}
                >
                  T{tier.tier}
                </span>
                <span
                  className="text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: tier.color }}
                >
                  {tier.name}
                </span>
                <span
                  className="mt-1 rounded px-1.5 py-0.5 font-mono text-[10px]"
                  style={{
                    background: `${tier.color}18`,
                    color: tier.color,
                  }}
                >
                  iLvl {tier.ilvlMin}-{tier.ilvlMax}
                </span>
              </motion.button>
            )
          })}
        </div>

        <div className="grid grid-cols-3 gap-2 rounded border border-[#1a3a24] bg-[#0a1a10] p-3">
          <div className="flex flex-col items-center gap-0.5">
            <span className="ui-label text-[#7a8680]">Prefix Slots</span>
            <span className="font-heading text-lg font-bold text-[#22e06a]">
              {selected.prefixes}
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="ui-label text-[#7a8680]">Suffix Slots</span>
            <span className="font-heading text-lg font-bold text-[#22e06a]">
              {selected.suffixes}
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="ui-label text-[#7a8680]">Effect Slots</span>
            <span className="font-heading text-lg font-bold text-[#22e06a]">
              {selected.effectSlots}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
