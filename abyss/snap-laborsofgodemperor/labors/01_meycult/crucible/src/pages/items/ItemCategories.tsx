"use client"

import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { useItemStore } from "@/stores/itemStore"

interface CategoryNode {
  id: string
  label: string
  color: string
  children?: CategoryNode[]
}

const CATEGORY_TREE: CategoryNode[] = [
  {
    id: "weapon",
    label: "Weapons",
    color: "#ff8000",
    children: [
      { id: "weapon_sword", label: "Swords", color: "#ff8000" },
      { id: "weapon_axe", label: "Axes", color: "#ff8000" },
      { id: "weapon_mace", label: "Maces", color: "#ff8000" },
      { id: "weapon_bow", label: "Bows", color: "#ff8000" },
      { id: "weapon_staff", label: "Staves", color: "#ff8000" },
    ],
  },
  {
    id: "armor",
    label: "Armor",
    color: "#0070dd",
    children: [
      { id: "armor_helmet", label: "Helmets", color: "#0070dd" },
      { id: "armor_chestplate", label: "Chestplates", color: "#0070dd" },
      { id: "armor_gauntlet", label: "Gauntlets", color: "#0070dd" },
      { id: "armor_greaves", label: "Greaves", color: "#0070dd" },
      { id: "armor_shield", label: "Shields", color: "#0070dd" },
    ],
  },
  {
    id: "relic",
    label: "Relics",
    color: "#a335ee",
    children: [
      { id: "relic_amulet", label: "Amulets", color: "#a335ee" },
      { id: "relic_ring", label: "Rings", color: "#a335ee" },
      { id: "relic_tome", label: "Tomes", color: "#a335ee" },
      { id: "relic_idol", label: "Idols", color: "#a335ee" },
    ],
  },
  {
    id: "consumable",
    label: "Consumables",
    color: "#1eff00",
    children: [
      { id: "consumable_potion", label: "Potions", color: "#1eff00" },
      { id: "consumable_scroll", label: "Scrolls", color: "#1eff00" },
      { id: "consumable_food", label: "Food", color: "#1eff00" },
    ],
  },
  {
    id: "material",
    label: "Materials",
    color: "#9d9d9d",
    children: [
      { id: "material_ore", label: "Ore", color: "#9d9d9d" },
      { id: "material_herb", label: "Herbs", color: "#9d9d9d" },
      { id: "material_gem", label: "Gems", color: "#9d9d9d" },
      { id: "material_essence", label: "Essences", color: "#9d9d9d" },
    ],
  },
]

function countByBaseType(items: { baseType: string }[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const item of items) {
    const bt = item.baseType
    counts[bt] = (counts[bt] ?? 0) + 1
  }
  return counts
}

function TreeNode({
  node,
  depth,
  counts,
  onSelect,
}: {
  node: CategoryNode
  depth: number
  counts: Record<string, number>
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(true)
  const hasChildren = node.children && node.children.length > 0
  const count = counts[node.id] ?? 0

  if (!hasChildren) {
    return (
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        className={cn(
          "flex w-full items-center gap-2 rounded px-3 py-1.5 text-left text-sm transition-colors hover:bg-[#0f2218]",
          depth > 0 && "ml-6",
        )}
      >
        <span
          className="h-2 w-2 flex-shrink-0 rounded-full"
          style={{ backgroundColor: node.color }}
        />
        <span className="flex-1 text-[#e8ecea]">{node.label}</span>
        {count > 0 && (
          <Badge
            variant="outline"
            className="border-[#1a3a24] font-mono text-[10px] text-[#7a8680]"
          >
            {count}
          </Badge>
        )}
      </button>
    )
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className={cn(depth > 0 && "ml-6")}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-left text-sm transition-colors hover:bg-[#0f2218]"
          >
            <ChevronRight
              className={cn(
                "h-3.5 w-3.5 flex-shrink-0 text-[#7a8680] transition-transform",
                open && "rotate-90",
              )}
            />
            <span
              className="h-2 w-2 flex-shrink-0 rounded-full"
              style={{ backgroundColor: node.color }}
            />
            <span className="flex-1 font-medium text-[#e8ecea]">
              {node.label}
            </span>
            {count > 0 && (
              <Badge
                variant="outline"
                className="border-[#1a3a24] font-mono text-[10px] text-[#7a8680]"
              >
                {count}
              </Badge>
            )}
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-0.5 space-y-0.5">
            {node.children!.map((child) => (
              <TreeNode
                key={child.id}
                node={child}
                depth={depth + 1}
                counts={counts}
                onSelect={onSelect}
              />
            ))}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

export default function ItemCategories() {
  const navigate = useNavigate()
  const items = useItemStore((s) => s.items)
  const [searchText, setSearchText] = useState("")

  const counts = useMemo(() => countByBaseType(items), [items])

  const filteredCategories = useMemo(() => {
    if (!searchText) return CATEGORY_TREE
    const q = searchText.toLowerCase()
    return CATEGORY_TREE.filter((cat) => {
      if (cat.label.toLowerCase().includes(q)) return true
      if (cat.children?.some((c) => c.label.toLowerCase().includes(q)))
        return true
      return false
    })
  }, [searchText])

  const handleSelect = (nodeId: string) => {
    navigate(`/items?baseType=${nodeId}`)
  }

  const totalItems = items.length

  return (
    <PageShell
      title="Item Categories"
      description={`${totalItems} total items across ${CATEGORY_TREE.length} categories`}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <Input
          placeholder="Filter categories..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCategories.map((cat) => (
            <Card key={cat.id} className="border-[#1a3a24]">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span>{cat.label}</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-0.5">
                {cat.children?.map((child) => {
                  const childCount = counts[child.id.replace("weapon_", "weapon").replace("armor_", "armor").replace("relic_", "relic").replace("consumable_", "consumable").replace("material_", "material")] ?? 0
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => handleSelect(child.id)}
                      className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm transition-colors hover:bg-[#0f2218]"
                    >
                      <span
                        className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                        style={{ backgroundColor: child.color }}
                      />
                      <span className="flex-1 text-[#e8ecea]">
                        {child.label}
                      </span>
                      {childCount > 0 && (
                        <span className="font-mono text-[10px] text-[#7a8680]">
                          {childCount}
                        </span>
                      )}
                    </button>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredCategories.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
            <p className="text-sm">
              No categories match your search.
            </p>
          </div>
        )}
      </motion.div>
    </PageShell>
  )
}
