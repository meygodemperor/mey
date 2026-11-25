"use client"

import { useCallback, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts"
import { Plus, X, ShieldCheck, Search, Dice1 } from "lucide-react"

interface LootEntry {
  itemId: string
  itemName: string
  weight: number
  guaranteed: boolean
  condition?: string
}

interface LootTableVisualizerProps {
  value: LootEntry[]
  onChange: (entries: LootEntry[]) => void
  itemSearch?: (query: string) => Promise<Array<{ id: string; name: string }>>
}

const RARITY_COLORS = [
  "#9d9d9d",
  "#1eff00",
  "#0070dd",
  "#a335ee",
  "#ff8000",
]

function getColor(index: number): string {
  return RARITY_COLORS[index % RARITY_COLORS.length]
}

function simulateDrops(
  entries: LootEntry[],
  count: number,
): Record<string, number> {
  const result: Record<string, number> = {}
  if (entries.length === 0) return result

  const normalEntries = entries.filter((e) => !e.guaranteed)
  const totalWeight = normalEntries.reduce((s, e) => s + e.weight, 0)

  for (let i = 0; i < count; i++) {
    for (const entry of entries) {
      if (entry.guaranteed) {
        result[entry.itemId] = (result[entry.itemId] ?? 0) + 1
      }
    }
    if (totalWeight > 0 && normalEntries.length > 0) {
      const roll = Math.random() * totalWeight
      let cumulative = 0
      for (const entry of normalEntries) {
        cumulative += entry.weight
        if (roll <= cumulative) {
          result[entry.itemId] = (result[entry.itemId] ?? 0) + 1
          break
        }
      }
    }
  }
  return result
}

const MOCK_SEARCH = (query: string) =>
  Promise.resolve(
    [
      { id: "soul_echo", name: "Soul Echo" },
      { id: "iron_grip", name: "Iron Grip" },
      { id: "fate_weaver", name: "Fate Weaver" },
      { id: "void_touch", name: "Void Touch" },
      { id: "silver_tongue", name: "Silver Tongue" },
      { id: "emerald_tear", name: "Emerald Tear" },
      { id: "ash_heart", name: "Ash Heart" },
      { id: "storm_binder", name: "Storm Binder" },
      { id: "deep_roots", name: "Deep Roots" },
      { id: "cinder_wing", name: "Cinder Wing" },
    ].filter(
      (item) =>
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        item.id.toLowerCase().includes(query.toLowerCase()),
    ),
  )

export function LootTableVisualizer({
  value,
  onChange,
  itemSearch,
}: LootTableVisualizerProps) {
  const searchFn = itemSearch ?? MOCK_SEARCH
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; name: string }>
  >([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [simResults, setSimResults] = useState<Record<string, number> | null>(
    null,
  )
  const [isSearching, setIsSearching] = useState(false)

  const totalWeight = useMemo(
    () => value.reduce((s, e) => s + e.weight, 0),
    [value],
  )

  const pieData = useMemo(
    () =>
      value.map((e, i) => ({
        name: e.itemName,
        value: e.weight,
        fill: getColor(i),
      })),
    [value],
  )

  const doSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query)
      if (query.length < 1) {
        setSearchResults([])
        return
      }
      setIsSearching(true)
      try {
        const results = await searchFn(query)
        setSearchResults(results)
      } finally {
        setIsSearching(false)
      }
    },
    [searchFn],
  )

  const addEntry = useCallback(
    (item: { id: string; name: string }) => {
      onChange([
        ...value,
        {
          itemId: item.id,
          itemName: item.name,
          weight: 100,
          guaranteed: false,
        },
      ])
      setSearchOpen(false)
      setSearchQuery("")
      setSearchResults([])
    },
    [value, onChange],
  )

  const updateEntry = useCallback(
    (index: number, patch: Partial<LootEntry>) => {
      const updated = value.map((e, i) =>
        i === index ? { ...e, ...patch } : e,
      )
      onChange(updated)
    },
    [value, onChange],
  )

  const removeEntry = useCallback(
    (index: number) => {
      onChange(value.filter((_, i) => i !== index))
    },
    [value, onChange],
  )

  const runSimulation = useCallback(() => {
    setSimResults(simulateDrops(value, 100))
  }, [value])

  return (
    <Card className="border-[#1a3a24]">
      <CardHeader className="pb-3">
        <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
          Loot Table
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-[1fr_320px] gap-4">
          <div className="space-y-2">
            {value.map((entry, i) => {
              const pct =
                totalWeight > 0
                  ? ((entry.weight / totalWeight) * 100).toFixed(1)
                  : "0.0"
              return (
                <div
                  key={entry.itemId}
                  className="flex items-center gap-2 rounded border border-[#1a3a24] bg-[#0a1a10] p-2"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: getColor(i) }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-heading text-sm">
                        {entry.itemName}
                      </span>
                      {entry.guaranteed && (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#22e06a]" />
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-[#7a8680]">
                      {pct}% ({entry.weight})
                    </span>
                  </div>
                  <Input
                    type="number"
                    value={entry.weight}
                    min={1}
                    max={10000}
                    onChange={(e) =>
                      updateEntry(i, {
                        weight: Number(e.target.value),
                      })
                    }
                    className="h-7 w-20 font-mono text-xs"
                  />
                  <Checkbox
                    checked={entry.guaranteed}
                    onCheckedChange={(checked) =>
                      updateEntry(i, {
                        guaranteed: checked === true,
                      })
                    }
                    className="border-[#1a3a24] data-[state=checked]:bg-[#22e06a] data-[state=checked]:text-[#05120a]"
                  />
                  {entry.condition !== undefined && entry.condition !== "" ? (
                    <span className="max-w-[80px] truncate font-mono text-[10px] text-[#7a8680]">
                      {entry.condition}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => removeEntry(i)}
                    className="rounded p-1 text-[#7a8680] hover:bg-[#e04a4a]/20 hover:text-[#e04a4a]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })}

            <Popover open={searchOpen} onOpenChange={setSearchOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed border-[#1a3a24] text-[#7a8680] hover:border-[#22e06a]/50 hover:text-[#22e06a]"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Entry
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-72 border-[#1a3a24] bg-[#0a1a10] p-2"
                align="start"
              >
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a8680]" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => doSearch(e.target.value)}
                      placeholder="Search items..."
                      className="h-8 pl-8 text-sm"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-48 space-y-0.5 overflow-y-auto">
                    {isSearching && (
                      <p className="py-2 text-center text-xs text-[#7a8680]">
                        Searching...
                      </p>
                    )}
                    {!isSearching && searchResults.length === 0 && searchQuery && (
                      <p className="py-2 text-center text-xs text-[#7a8680]">
                        No results
                      </p>
                    )}
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => addEntry(item)}
                        className="w-full rounded px-2 py-1.5 text-left text-sm text-[#e8ecea] transition-colors hover:bg-[#22e06a]/10"
                      >
                        {item.name}
                        <span className="ml-2 font-mono text-[10px] text-[#7a8680]">
                          {item.id}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            <div className="flex items-center gap-2 pt-1">
              <Badge
                variant="outline"
                className="border-[#1a3a24] font-mono text-xs text-[#7a8680]"
              >
                Total Weight: {totalWeight}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={runSimulation}
                className="border-[#1a3a24] text-xs hover:border-[#22e06a]/50 hover:text-[#22e06a]"
                disabled={value.length === 0}
              >
                <Dice1 className="mr-1.5 h-3.5 w-3.5" />
                Simulate 100 Drops
              </Button>
            </div>

            {simResults && (
              <div className="rounded border border-[#1a3a24] bg-[#05120a] p-2">
                <span className="ui-label text-[#7a8680]">
                  Simulation Results (100 drops)
                </span>
                <div className="mt-1 grid grid-cols-2 gap-1">
                  {value.map((entry) => {
                    const count = simResults[entry.itemId] ?? 0
                    const pct = ((count / 100) * 100).toFixed(0)
                    return (
                      <div
                        key={entry.itemId}
                        className="flex items-center gap-1.5"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            background: getColor(
                              value.indexOf(entry),
                            ),
                          }}
                        />
                        <span className="flex-1 truncate font-mono text-[11px] text-[#e8ecea]">
                          {entry.itemName}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#22e06a]">
                          {count}×
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-start justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    innerRadius={40}
                    paddingAngle={2}
                    stroke="#05120a"
                    strokeWidth={2}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#0a1a10",
                      border: "1px solid #1a3a24",
                      borderRadius: "4px",
                      fontSize: "12px",
                    }}
                    formatter={(_value: number, name: string) => [
                      `${((_value / totalWeight) * 100).toFixed(1)}%`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[260px] items-center justify-center">
                <span className="text-xs text-[#7a8680]">
                  No entries
                </span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
