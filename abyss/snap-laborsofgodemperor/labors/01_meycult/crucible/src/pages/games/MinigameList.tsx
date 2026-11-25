"use client"

import { useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useGameStore, type Minigame } from "@/stores/gameStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { GripVertical, Plus, ArrowLeft, Clock, Users, Gamepad2 } from "lucide-react"

const TYPE_COLORS: Record<string, string> = {
  pve: "border-[#0070dd] text-[#0070dd]",
  pvp: "border-[#e04a4a] text-[#e04a4a]",
  coop: "border-[#22e06a] text-[#22e06a]",
  competitive: "border-[#a335ee] text-[#a335ee]",
}

function gid() {
  return `mg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function SortableMinigameCard({
  minigame,
  index,
  onClick,
}: {
  minigame: Minigame
  index: number
  onClick: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: minigame.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-3 transition-all hover:border-[#22e06a]/30",
        isDragging && "z-50 opacity-50 shadow-lg",
      )}
    >
      <button
        type="button"
        className="cursor-grab touch-none text-[#7a8680] hover:text-[#22e06a]"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div
        className="flex flex-1 cursor-pointer items-center gap-3"
        onClick={onClick}
      >
        <Gamepad2 className="h-5 w-5 text-[#22e06a]" />
        <div className="flex-1 min-w-0">
          <p className="truncate text-sm font-medium text-[#e8ecea]">
            {minigame.name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] capitalize",
                TYPE_COLORS[minigame.type] || "border-[#1a3a24] text-[#7a8680]",
              )}
            >
              {minigame.type}
            </Badge>
            <span className="flex items-center gap-1 text-[10px] text-[#7a8680]">
              <Users className="h-3 w-3" />
              {minigame.minPlayers}-{minigame.maxPlayers}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-[#7a8680]">
              <Clock className="h-3 w-3" />
              {minigame.timeLimitSeconds}s
            </span>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] capitalize",
                minigame.status === "active"
                  ? "border-[#22e06a]/30 text-[#22e06a]"
                  : "border-[#1a3a24] text-[#7a8680]",
              )}
            >
              {minigame.status}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MinigameList() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { games, updateGame, addMinigame } = useGameStore()

  const game = games.find((g) => g.slug === slug)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [newType, setNewType] = useState<Minigame["type"]>("pve")

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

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

  const g = game;

  function handleAddMinigame() {
    if (!newName.trim()) return
    const minigame: Minigame = {
      id: gid(),
      name: newName.trim(),
      type: newType,
      minPlayers: 1,
      maxPlayers: 4,
      timeLimitSeconds: 120,
      difficultyCurve: [1, 2, 3, 4, 5],
      entryCost: 0,
      cooldownHours: 0,
      status: "draft",
    }
    addMinigame(slug!, minigame)
    setNewName("")
    setNewType("pve")
    setDialogOpen(false)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = g.minigames.findIndex((m) => m.id === active.id)
    const newIndex = g.minigames.findIndex((m) => m.id === over.id)

    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(g.minigames, oldIndex, newIndex)
    updateGame(slug!, { minigames: reordered })
  }

  return (
    <PageShell
      title="Minigames"
      description={`Minigames for ${g.name}`}
      actions={
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Minigame
            </Button>
          </DialogTrigger>
          <DialogContent className="border-[#1a3a24] bg-[#0a1a10] sm:max-w-sm">
            <DialogHeader>
              <DialogTitle className="font-heading text-[#e8ecea]">
                New Minigame
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="mg-name">Name</Label>
                <Input
                  id="mg-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Arena Brawl"
                  className="border-[#1a3a24] bg-[#05120a]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mg-type">Type</Label>
                <Select
                  value={newType}
                  onValueChange={(v) => setNewType(v as Minigame["type"])}
                >
                  <SelectTrigger
                    id="mg-type"
                    className="border-[#1a3a24] bg-[#05120a]"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-[#1a3a24] bg-[#0a1a10]">
                    {["pve", "pvp", "coop", "competitive"].map((t) => (
                      <SelectItem
                        key={t}
                        value={t}
                        className="capitalize text-[#e8ecea] focus:bg-[#22e06a]/10"
                      >
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAddMinigame}>Create</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="space-y-2">
          {g.minigames.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
              <Gamepad2 className="mb-3 h-10 w-10" />
              <p className="text-sm">No minigames yet</p>
            </div>
          )}
          <SortableContext
            items={g.minigames.map((m) => m.id)}
            strategy={verticalListSortingStrategy}
          >
            {g.minigames.map((minigame, index) => (
              <SortableMinigameCard
                key={minigame.id}
                minigame={minigame}
                index={index}
                onClick={() =>
                  navigate(`/games/${slug}/minigames/${minigame.id}`)
                }
              />
            ))}
          </SortableContext>
        </div>
      </DndContext>
    </PageShell>
  )
}
