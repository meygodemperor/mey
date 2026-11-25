"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useCultStore } from "@/stores/cultStore"
import { useItemStore } from "@/stores/itemStore"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Save, ArrowLeft, ChevronRight, ChevronLeft, Sword } from "lucide-react"
import { motion } from "framer-motion"

function tierColor(tier: number): string {
  if (tier >= 5) return "text-crucible-accent"
  if (tier >= 4) return "text-purple-400"
  if (tier >= 3) return "text-blue-400"
  if (tier >= 2) return "text-green-400"
  return "text-gray-400"
}

export function CultLoadout() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { cults, updateCult } = useCultStore()
  const { items } = useItemStore()

  const cult = cults.find((c) => c.id === id)
  const [assigned, setAssigned] = useState<string[]>([])

  useEffect(() => {
    if (cult) setAssigned([...cult.exclusiveItemIds])
  }, [cult])

  if (!cult) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg">Cult not found</p>
        <Button variant="link" onClick={() => navigate("/cults")}>Back to cults</Button>
      </div>
    )
  }

  const available = items.filter((i) => !assigned.includes(i.id))
  const assignedItems = items.filter((i) => assigned.includes(i.id))

  const assign = (itemId: string) => setAssigned((a) => [...a, itemId])
  const unassign = (itemId: string) => setAssigned((a) => a.filter((x) => x !== itemId))

  const handleSave = () => updateCult(id!, { exclusiveItemIds: assigned })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/cults/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">{cult.name}</h1>
          <p className="text-sm text-muted-foreground">Exclusive Item Loadout</p>
        </div>
        <div className="ml-auto">
          <Button onClick={handleSave}>
            <Save className="mr-1 h-4 w-4" />
            Save
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">Available Items</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[400px]">
              <div className="space-y-1 p-4 pt-0">
                {available.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    All items assigned
                  </p>
                )}
                {available.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    className="group flex items-center gap-3 rounded-[--radius] border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/30"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded bg-muted">
                      <Sword className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.baseType} &middot; ilvl {item.ilvl}
                      </p>
                    </div>
                    <Badge variant="outline" className={tierColor(item.tier)}>
                      T{item.tier}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 opacity-0 group-hover:opacity-100"
                      onClick={() => assign(item.id)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </motion.div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">
              Assigned Items
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({assigned.length})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[400px]">
              <div className="space-y-1 p-4 pt-0">
                {assignedItems.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No items assigned
                  </p>
                )}
                {assignedItems.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    className="group flex items-center gap-3 rounded-[--radius] border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/30"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 opacity-0 group-hover:opacity-100"
                      onClick={() => unassign(item.id)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex h-8 w-8 items-center justify-center rounded bg-muted">
                      <Sword className="h-4 w-4 text-crucible-accent" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.baseType} &middot; ilvl {item.ilvl}
                      </p>
                    </div>
                    <Badge variant="outline" className={tierColor(item.tier)}>
                      T{item.tier}
                    </Badge>
                  </motion.div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
