"use client"

import { useParams, useNavigate, Link } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useRecipeStore } from "@/stores/recipeStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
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
import {
  Clock,
  FlaskConical,
  Swords,
  Gem,
  ScrollText,
  Hammer,
  ArrowRight,
  Edit,
  Trash2,
  Grid3X3,
  ArrowLeft,
} from "lucide-react"

const STATION_ICONS: Record<string, typeof Hammer> = {
  anvil: Hammer,
  cauldron: FlaskConical,
  altar: Gem,
  forge: Swords,
  loom: ScrollText,
}

export default function RecipeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { recipes, deleteRecipe } = useRecipeStore()

  const recipe = recipes.find((r) => r.id === id)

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

  const StationIcon = STATION_ICONS[recipe.station] || Hammer

  function handleDelete() {
    if (!recipe) return
    deleteRecipe(recipe.id)
    navigate("/recipes")
  }

  return (
    <PageShell
      title={recipe.name}
      description={recipe.description || "Crafting recipe"}
      actions={
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/recipes/visual")}
          >
            <Grid3X3 className="mr-2 h-4 w-4" />
            Visualize in Grid
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/recipes/${recipe.id}/edit`)}
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="border-[#e04a4a]/50 text-[#e04a4a] hover:bg-[#e04a4a]/10"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="border-[#1a3a24] bg-[#0a1a10]">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-[#e8ecea]">
                  Delete Recipe
                </AlertDialogTitle>
                <AlertDialogDescription className="text-[#7a8680]">
                  Are you sure you want to delete "{recipe.name}"? This action
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-[#1a3a24] bg-transparent text-[#e8ecea] hover:bg-[#1a3a24]">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-[#e04a4a] text-white hover:bg-[#c03a3a]"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        <Card className="border-[#1a3a24] bg-[#0a1a10] lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Crafting Flow
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center gap-4 py-6">
              <div className="flex flex-wrap gap-2">
                {recipe.ingredients.map((ing) => (
                  <Badge
                    key={ing.slot}
                    variant="secondary"
                    className="bg-[#05120a] px-3 py-2 text-sm text-[#e8ecea]"
                  >
                    {ing.quantity}× {ing.itemName}
                  </Badge>
                ))}
              </div>

              <ArrowRight className="h-6 w-6 shrink-0 text-[#22e06a]" />

              <Badge
                variant="outline"
                className="border-[#22e06a]/50 px-4 py-2 text-base text-[#22e06a]"
              >
                {recipe.resultQuantity}× {recipe.resultItemName}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#1a3a24] bg-[#0a1a10]">
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <StationIcon className="h-4 w-4 text-[#22e06a]" />
              <span className="text-sm capitalize text-[#e8ecea]">
                {recipe.station}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#22e06a]" />
              <span className="text-sm text-[#e8ecea]">
                {recipe.craftTime} seconds
              </span>
            </div>

            <Separator className="bg-[#1a3a24]" />

            <div>
              <div className="flex items-center justify-between text-xs text-[#7a8680]">
                <span>Failure Rate</span>
                <span>{recipe.failureRate}%</span>
              </div>
              <Progress
                value={recipe.failureRate}
                className="mt-1 h-2 bg-[#1a3a24]"
              />
            </div>

            {recipe.shapeless && (
              <Badge
                variant="outline"
                className="border-[#22e06a]/30 text-[#22e06a]"
              >
                Shapeless
              </Badge>
            )}

            {recipe.unlockCondition && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#7a8680]">
                  Unlock Condition
                </span>
                <p className="font-mono text-sm text-[#e8ecea]">
                  {recipe.unlockCondition}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </PageShell>
  )
}
