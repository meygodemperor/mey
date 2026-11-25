"use client"

import { useMemo } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowLeft, Download } from "lucide-react"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useItemStore } from "@/stores/itemStore"
import { getRarity } from "@/lib/rarity"

const VIRTUE_NAMES: Record<string, string> = {
  wisdom: "Wisdom",
  courage: "Courage",
  prudence: "Prudence",
  skill: "Skill",
  temperance: "Temperance",
  justice: "Justice",
}

export default function ItemPreview() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const items = useItemStore((s) => s.items)

  const item = useMemo(() => items.find((i) => i.id === id), [items, id])

  if (!item) {
    return (
      <PageShell title="Preview">
        <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
          <p>Item not found.</p>
          <Button
            variant="outline"
            className="mt-4 border-[#1a3a24]"
            onClick={() => navigate("/items")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Items
          </Button>
        </div>
      </PageShell>
    )
  }

  const rarity = getRarity(item.tier as 1 | 2 | 3 | 4 | 5)

  const handleExport = () => {
    console.log("Export as PNG:", item.name)
  }

  const activeEffects = item.effects.filter(
    (e) => e.trigger && e.action && e.target,
  )

  return (
    <PageShell
      title={`Preview: ${item.name}`}
      description="In-game tooltip mockup"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate(`/items/${item.id}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export as PNG
          </Button>
        </div>
      }
    >
      <div className="flex items-center justify-center py-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-sm"
        >
          <div
            className="rounded-lg border-2 bg-[#0a1a10] p-5 shadow-2xl"
            style={{ borderColor: rarity.color }}
          >
            <div className="flex items-start gap-3">
              {item.image ? (
                <img
                  src={item.image}
                  alt=""
                  className="h-14 w-14 flex-shrink-0 rounded object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded bg-[#1a3a24] text-xs text-[#7a8680]">
                  No Img
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2
                  className="text-lg font-bold leading-tight tracking-tight"
                  style={{ color: rarity.color }}
                >
                  {item.name}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className="font-mono text-[10px]"
                    style={{
                      borderColor: `${rarity.color}40`,
                      color: rarity.color,
                    }}
                  >
                    T{item.tier}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="border-[#1a3a24] font-mono text-[10px] text-[#7a8680]"
                  >
                    iLvl {item.ilvl}
                  </Badge>
                  <span className="text-[10px] capitalize text-[#7a8680]">
                    {item.baseType}
                  </span>
                  <span className="text-[10px] text-[#7a8680]">·</span>
                  <span className="text-[10px] capitalize text-[#7a8680]">
                    {item.source}
                  </span>
                </div>
              </div>
            </div>

            <Separator className="my-3 bg-[#1a3a24]" />

            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                Virtues
              </span>
              <div className="grid grid-cols-3 gap-1">
                {Object.entries(VIRTUE_NAMES).map(([key, label]) => {
                  const val = item.virtues[key] ?? 0
                  if (val === 0) return null
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded bg-[#05120a] px-2 py-1"
                    >
                      <span className="text-[10px] text-[#7a8680]">{label}</span>
                      <span className="font-mono text-xs font-semibold text-[#22e06a]">
                        {val}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {(item.prefixMods.filter(Boolean).length > 0 ||
              item.suffixMods.filter(Boolean).length > 0) && (
              <>
                <Separator className="my-3 bg-[#1a3a24]" />
                <div className="space-y-1">
                  {item.prefixMods
                    .filter(Boolean)
                    .map((mod, i) => (
                      <p
                        key={`pre-${i}`}
                        className="font-mono text-xs text-[#22e06a]"
                      >
                        +{mod}
                      </p>
                    ))}
                  {item.suffixMods
                    .filter(Boolean)
                    .map((mod, i) => (
                      <p
                        key={`suf-${i}`}
                        className="font-mono text-xs text-[#6effa0]"
                      >
                        {mod}
                      </p>
                    ))}
                </div>
              </>
            )}

            {activeEffects.length > 0 && (
              <>
                <Separator className="my-3 bg-[#1a3a24]" />
                <div className="space-y-1">
                  {activeEffects.map((effect, i) => (
                    <p key={i} className="text-[11px] leading-relaxed text-[#e8ecea]">
                      <span className="text-[#7a8680]">When </span>
                      <span className="font-semibold text-[#22e06a]/80">
                        {effect.trigger}
                      </span>
                      <span className="text-[#7a8680]"> → </span>
                      <span className="font-semibold text-[#6effa0]/80">
                        {effect.action}
                      </span>
                      <span className="text-[#7a8680]"> </span>
                      <span className="font-semibold text-[#b8ff33]/80">
                        {effect.target}
                      </span>
                      <span className="text-[#7a8680]"> ({effect.value})</span>
                      {effect.condition && (
                        <span className="text-[#e04a4a]/80">
                          {" "}
                          if {effect.condition}
                        </span>
                      )}
                    </p>
                  ))}
                </div>
              </>
            )}

            {item.flavor && (
              <>
                <Separator className="my-3 bg-[#1a3a24]" />
                <p className="text-center text-xs italic leading-relaxed text-[#7a8680]">
                  "{item.flavor}"
                </p>
              </>
            )}

            <Separator className="my-3 bg-[#1a3a24]" />

            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                Price
              </span>
              <span className="font-heading text-sm font-semibold text-[#22e06a]">
                {item.priceFate > 0 ? `${item.priceFate} Fate` : "Free"}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1">
              <span className="text-[8px] text-[#7a8680]/50">
                {item.stackable
                  ? `Stackable (${item.stackLimit}×)`
                  : "Unique"}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </PageShell>
  )
}
