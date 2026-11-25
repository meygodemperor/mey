"use client"

import { useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { useRecipeStore, type RecipeIngredient } from "@/stores/recipeStore"
import { useItemStore } from "@/stores/itemStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { X, GripVertical, ArrowRight } from "lucide-react"

const GRID_SIZE = 3
const STATIONS = ["anvil", "cauldron", "altar", "forge", "loom"] as const

interface GridSlot {
  row: number
  col: number
  itemId: string
  itemName: string
  quantity: number
}

function emptyGrid(): GridSlot[][] {
  return Array.from({ length: GRID_SIZE }, (_, row) =>
    Array.from({ length: GRID_SIZE }, (_, col) => ({
      row,
      col,
      itemId: "",
      itemName: "",
      quantity: 1,
    })),
  )
}

function DraggableItem({
  id,
  name,
}: {
  id: string
  name: string
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `catalog-${id}`,
    data: { itemId: id, itemName: name },
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        "cursor-grab rounded border border-[#1a3a24] bg-[#0a1a10] px-3 py-2 text-sm text-[#e8ecea] transition-colors hover:border-[#22e06a]/50 hover:bg-[#22e06a]/5 active:cursor-grabbing",
        isDragging && "opacity-50",
      )}
    >
      <GripVertical className="mr-2 inline-block h-3 w-3 text-[#7a8680]" />
      {name}
    </div>
  )
}

function DroppableCell({
  slot,
  children,
}: {
  slot: GridSlot
  children: React.ReactNode
}) {
  const id = `grid-${slot.row}-${slot.col}`
  const { isOver, setNodeRef } = useDroppable({
    id,
    data: { row: slot.row, col: slot.col },
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[72px] items-center justify-center rounded-lg border-2 border-dashed border-[#1a3a24] bg-[#05120a] transition-all",
        isOver && "border-[#22e06a] bg-[#22e06a]/5 shadow-lg shadow-[#22e06a]/20",
      )}
    >
      {children}
    </div>
  )
}

