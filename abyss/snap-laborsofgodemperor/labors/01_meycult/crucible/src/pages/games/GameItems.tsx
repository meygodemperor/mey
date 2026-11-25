"use client"

import { useState, useMemo } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useGameStore } from "@/stores/gameStore"
import { useItemStore } from "@/stores/itemStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Plus, Search, X, Package } from "lucide-react"

const RARITY_COLORS: Record<number, string> = {
  1: "text-[#9d9d9d]",
  2: "text-[#1eff00]",
  3: "text-[#0070dd]",
  4: "text-[#a335ee]",
  5: "text-[#ff8000]",
}

export default function GameItems() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { games, updateGame } = useGameStore()
  const { items } = useItemStore()

  const game = games.find((g) => g.slug === slug)
  const [gameItemIds, setGameItemIds] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)

  useMemo(() => {
    if (game) {
      setGameItemIds((game as any).itemIds || [])
    }
  }, [game])

  if (!game) {
    return (
      <PageShell title="Game Not Found">
        <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
          <p className="text-sm">Could not find that game</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 border-[#1a3a24]"
            onClick={() => navigate("/games")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Games
          </Button>
        </div>
      </PageShell>
    )
  }

  const gameItems = items.filter((i) => gameItemIds.includes(i.id))
  const availableItems = items.filter((i) => !gameItemIds.includes(i.id))

  const filteredGameItems = gameItems.filter(
    (i) =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.baseType.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const filteredAvailableItems = availableItems.filter(
    (i) =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.baseType.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  function addItem(itemId: string) {
    const updated = [...gameItemIds, itemId]
    setGameItemIds(updated)
    updateGame(slug!, { ...game, itemIds: updated } as any)
  }

  function removeItem(itemId: string) {
    const updated = gameItemIds.filter((id) => id !== itemId)
    setGameItemIds(updated)
    updateGame(slug!, { ...game, itemIds: updated } as any)
  }

  return (
    <PageShell
      title="Game Items"
      description={`Items assigned to ${game.name}`}
      actions={
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="border-[#1a3a24] bg-[#0a1a10] sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading text-[#e8ecea]">
                Add Item to {game.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a8680]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items..."
                  className="border-[#1a3a24] bg-[#05120a] pl-8"
                />
              </div>
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {filteredAvailableItems.length === 0 && (
                  <p className="py-4 text-center text-xs text-[#7a8680]">
                    {searchQuery ? "No matching items" : "All items assigned"}
                  </p>
                )}
                {filteredAvailableItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      addItem(item.id)
                      setSearchQuery("")
                    }}
                    className="w-full rounded px-3 py-2 text-left text-sm text-[#e8ecea] transition-colors hover:bg-[#22e06a]/10"
                  >
                    <span
                      className={cn(
                        "font-medium",
                        RARITY_COLORS[item.tier] || "text-[#e8ecea]",
                      )}
                    >
                      {item.name}
                    </span>
                    <span className="ml-2 text-[10px] text-[#7a8680]">
                      {item.baseType}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-4">
        <div className="relative max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a8680]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter items..."
            className="border-[#1a3a24] bg-[#0a1a10] pl-8"
          />
        </div>

        {filteredGameItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
            <Package className="mb-3 h-10 w-10" />
            <p className="text-sm">
              {searchQuery ? "No matching items" : "No items assigned"}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-[#1a3a24] hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                  Name
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                  Type
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                  Tier
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                  Source
                </TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredGameItems.map((item) => (
                <TableRow
                  key={item.id}
                  className="border-[#1a3a24] hover:bg-[#0f2218]"
                >
                  <TableCell
                    className={cn(
                      "font-medium",
                      RARITY_COLORS[item.tier] || "text-[#e8ecea]",
                    )}
                  >
                    {item.name}
                  </TableCell>
                  <TableCell className="text-sm text-[#7a8680]">
                    {item.baseType}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="border-[#1a3a24] font-mono text-[10px]"
                    >
                      T{item.tier}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-[#7a8680]">
                    {item.source}
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="rounded p-1 text-[#7a8680] hover:bg-[#e04a4a]/20 hover:text-[#e04a4a]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </PageShell>
  )
}
