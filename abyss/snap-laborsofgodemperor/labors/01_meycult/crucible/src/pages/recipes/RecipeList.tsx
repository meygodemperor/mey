"use client"

import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useRecipeStore } from "@/stores/recipeStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Plus,
  Clock,
  FlaskConical,
  Swords,
  Gem,
  ScrollText,
  Hammer,
} from "lucide-react"

const STATION_ICONS: Record<string, typeof Hammer> = {
  anvil: Hammer,
  cauldron: FlaskConical,
  altar: Gem,
  forge: Swords,
  loom: ScrollText,
}

const STATION_BORDERS: Record<string, string> = {
  anvil: "border-l-[#9d9d9d]",
  cauldron: "border-l-[#1eff00]",
  altar: "border-l-[#a335ee]",
  forge: "border-l-[#ff8000]",
  loom: "border-l-[#0070dd]",
}

export default function RecipeList() {
  const navigate = useNavigate()
  const { recipes, loading } = useRecipeStore()

  return (
    <PageShell
      title="Recipes"
      description="Crafting recipes for item creation"
      actions={
        <Button onClick={() => navigate("/recipes/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Recipe
        </Button>
      }
      isLoading={loading}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {recipes.map((recipe, index) => {
          const StationIcon =
            STATION_ICONS[recipe.station] || Hammer
          const borderColor =
            STATION_BORDERS[recipe.station] || "border-l-[#1a3a24]"

          return (
            <motion.div
              key={recipe.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className={cn(
                "cursor-pointer rounded-lg border-l-4 bg-[#0a1a10] p-4 transition-all hover:bg-[#0f2218] hover:shadow-lg hover:shadow-[#22e06a]/5",
                borderColor,
              )}
              onClick={() => navigate(`/recipes/${recipe.id}`)}
            >
              <div className="flex items-start justify-between">
                <h3 className="font-heading text-base font-semibold text-[#e8ecea]">
                  {recipe.name}
                </h3>
                <Badge
                  variant="outline"
                  className="border-[#1a3a24] font-mono text-[10px] text-[#7a8680]"
                >
                  {recipe.resultQuantity}×
                </Badge>
              </div>

              <p className="mt-1 text-sm text-[#22e06a]">
                {recipe.resultItemName}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {recipe.ingredients.slice(0, 4).map((ing) => (
                  <Badge
                    key={ing.slot}
                    variant="secondary"
                    className="bg-[#05120a] font-mono text-[10px] text-[#7a8680]"
                  >
                    {ing.quantity}× {ing.itemName}
                  </Badge>
                ))}
                {recipe.ingredients.length > 4 && (
                  <Badge
                    variant="secondary"
                    className="bg-[#05120a] font-mono text-[10px] text-[#7a8680]"
                  >
                    +{recipe.ingredients.length - 4}
                  </Badge>
                )}
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-[#7a8680]">
                <span className="flex items-center gap-1">
                  <StationIcon className="h-3 w-3" />
                  {recipe.station}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {recipe.craftTime}s
                </span>
              </div>

              <div className="mt-2">
                <div className="flex items-center justify-between text-[10px] text-[#7a8680]">
                  <span>Failure Rate</span>
                  <span>{recipe.failureRate}%</span>
                </div>
                <Progress
                  value={recipe.failureRate}
                  className="mt-1 h-1 bg-[#1a3a24]"
                />
              </div>

              {recipe.shapeless && (
                <Badge
                  variant="outline"
                  className="mt-2 border-[#22e06a]/30 text-[10px] text-[#22e06a]"
                >
                  Shapeless
                </Badge>
              )}
            </motion.div>
          )
        })}

        {recipes.length === 0 && !loading && (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-[#7a8680]">
            <ScrollText className="mb-3 h-10 w-10" />
            <p className="text-sm">No recipes yet</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 border-[#1a3a24]"
              onClick={() => navigate("/recipes/new")}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create your first recipe
            </Button>
          </div>
        )}
      </div>
    </PageShell>
  )
}