export default function RecipeVisualGrid() {
  const navigate = useNavigate()
  const { addRecipe } = useRecipeStore()
  const { items } = useItemStore()

  const [grid, setGrid] = useState<GridSlot[][]>(emptyGrid)
  const [activeDrag, setActiveDrag] = useState<{
    itemId: string
    itemName: string
  } | null>(null)
  const [shapeless, setShapeless] = useState(false)
  const [station, setStation] = useState("anvil")
  const [craftTime, setCraftTime] = useState(5)
  const [failureRate, setFailureRate] = useState(10)
  const [recipeName, setRecipeName] = useState("")
  const [resultName, setResultName] = useState("")

  const occupiedSlots = grid.flat().filter((s) => s && s.itemName)

  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current
    if (data) {
      setActiveDrag({
        itemId: data.itemId as string,
        itemName: data.itemName as string,
      })
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDrag(null)
    const { active, over } = event
    if (!over) return

    const overId = over.id as string
    if (!overId.startsWith("grid-")) return

    const data = active.data.current
    if (!data) return

    const parts = overId.replace("grid-", "").split("-")
    const row = Number(parts[0])
    const col = Number(parts[1])

    setGrid((prev) => {
      const updated = prev.map((r) => r.map((c) => ({ ...c } as GridSlot)))
      updated[row][col] = {
        row,
        col,
        itemId: data.itemId as string,
        itemName: data.itemName as string,
        quantity: 1,
      }
      return updated
    })
  }

  function removeFromGrid(row: number, col: number) {
    setGrid((prev) => {
      const updated = prev.map((r) => r.map((c) => ({ ...c } as GridSlot)))
      updated[row][col] = { row, col, itemId: "", itemName: "", quantity: 1 }
      return updated
    })
  }

  function updateQuantity(row: number, col: number, qty: number) {
    setGrid((prev) => {
      const updated = prev.map((r) => r.map((c) => ({ ...c } as GridSlot)))
      updated[row][col].quantity = Math.max(1, qty)
      return updated
    })
  }

  function clearGrid() {
    setGrid(emptyGrid())
  }

  async function handleSaveAsRecipe() {
    const name = recipeName.trim() || `Grid Recipe ${Date.now()}`
    const ingredients: RecipeIngredient[] = occupiedSlots.map((s, i) => ({
      itemId: s.itemId,
      itemName: s.itemName,
      quantity: s.quantity,
      slot: i + 1,
    }))

    if (ingredients.length === 0) return

    addRecipe({
      id: "",
      name,
      description: `Created from 3×3 grid`,
      resultItemId: `grid_result_${Date.now()}`,
      resultItemName: resultName.trim() || "Unknown Result",
      resultQuantity: 1,
      ingredients,
      station,
      craftTime,
      failureRate,
      shapeless,
      unlockCondition: "",
      createdAt: new Date().toISOString(),
    })
    navigate("/recipes")
  }

  return (
    <PageShell
      title="Visual Recipe Grid"
      description="Drag items into the 3×3 grid to build a recipe"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" onClick={clearGrid}>
            Clear Grid
          </Button>
          <Button onClick={handleSaveAsRecipe} disabled={occupiedSlots.length === 0}>
            Save as Recipe
          </Button>
        </div>
      }
    >
      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
          <div className="space-y-6">
            <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                  3×3 Crafting Grid
                </h3>
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="shapeless-grid"
                    className="text-xs text-[#7a8680]"
                  >
                    Shapeless
                  </Label>
                  <Switch
                    id="shapeless-grid"
                    checked={shapeless}
                    onCheckedChange={setShapeless}
                  />
                </div>
              </div>

              {shapeless ? (
                <div className="space-y-2">
                  {occupiedSlots.length === 0 && (
                    <p className="py-4 text-center text-xs text-[#7a8680]">
                      Drag items from the catalog below
                    </p>
                  )}
                  {occupiedSlots.map((slot) => (
                    <div
                      key={`${slot.row}-${slot.col}`}
                      className="flex items-center gap-2 rounded border border-[#1a3a24] bg-[#05120a] p-2"
                    >
                      <Badge
                        variant="outline"
                        className="border-[#1a3a24] font-mono text-[10px] text-[#7a8680]"
                      >
                        {slot.itemName}
                      </Badge>
                      <Input
                        type="number"
                        min={1}
                        value={slot.quantity}
                        onChange={(e) =>
                          updateQuantity(slot.row, slot.col, Number(e.target.value))
                        }
                        className="h-7 w-16 border-[#1a3a24] bg-[#0a1a10] text-center font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeFromGrid(slot.row, slot.col)}
                        className="rounded p-1 text-[#7a8680] hover:bg-[#e04a4a]/20 hover:text-[#e04a4a]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {grid.map((row, ri) =>
                    row.map((slot, ci) => (
                      <DroppableCell key={`${ri}-${ci}`} slot={slot}>
                        {slot.itemName ? (
                          <div className="flex flex-col items-center gap-1 p-2">
                            <Badge
                              variant="secondary"
                              className="bg-[#22e06a]/10 text-xs text-[#22e06a]"
                            >
                              {slot.itemName}
                            </Badge>
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min={1}
                                value={slot.quantity}
                                onChange={(e) =>
                                  updateQuantity(ri, ci, Number(e.target.value))
                                }
                                className="h-6 w-12 border-[#1a3a24] bg-[#0a1a10] p-0 text-center font-mono text-[10px]"
                              />
                              <button
                                type="button"
                                onClick={() => removeFromGrid(ri, ci)}
                                className="rounded p-0.5 text-[#7a8680] hover:text-[#e04a4a]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-[#3a5a48]">
                            Drop here
                          </span>
                        )}
                      </DroppableCell>
                    )),
                  )}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
              <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
                Recipe Settings
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs text-[#7a8680]">Station</Label>
                  <Select value={station} onValueChange={setStation}>
                    <SelectTrigger className="h-8 border-[#1a3a24] bg-[#05120a] text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-[#1a3a24] bg-[#0a1a10]">
                      {STATIONS.map((s) => (
                        <SelectItem
                          key={s}
                          value={s}
                          className="capitalize text-[#e8ecea] focus:bg-[#22e06a]/10"
                        >
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-[#7a8680]">Craft Time (s)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={craftTime}
                    onChange={(e) => setCraftTime(Number(e.target.value))}
                    className="h-8 border-[#1a3a24] bg-[#05120a] text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-[#7a8680]">
                    Failure Rate: {failureRate}%
                  </Label>
                  <Slider
                    value={[failureRate]}
                    onValueChange={([v]) => setFailureRate(v)}
                    min={0}
                    max={100}
                    step={1}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-[#7a8680]">Recipe Name</Label>
                  <Input
                    value={recipeName}
                    onChange={(e) => setRecipeName(e.target.value)}
                    placeholder="Optional name"
                    className="h-8 border-[#1a3a24] bg-[#05120a] text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-[#7a8680]">Result Name</Label>
                  <Input
                    value={resultName}
                    onChange={(e) => setResultName(e.target.value)}
                    placeholder="e.g. Mystic Sword"
                    className="h-8 border-[#1a3a24] bg-[#05120a] text-sm"
                  />
                </div>
              </div>
            </div>

            <AnimatePresence>
              {occupiedSlots.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="flex items-center justify-center gap-3 rounded-lg border border-[#22e06a]/20 bg-[#0a1a10] p-4"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {occupiedSlots.map((s) => (
                      <Badge
                        key={`${s.row}-${s.col}`}
                        variant="secondary"
                        className="bg-[#05120a] font-mono text-xs"
                      >
                        {s.quantity}× {s.itemName}
                      </Badge>
                    ))}
                  </div>
                  <ArrowRight className="h-5 w-5 text-[#22e06a]" />
                  <Badge
                    variant="outline"
                    className="border-[#22e06a]/50 px-3 py-1 text-[#22e06a]"
                  >
                    {resultName.trim() || "???"}
                  </Badge>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
            <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Item Catalog
            </h3>
            <div className="mt-3 max-h-[600px] space-y-1 overflow-y-auto">
              {items.length === 0 && (
                <p className="py-4 text-center text-xs text-[#7a8680]">
                  No items available
                </p>
              )}
              {items.map((item) => (
                <DraggableItem
                  key={item.id}
                  id={item.id}
                  name={item.name}
                />
              ))}
            </div>
          </div>
        </div>

        <DragOverlay>
          {activeDrag ? (
            <div className="rounded border border-[#22e06a] bg-[#0a1a10] px-3 py-2 text-sm text-[#22e06a] shadow-lg">
              {activeDrag.itemName}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </PageShell>
  )
}
