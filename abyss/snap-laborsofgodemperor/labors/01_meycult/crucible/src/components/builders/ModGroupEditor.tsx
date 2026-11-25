"use client"

import { useCallback, useMemo } from "react"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Info } from "lucide-react"

interface ModGroup {
  id: string
  name: string
  description: string
}

const MOD_GROUPS: ModGroup[] = [
  { id: "virtue_overcoming", name: "Virtue: Overcoming", description: "Increases Overcoming virtue score" },
  { id: "virtue_clarity", name: "Virtue: Clarity", description: "Increases Clarity virtue score" },
  { id: "virtue_humility", name: "Virtue: Humility", description: "Increases Humility virtue score" },
  { id: "virtue_endurance", name: "Virtue: Endurance", description: "Increases Endurance virtue score" },
  { id: "max_hp_roll", name: "Max HP Roll", description: "Rolls bonus maximum HP" },
  { id: "fate_multiplier", name: "Fate Multiplier", description: "Multiplies Fate earned from wagers" },
  { id: "block_grant", name: "Block Grant", description: "Grants block at start of combat" },
  { id: "card_draw_bonus", name: "Card Draw Bonus", description: "+X cards drawn per turn" },
  { id: "wager_bonus", name: "Wager Bonus", description: "Bonus Fate when placing wagers" },
  { id: "loot_quality", name: "Loot Quality", description: "Improves loot drop quality tier" },
  { id: "shop_discount", name: "Shop Discount", description: "% discount on market purchases" },
  { id: "energy_regen", name: "Energy Regen", description: "Energy restored per action" },
  { id: "strength_roll", name: "Strength Roll", description: "Rolls bonus Strength" },
  { id: "dexterity_roll", name: "Dexterity Roll", description: "Rolls bonus Dexterity" },
]

interface ModGroupEditorProps {
  prefixSlots: number
  suffixSlots: number
  value: { prefixes: string[]; suffixes: string[] }
  onChange: (mods: { prefixes: string[]; suffixes: string[] }) => void
}

export function ModGroupEditor({
  prefixSlots,
  suffixSlots,
  value,
  onChange,
}: ModGroupEditorProps) {
  const selectedMods = useMemo(
    () => new Set([...value.prefixes, ...value.suffixes].filter(Boolean)),
    [value],
  )

  const setPrefix = useCallback(
    (index: number, modId: string) => {
      const prefixes = [...value.prefixes]
      prefixes[index] = modId
      onChange({ ...value, prefixes })
    },
    [value, onChange],
  )

  const setSuffix = useCallback(
    (index: number, modId: string) => {
      const suffixes = [...value.suffixes]
      suffixes[index] = modId
      onChange({ ...value, suffixes })
    },
    [value, onChange],
  )

  const statBlock = useMemo(() => {
    const lines: string[] = []
    for (const p of value.prefixes) {
      const mod = MOD_GROUPS.find((m) => m.id === p)
      if (mod) lines.push(`+${mod.name}`)
    }
    for (const s of value.suffixes) {
      const mod = MOD_GROUPS.find((m) => m.id === s)
      if (mod) lines.push(`  ${mod.name}`)
    }
    return lines.length > 0 ? lines.join("\n") : "—"
  }, [value])

  const renderSlot = (
    label: string,
    index: number,
    currentModId: string,
    setter: (i: number, id: string) => void,
  ) => (
    <div key={`${label}-${index}`} className="space-y-1">
      <span className="ui-label text-[#7a8680]">
        {label} #{index + 1}
      </span>
      <Select value={currentModId} onValueChange={(v) => setter(index, v)}>
        <SelectTrigger>
          <SelectValue placeholder="— empty —" />
        </SelectTrigger>
        <SelectContent>
          {MOD_GROUPS.map((mod) => {
            const isUsed = selectedMods.has(mod.id) && mod.id !== currentModId
            return (
              <TooltipProvider key={mod.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <SelectItem value={mod.id} disabled={isUsed}>
                      <span
                        className={cn(
                          "flex items-center gap-2",
                          isUsed && "text-[#7a8680]",
                        )}
                      >
                        {mod.name}
                      </span>
                    </SelectItem>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-[240px]">
                    <p className="text-xs">{mod.description}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )

  const filledPrefixes = Math.min(prefixSlots, value.prefixes.length)
  const filledSuffixes = Math.min(suffixSlots, value.suffixes.length)

  const prefixArray = Array.from({ length: prefixSlots }, (_, i) => value.prefixes[i] ?? "")
  const suffixArray = Array.from({ length: suffixSlots }, (_, i) => value.suffixes[i] ?? "")

  return (
    <Card className="border-[#1a3a24]">
      <CardHeader className="pb-3">
        <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
          Mod Group Editor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3 rounded border border-[#1a3a24] bg-[#0a1a10] p-3">
            <div className="flex items-center gap-2">
              <span className="font-heading text-xs uppercase tracking-wider text-[#22e06a]">
                Prefixes
              </span>
              <Badge
                variant="outline"
                className="border-[#22e06a]/30 font-mono text-[10px] text-[#22e06a]"
              >
                {filledPrefixes}/{prefixSlots}
              </Badge>
            </div>
            <div className="space-y-2">
              {prefixArray.map((modId, i) =>
                renderSlot("Prefix", i, modId, setPrefix),
              )}
            </div>
          </div>

          <div className="space-y-3 rounded border border-[#1a3a24] bg-[#0a1a10] p-3">
            <div className="flex items-center gap-2">
              <span className="font-heading text-xs uppercase tracking-wider text-[#6effa0]">
                Suffixes
              </span>
              <Badge
                variant="outline"
                className="border-[#6effa0]/30 font-mono text-[10px] text-[#6effa0]"
              >
                {filledSuffixes}/{suffixSlots}
              </Badge>
            </div>
            <div className="space-y-2">
              {suffixArray.map((modId, i) =>
                renderSlot("Suffix", i, modId, setSuffix),
              )}
            </div>
          </div>
        </div>

        <div className="rounded border border-[#1a3a24] bg-[#05120a] p-3">
          <span className="ui-label text-[#7a8680]">Stat Preview</span>
          <pre className="mt-1 font-mono text-sm leading-relaxed text-[#e8ecea]">
            {statBlock}
          </pre>
        </div>
      </CardContent>
    </Card>
  )
}
