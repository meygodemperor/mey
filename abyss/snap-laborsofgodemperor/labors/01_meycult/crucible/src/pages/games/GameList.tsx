"use client"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useGameStore, type Game } from "@/stores/gameStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Gamepad2,
  Plus,
  Swords,
  Dices,
  Smartphone,
  Pyramid,
} from "lucide-react"

const DEFAULT_GAMES: Partial<Game>[] = [
  {
    name: "Card Combat",
    slug: "card-combat",
    description: "Turn-based card battles between cults",
    icon: "swords",
    status: "active",
  },
  {
    name: "Slot Machine",
    slug: "slot-machine",
    description: "Fate-fueled slot pulls with cult-themed reels",
    icon: "dices",
    status: "active",
  },
  {
    name: "Phone Arcade",
    slug: "phone-arcade",
    description: "Retro mini-games playable in the cult terminal",
    icon: "smartphone",
    status: "draft",
  },
  {
    name: "Tarot Draw",
    slug: "tarot-draw",
    description: "Daily tarot readings that influence quest outcomes",
    icon: "pyramid",
    status: "draft",
  },
]

const ICONS: Record<string, typeof Swords> = {
  swords: Swords,
  dices: Dices,
  smartphone: Smartphone,
  pyramid: Pyramid,
}

const STATUS_COLORS: Record<string, string> = {
  active: "bg-[#22e06a]",
  inactive: "bg-[#7a8680]",
  draft: "bg-[#e0a04a]",
}

export default function GameList() {
  const navigate = useNavigate()
  const { games, addGame, loading } = useGameStore()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [newDesc, setNewDesc] = useState("")

  const displayGames =
    games.length > 0
      ? games
      : DEFAULT_GAMES.map((g) => ({
          ...g,
          id: g.slug || "",
          banner: "",
          minigames: [],
          lootTables: [],
          createdAt: new Date().toISOString(),
        }))

  function handleAddGame() {
    if (!newName.trim()) return
    const slug = newName.toLowerCase().replace(/\s+/g, "-")
    addGame({
      id: "",
      name: newName.trim(),
      slug,
      description: newDesc.trim(),
      icon: "gamepad",
      banner: "",
      status: "draft",
      minigames: [],
      lootTables: [],
      createdAt: new Date().toISOString(),
    })
    setNewName("")
    setNewDesc("")
    setDialogOpen(false)
  }

  return (
    <PageShell
      title="Games"
      description="Mini-games and activities within the Crucible"
      actions={
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Game
            </Button>
          </DialogTrigger>
          <DialogContent className="border-[#1a3a24] bg-[#0a1a10] sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading text-[#e8ecea]">
                New Game
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="game-name">Name</Label>
                <Input
                  id="game-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Dice Arena"
                  className="border-[#1a3a24] bg-[#05120a]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="game-desc">Description</Label>
                <Input
                  id="game-desc"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What is this game about?"
                  className="border-[#1a3a24] bg-[#05120a]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAddGame}>Create</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      }
      isLoading={loading}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {displayGames.slice(0, 4).map((game, index) => {
          const IconComponent = ICONS[game.icon || ""] || Gamepad2

          return (
            <motion.div
              key={game.slug}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className={cn(
                "group cursor-pointer rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-5 transition-all hover:border-[#22e06a]/30 hover:shadow-lg hover:shadow-[#22e06a]/5",
              )}
              onClick={() => navigate(`/games/${game.slug}`)}
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#05120a]">
                  <IconComponent className="h-6 w-6 text-[#22e06a]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-heading text-lg font-semibold text-[#e8ecea]">
                      {game.name}
                    </h3>
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        STATUS_COLORS[game.status ?? ""] || "bg-[#7a8680]",
                      )}
                    />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-[#7a8680]">
                    {game.description}
                  </p>
                  <div className="mt-3 flex gap-3">
                    <Badge
                      variant="outline"
                      className="border-[#1a3a24] text-[10px] text-[#7a8680]"
                    >
                      {game.minigames?.length || 0} minigames
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-[#1a3a24] text-[10px] text-[#7a8680]"
                    >
                      {game.lootTables?.length || 0} loot tables
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] capitalize",
                        game.status === "active"
                          ? "border-[#22e06a]/30 text-[#22e06a]"
                          : "border-[#1a3a24] text-[#7a8680]",
                      )}
                    >
                      {game.status}
                    </Badge>
                  </div>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </PageShell>
  )
}
