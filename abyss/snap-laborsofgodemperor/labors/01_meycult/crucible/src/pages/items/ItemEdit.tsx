"use client"

import { useState, useCallback, useEffect, useMemo } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { Save, X, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StatDistribution } from "@/components/builders/StatDistribution"
import { ModGroupEditor } from "@/components/builders/ModGroupEditor"
import { EffectGrammar } from "@/components/builders/EffectGrammar"
import { useItemStore } from "@/stores/itemStore"
import { useDirtyTabs } from "@/hooks/useDirtyTabs"
import type { Item, Effect } from "@/stores/itemStore"

const BASE_TYPES = ["weapon", "armor", "relic", "consumable", "material"] as const
const SOURCES = ["crafting", "loot", "quest", "shop", "event"] as const
const STATIONS = ["anvil", "cauldron", "altar", "forge", "loom"] as const

const TAB_LABELS = ["Basic Info", "Stats & Mods", "Effects", "Recipe", "NFT"]

export default function ItemEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const items = useItemStore((s) => s.items)
  const updateItem = useItemStore((s) => s.updateItem)
  const { dirtyTabs, markDirty } = useDirtyTabs(5)

  const originalItem = useMemo(
    () => items.find((i) => i.id === id),
    [items, id],
  )

  const [form, setForm] = useState<Omit<Item, "id" | "createdAt" | "updatedAt"> | null>(null)
  const [recipeCraftTime, setRecipeCraftTime] = useState(10)
  const [recipeStation, setRecipeStation] = useState("anvil")
  const [recipeFailureRate, setRecipeFailureRate] = useState(10)
  const [nftAttributes, setNftAttributes] = useState<{ key: string; value: string }[]>([])

  useEffect(() => {
    if (originalItem) {
      const { id: _id, createdAt: _ca, updatedAt: _ua, ...rest } = originalItem
      setForm(rest)
    }
  }, [originalItem])

  const patch = useCallback(
    (partial: Partial<NonNullable<typeof form>>) => {
      setForm((prev) => (prev ? { ...prev, ...partial } : prev))
    },
    [],
  )

  const addEffect = useCallback(() => {
    setForm((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        effects: [
          ...prev.effects,
          { trigger: "", action: "", target: "", value: 0 },
        ],
      }
    })
    markDirty(2)
  }, [markDirty])

  const removeEffect = useCallback(
    (index: number) => {
      setForm((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          effects: prev.effects.filter((_, i) => i !== index),
        }
      })
      markDirty(2)
    },
    [markDirty],
  )

  const updateEffect = useCallback(
    (index: number, effect: Effect) => {
      setForm((prev) => {
        if (!prev) return prev
        const effects = [...prev.effects]
        effects[index] = effect
        return { ...prev, effects }
      })
    },
    [],
  )

  const addAttribute = useCallback(() => {
    setNftAttributes((prev) => [...prev, { key: "", value: "" }])
  }, [])

  const updateAttribute = useCallback(
    (index: number, field: "key" | "value", val: string) => {
      setNftAttributes((prev) => {
        const next = [...prev]
        next[index] = { ...next[index], [field]: val }
        return next
      })
    },
    [],
  )

  const removeAttribute = useCallback((index: number) => {
    setNftAttributes((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const handleSave = useCallback(() => {
    if (!form || !id) return
    const now = new Date().toISOString()
    updateItem(id, { ...form, updatedAt: now } as Partial<Item>)
    navigate(`/items/${id}`)
  }, [form, id, updateItem, navigate])

  if (!originalItem || !form) {
    return (
      <PageShell title="Edit Item">
        <div className="flex items-center justify-center py-16 text-[#7a8680]">
          Loading...
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell
      title={`Edit: ${originalItem.name}`}
      description="Modify item properties"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate(`/items/${id}`)}
          >
            <X className="mr-2 h-4 w-4" />
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </Button>
        </div>
      }
    >
      <Tabs defaultValue="tab-0" className="w-full">
        <TabsList className="mb-4">
          {TAB_LABELS.map((label, i) => (
            <TabsTrigger key={i} value={`tab-${i}`} className="relative">
              {label}
              {dirtyTabs[i] && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#22e06a]" />
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="tab-0">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <Card className="border-[#1a3a24]">
              <CardHeader>
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => {
                        patch({ name: e.target.value })
                        markDirty(0)
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Image</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          const reader = new FileReader()
                          reader.onload = () => {
                            patch({ image: reader.result as string })
                            markDirty(0)
                          }
                          reader.readAsDataURL(file)
                        }
                      }}
                    />
                  </div>
                </div>

                {form.image && (
                  <div className="flex items-center gap-2">
                    <img
                      src={form.image}
                      alt=""
                      className="h-12 w-12 rounded object-cover"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[#e04a4a]"
                      onClick={() => patch({ image: "" })}
                    >
                      <Trash2 className="mr-1 h-3 w-3" />
                      Remove
                    </Button>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Description</Label>
                  <textarea
                    className={cn(
                      "flex min-h-[80px] w-full rounded-[--radius] border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    )}
                    value={form.description}
                    onChange={(e) => {
                      patch({ description: e.target.value })
                      markDirty(0)
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Flavor Text</Label>
                  <textarea
                    className={cn(
                      "flex min-h-[60px] w-full rounded-[--radius] border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    )}
                    value={form.flavor}
                    onChange={(e) => {
                      patch({ flavor: e.target.value })
                      markDirty(0)
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Base Type</Label>
                    <Select
                      value={form.baseType}
                      onValueChange={(v) => {
                        patch({ baseType: v })
                        markDirty(0)
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BASE_TYPES.map((bt) => (
                          <SelectItem key={bt} value={bt} className="capitalize">
                            {bt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Source</Label>
                    <Select
                      value={form.source}
                      onValueChange={(v) => {
                        patch({ source: v })
                        markDirty(0)
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SOURCES.map((src) => (
                          <SelectItem key={src} value={src} className="capitalize">
                            {src}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Tier</Label>
                    <Select
                      value={String(form.tier)}
                      onValueChange={(v) => {
                        patch({ tier: Number(v) })
                        markDirty(0)
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((t) => (
                          <SelectItem key={t} value={String(t)}>
                            Tier {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Item Level (iLvl)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={form.ilvl}
                      onChange={(e) => {
                        patch({ ilvl: Number(e.target.value) })
                        markDirty(0)
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Price (Fate)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={form.priceFate}
                      onChange={(e) => {
                        patch({ priceFate: Number(e.target.value) })
                        markDirty(0)
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="tab-1">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <StatDistribution
              virtues={form.virtues}
              onChange={(virtues) => {
                patch({ virtues })
                markDirty(1)
              }}
            />
            <ModGroupEditor
              prefixSlots={3}
              suffixSlots={2}
              value={{ prefixes: form.prefixMods, suffixes: form.suffixMods }}
              onChange={(mods) => {
                patch({ prefixMods: mods.prefixes, suffixMods: mods.suffixes })
                markDirty(1)
              }}
            />
          </motion.div>
        </TabsContent>

        <TabsContent value="tab-2">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                Effects ({form.effects.length})
              </span>
              <Button size="sm" variant="outline" onClick={addEffect}>
                <Plus className="mr-2 h-3 w-3" />
                Add Effect
              </Button>
            </div>
            {form.effects.length === 0 && (
              <p className="text-sm text-[#7a8680]">No effects defined.</p>
            )}
            {form.effects.map((effect, i) => (
              <div key={i} className="relative">
                <EffectGrammar
                  value={effect}
                  onChange={(e) => {
                    updateEffect(i, e)
                    markDirty(2)
                  }}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute right-2 top-2 text-[#e04a4a] hover:text-[#e04a4a]"
                  onClick={() => removeEffect(i)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </motion.div>
        </TabsContent>

        <TabsContent value="tab-3">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <Card className="border-[#1a3a24]">
              <CardHeader>
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  Recipe
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Craft Time (seconds)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={recipeCraftTime}
                      onChange={(e) => {
                        setRecipeCraftTime(Number(e.target.value))
                        markDirty(3)
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Station</Label>
                    <Select
                      value={recipeStation}
                      onValueChange={(v) => {
                        setRecipeStation(v)
                        markDirty(3)
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATIONS.map((st) => (
                          <SelectItem key={st} value={st} className="capitalize">
                            {st}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Failure Rate ({recipeFailureRate}%)</Label>
                    <Slider
                      value={[recipeFailureRate]}
                      min={0}
                      max={100}
                      step={1}
                      onValueChange={([v]) => {
                        if (v !== undefined) {
                          setRecipeFailureRate(v)
                          markDirty(3)
                        }
                      }}
                    />
                  </div>
                </div>

                <Separator className="bg-[#1a3a24]" />

                <div className="space-y-2">
                  <Label>Stackable</Label>
                  <Select
                    value={form.stackable ? "yes" : "no"}
                    onValueChange={(v) => {
                      patch({ stackable: v === "yes" })
                      markDirty(3)
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {form.stackable && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Stack Limit</Label>
                      <Input
                        type="number"
                        min={1}
                        value={form.stackLimit}
                        onChange={(e) => {
                          patch({ stackLimit: Number(e.target.value) })
                          markDirty(3)
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Stack Group</Label>
                      <Input
                        value={form.stackGroup}
                        onChange={(e) => {
                          patch({ stackGroup: e.target.value })
                          markDirty(3)
                        }}
                        placeholder="e.g. potion, ore"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="tab-4">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <Card className="border-[#1a3a24]">
              <CardHeader>
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  On-Chain Metadata
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Token ID</Label>
                  <Input
                    value={form.onChainTokenId}
                    onChange={(e) => {
                      patch({ onChainTokenId: e.target.value })
                      markDirty(4)
                    }}
                    placeholder="0x..."
                  />
                </div>

                <Separator className="bg-[#1a3a24]" />

                <div className="flex items-center justify-between">
                  <span className="font-heading text-xs uppercase tracking-wider text-[#7a8680]">
                    Attributes
                  </span>
                  <Button size="sm" variant="outline" onClick={addAttribute}>
                    <Plus className="mr-2 h-3 w-3" />
                    Add Attribute
                  </Button>
                </div>

                {nftAttributes.map((attr, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-[10px]">Key</Label>
                      <Input
                        value={attr.key}
                        onChange={(e) => updateAttribute(i, "key", e.target.value)}
                        placeholder="attribute_name"
                      />
                    </div>
                    <div className="flex-1 space-y-1">
                      <Label className="text-[10px]">Value</Label>
                      <Input
                        value={attr.value}
                        onChange={(e) => updateAttribute(i, "value", e.target.value)}
                        placeholder="value"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mb-0.5 text-[#e04a4a]"
                      onClick={() => removeAttribute(i)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}

                <Separator className="bg-[#1a3a24]" />

                <Card className="border-[#1a3a24] bg-[#0a1a10]">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="flex h-20 w-20 items-center justify-center rounded bg-[#1a3a24] text-[#7a8680]">
                        {form.image ? (
                          <img
                            src={form.image}
                            alt=""
                            className="h-full w-full rounded object-cover"
                          />
                        ) : (
                          "No Image"
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="font-heading text-sm font-semibold text-[#e8ecea]">
                          {form.name || "Item Name"}
                        </p>
                        <Badge
                          variant="outline"
                          className="border-[#1a3a24] font-mono text-[10px]"
                        >
                          T{form.tier}
                        </Badge>
                        <p className="text-xs text-[#7a8680] capitalize">
                          {form.baseType} · {form.source}
                        </p>
                        {nftAttributes.filter((a) => a.key).length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {nftAttributes
                              .filter((a) => a.key)
                              .map((a, idx) => (
                                <Badge
                                  key={idx}
                                  variant="secondary"
                                  className="bg-[#05120a] text-[10px] text-[#7a8680]"
                                >
                                  {a.key}: {a.value}
                                </Badge>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </PageShell>
  )
}
