"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useRecipeStore, type RecipeIngredient } from "@/stores/recipeStore"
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
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { ArrowUp, ArrowDown, Plus, Trash2, ArrowLeft } from "lucide-react"

const STATIONS = ["anvil", "cauldron", "altar", "forge", "loom"] as const

function emptyIngredient(slot: number): RecipeIngredient {
  return { itemId: "", itemName: "", quantity: 1, slot }
}

export default function RecipeEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { recipes, updateRecipe } = useRecipeStore()

  const recipe = recipes.find((r) => r.id === id)

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [resultItemId, setResultItemId] = useState("")
  const [resultItemName, setResultItemName] = useState("")
  const [resultQuantity, setResultQuantity] = useState(1)
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([])
  const [station, setStation] = useState("anvil")
  const [craftTime, setCraftTime] = useState(5)
  const [failureRate, setFailureRate] = useState(10)
  const [shapeless, setShapeless] = useState(false)
  const [unlockCondition, setUnlockCondition] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (recipe) {
      setName(recipe.name)
      setDescription(recipe.description)
      setResultItemId(recipe.resultItemId)
      setResultItemName(recipe.resultItemName)
      setResultQuantity(recipe.resultQuantity)
      setIngredients(
        recipe.ingredients.length > 0
          ? recipe.ingredients
          : [emptyIngredient(1), emptyIngredient(2)],
      )
      setStation(recipe.station)
      setCraftTime(recipe.craftTime)
      setFailureRate(recipe.failureRate)
      setShapeless(recipe.shapeless)
      setUnlockCondition(recipe.unlockCondition)
    }
  }, [recipe])

  if (!recipe) {
    return (
      <PageShell title="Recipe Not Found">
        <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
          <p className="text-sm">Could not find that recipe</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 border-[#1a3a24]"
            onClick={() => navigate("/recipes")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Recipes
          </Button>
        </div>
      </PageShell>
    )
  }

  function updateIngredient(index: number, patch: Partial<RecipeIngredient>) {
    setIngredients((prev) =>
      prev.map((ing, i) => (i === index ? { ...ing, ...patch } : ing)),
    )
  }

  function addIngredient() {
    if (ingredients.length >= 6) return
    const nextSlot = ingredients.length + 1
    setIngredients((prev) => [...prev, emptyIngredient(nextSlot)])
  }

  function removeIngredient(index: number) {
    if (ingredients.length <= 2) return
    setIngredients((prev) => prev.filter((_, i) => i !== index))
  }

  function moveIngredient(index: number, direction: "up" | "down") {
    const target = direction === "up" ? index - 1 : index + 1
    if (target < 0 || target >= ingredients.length) return
    const updated = [...ingredients]
    const temp = { ...updated[target], slot: updated[index].slot }
    updated[target] = { ...updated[index], slot: temp.slot }
    updated[index] = temp
    setIngredients(updated)
  }

  async function handleSave() {
    if (!recipe || !name.trim() || !resultItemName.trim()) return
    setSaving(true)
    updateRecipe(recipe.id, {
      name: name.trim(),
      description: description.trim(),
      resultItemId: resultItemId || `item_${Date.now()}`,
      resultItemName: resultItemName.trim(),
      resultQuantity,
      ingredients: ingredients.filter((i) => i.itemName.trim()),
      station,
      craftTime,
      failureRate,
      shapeless,
      unlockCondition: unlockCondition.trim(),
    })
    await new Promise((r) => setTimeout(r, 100))
    setSaving(false)
    if (recipe) navigate(`/recipes/${recipe.id}`)
  }

  return (
    <PageShell
      title={`Edit: ${recipe.name}`}
      description="Modify this crafting recipe"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate(`/recipes/${recipe.id}`)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <div className="space-y-5">
          <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
            <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Recipe Info
            </h3>

            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>

            <Separator className="bg-[#1a3a24]" />

            <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Result Item
            </h3>

            <div className="space-y-2">
              <Label htmlFor="resultName">Item Name</Label>
              <Input
                id="resultName"
                value={resultItemName}
                onChange={(e) => {
                  setResultItemName(e.target.value)
                  if (!resultItemId)
                    setResultItemId(
                      e.target.value.toLowerCase().replace(/\s+/g, "_"),
                    )
                }}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="resultQty">Quantity</Label>
              <Input
                id="resultQty"
                type="number"
                min={1}
                max={999}
                value={resultQuantity}
                onChange={(e) => setResultQuantity(Number(e.target.value))}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
            <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Crafting Details
            </h3>

            <div className="space-y-2">
              <Label htmlFor="station">Station</Label>
              <Select value={station} onValueChange={setStation}>
                <SelectTrigger className="border-[#1a3a24] bg-[#05120a]">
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
              <Label htmlFor="craftTime">Craft Time (seconds)</Label>
              <Input
                id="craftTime"
                type="number"
                min={1}
                max={3600}
                value={craftTime}
                onChange={(e) => setCraftTime(Number(e.target.value))}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>

            <div className="space-y-2">
              <Label>Failure Rate: {failureRate}%</Label>
              <Slider
                value={[failureRate]}
                onValueChange={([v]) => setFailureRate(v)}
                min={0}
                max={100}
                step={1}
                className="py-2"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="shapeless">Shapeless Recipe</Label>
              <Switch
                id="shapeless"
                checked={shapeless}
                onCheckedChange={setShapeless}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unlock">Unlock Condition</Label>
              <Input
                id="unlock"
                value={unlockCondition}
                onChange={(e) => setUnlockCondition(e.target.value)}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Ingredients
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={addIngredient}
              disabled={ingredients.length >= 6}
              className="border-[#1a3a24] h-7 text-xs hover:border-[#22e06a]/50 hover:text-[#22e06a]"
            >
              <Plus className="mr-1 h-3 w-3" />
              Add Slot
            </Button>
          </div>

          <div className="space-y-2">
            {ingredients.map((ing, index) => (
              <motion.div
                key={`${ing.slot}-${index}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "flex items-center gap-2 rounded border border-[#1a3a24] bg-[#05120a] p-2",
                  !ing.itemName.trim() && "opacity-60",
                )}
              >
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => moveIngredient(index, "up")}
                    disabled={index === 0}
                    className="rounded p-0.5 text-[#7a8680] hover:text-[#22e06a] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveIngredient(index, "down")}
                    disabled={index === ingredients.length - 1}
                    className="rounded p-0.5 text-[#7a8680] hover:text-[#22e06a] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <span className="w-5 text-center font-mono text-[10px] text-[#7a8680]">
                  {ing.slot}
                </span>

                <Input
                  value={ing.itemName}
                  onChange={(e) =>
                    updateIngredient(index, {
                      itemName: e.target.value,
                      itemId: e.target.value
                        .toLowerCase()
                        .replace(/\s+/g, "_"),
                    })
                  }
                  placeholder="Item name"
                  className="h-8 flex-1 border-[#1a3a24] bg-[#0a1a10] text-sm"
                />

                <Input
                  type="number"
                  min={1}
                  max={999}
                  value={ing.quantity}
                  onChange={(e) =>
                    updateIngredient(index, {
                      quantity: Number(e.target.value),
                    })
                  }
                  className="h-8 w-16 border-[#1a3a24] bg-[#0a1a10] text-center font-mono text-sm"
                />

                <button
                  type="button"
                  onClick={() => removeIngredient(index)}
                  disabled={ingredients.length <= 2}
                  className="rounded p-1 text-[#7a8680] hover:bg-[#e04a4a]/20 hover:text-[#e04a4a] disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </div>

          <p className="text-[10px] text-[#7a8680]">
            {ingredients.length} / 6 slots used
          </p>
        </div>
      </motion.div>
    </PageShell>
  )
}
