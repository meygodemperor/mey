"use client"

import { useMemo } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowLeft, Edit3, Eye, Trash2, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useItemStore } from "@/stores/itemStore"
import { getRarity } from "@/lib/rarity"
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from "recharts"

const VIRTUE_NAMES: Record<string, string> = {
  wisdom: "Wisdom",
  courage: "Courage",
  prudence: "Prudence",
  skill: "Skill",
  temperance: "Temperance",
  justice: "Justice",
}

const TAB_LABELS = [
  "Basic Info",
  "Stats & Mods",
  "Effects",
  "Recipe",
  "NFT",
]

function formatDate(dateStr: string) {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const items = useItemStore((s) => s.items)
  const deleteItem = useItemStore((s) => s.deleteItem)

  const item = useMemo(() => items.find((i) => i.id === id), [items, id])

  if (!item) {
    return (
      <PageShell title="Item Not Found">
        <div className="flex flex-col items-center justify-center py-16">
          <p className="text-[#7a8680]">The requested item was not found.</p>
          <Button variant="outline" className="mt-4 border-[#1a3a24]" asChild>
            <Link to="/items">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Items
            </Link>
          </Button>
        </div>
      </PageShell>
    )
  }

  const rarity = getRarity(item.tier as 1 | 2 | 3 | 4 | 5)

  const radarData = useMemo(
    () =>
      Object.entries(VIRTUE_NAMES).map(([key, label]) => ({
        virtue: label,
        value: item.virtues[key] ?? 0,
        fullMark: 20,
      })),
    [item.virtues],
  )

  const handleDelete = () => {
    deleteItem(item.id)
    navigate("/items")
  }

  return (
    <PageShell
      title={item.name}
      description={`Tier ${item.tier} ${item.baseType}`}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/items")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate(`/items/${item.id}/preview`)}
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview
          </Button>
          <Button onClick={() => navigate(`/items/${item.id}/edit`)}>
            <Edit3 className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Item</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{item.name}"? This action
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      }
    >
      <Tabs defaultValue="tab-0" className="w-full">
        <TabsList className="mb-4">
          {TAB_LABELS.map((label, i) => (
            <TabsTrigger key={i} value={`tab-${i}`}>
              {label}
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
                <div className="flex items-center gap-4">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      className="h-16 w-16 rounded object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded bg-[#1a3a24] text-xs text-[#7a8680]">
                      No Image
                    </div>
                  )}
                  <div>
                    <h2
                      className="text-xl font-bold"
                      style={{ color: rarity.color }}
                    >
                      {item.name}
                    </h2>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="font-mono"
                        style={{
                          borderColor: `${rarity.color}40`,
                          color: rarity.color,
                        }}
                      >
                        T{item.tier}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-[#1a3a24] font-mono"
                      >
                        iLvl {item.ilvl}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Separator className="bg-[#1a3a24]" />

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-[#7a8680]">Base Type</span>
                    <p className="mt-0.5 capitalize">{item.baseType}</p>
                  </div>
                  <div>
                    <span className="text-[#7a8680]">Source</span>
                    <p className="mt-0.5 capitalize">{item.source}</p>
                  </div>
                  <div>
                    <span className="text-[#7a8680]">Price</span>
                    <p className="mt-0.5 font-mono text-[#22e06a]">
                      {item.priceFate > 0 ? `${item.priceFate} Fate` : "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7a8680]">Created</span>
                    <p className="mt-0.5">{formatDate(item.createdAt)}</p>
                  </div>
                </div>

                <Separator className="bg-[#1a3a24]" />

                <div className="space-y-2">
                  <span className="text-sm text-[#7a8680]">Description</span>
                  <p className="text-sm leading-relaxed">
                    {item.description || "No description."}
                  </p>
                </div>

                {item.flavor && (
                  <div className="space-y-2">
                    <span className="text-sm text-[#7a8680]">Flavor</span>
                    <p className="text-sm italic leading-relaxed text-[#7a8680]">
                      "{item.flavor}"
                    </p>
                  </div>
                )}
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
            <Card className="border-[#1a3a24]">
              <CardHeader>
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  Virtue Stats
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    {Object.entries(VIRTUE_NAMES).map(([key, label]) => {
                      const val = item.virtues[key] ?? 0
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between rounded border border-[#1a3a24] px-3 py-2"
                        >
                          <span className="text-sm capitalize">{label}</span>
                          <span className="font-mono text-sm font-semibold text-[#22e06a]">
                            {val}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={260}>
                      <RadarChart
                        data={radarData}
                        cx="50%"
                        cy="50%"
                        outerRadius="75%"
                      >
                        <PolarGrid stroke="#1a3a24" />
                        <PolarAngleAxis
                          dataKey="virtue"
                          tick={{ fill: "#7a8680", fontSize: 10 }}
                        />
                        <PolarRadiusAxis
                          angle={90}
                          tick={false}
                          axisLine={false}
                          domain={[0, 20]}
                        />
                        <Radar
                          name="Virtues"
                          dataKey="value"
                          stroke="#22e06a"
                          fill="#22e06a"
                          fillOpacity={0.3}
                          strokeWidth={2}
                          dot={{ fill: "#22e06a", r: 3 }}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#1a3a24]">
              <CardHeader>
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  Mods
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-xs uppercase tracking-wider text-[#22e06a]">
                      Prefixes
                    </span>
                    {item.prefixMods.filter(Boolean).length === 0 ? (
                      <p className="text-sm text-[#7a8680]">None</p>
                    ) : (
                      item.prefixMods
                        .filter(Boolean)
                        .map((mod, i) => (
                          <p key={i} className="font-mono text-sm text-[#e8ecea]">
                            +{mod}
                          </p>
                        ))
                    )}
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs uppercase tracking-wider text-[#6effa0]">
                      Suffixes
                    </span>
                    {item.suffixMods.filter(Boolean).length === 0 ? (
                      <p className="text-sm text-[#7a8680]">None</p>
                    ) : (
                      item.suffixMods
                        .filter(Boolean)
                        .map((mod, i) => (
                          <p key={i} className="font-mono text-sm text-[#e8ecea]">
                            {mod}
                          </p>
                        ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="tab-2">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <Card className="border-[#1a3a24]">
              <CardHeader>
                <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  Effects
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {item.effects.length === 0 ? (
                  <p className="text-sm text-[#7a8680]">No effects.</p>
                ) : (
                  item.effects.map((effect, i) => (
                    <div
                      key={i}
                      className="rounded border border-[#22e06a]/20 bg-[#22e06a]/5 p-3"
                    >
                      <p className="font-heading text-sm tracking-wide">
                        <span className="text-[#7a8680]">When </span>
                        <span className="rounded bg-[#22e06a]/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#22e06a]">
                          {effect.trigger}
                        </span>
                        <span className="text-[#7a8680]"> then </span>
                        <span className="rounded bg-[#6effa0]/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#6effa0]">
                          {effect.action}
                        </span>
                        <span className="text-[#7a8680]"> </span>
                        <span className="rounded bg-[#b8ff33]/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#b8ff33]">
                          {effect.target}
                        </span>
                        <span className="text-[#7a8680]"> by </span>
                        <span className="rounded bg-[#22e06a]/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#e8ecea]">
                          {effect.value}
                        </span>
                        {effect.condition && (
                          <>
                            <span className="text-[#7a8680]"> if </span>
                            <span className="rounded bg-[#e04a4a]/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#e04a4a]">
                              {effect.condition}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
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
              <CardContent>
                <p className="text-sm text-[#7a8680]">
                  Recipe data will appear here once crafting recipes are
                  implemented.
                </p>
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
                  NFT Metadata
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {item.onChainTokenId ? (
                  <>
                    <div>
                      <span className="text-sm text-[#7a8680]">Token ID</span>
                      <p className="mt-0.5 font-mono text-sm">
                        {item.onChainTokenId}
                      </p>
                    </div>
                    <Separator className="bg-[#1a3a24]" />
                  </>
                ) : (
                  <p className="text-sm text-[#7a8680]">
                    No on-chain metadata.
                  </p>
                )}

                {item.onChainTokenId && (
                  <Card className="border-[#1a3a24] bg-[#0a1a10]">
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <div className="flex h-20 w-20 items-center justify-center rounded bg-[#1a3a24] text-[#7a8680]">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt=""
                              className="h-full w-full rounded object-cover"
                            />
                          ) : (
                            "No Img"
                          )}
                        </div>
                        <div className="flex-1 space-y-1">
                          <p
                            className="font-heading text-base font-semibold"
                            style={{ color: rarity.color }}
                          >
                            {item.name}
                          </p>
                          <Badge
                            variant="outline"
                            className="border-[#1a3a24] font-mono text-[10px]"
                          >
                            T{item.tier}
                          </Badge>
                          <p className="text-xs text-[#7a8680] capitalize">
                            {item.baseType} · {item.source}
                          </p>
                          <a
                            href="#"
                            className="inline-flex items-center gap-1 text-xs text-[#22e06a] hover:underline"
                            onClick={(e) => e.preventDefault()}
                          >
                            View on Explorer
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </PageShell>
  )
}
