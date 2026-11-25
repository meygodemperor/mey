import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RecipeIngredient {
  itemId: string;
  itemName: string;
  quantity: number;
  slot: number;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  resultItemId: string;
  resultItemName: string;
  resultQuantity: number;
  ingredients: RecipeIngredient[];
  station: string;
  craftTime: number;
  failureRate: number;
  shapeless: boolean;
  unlockCondition: string;
  createdAt: string;
}

interface RecipeStore {
  recipes: Recipe[];
  selectedRecipe: Recipe | null;
  loading: boolean;
  setRecipes: (recipes: Recipe[]) => void;
  addRecipe: (recipe: Recipe) => void;
  updateRecipe: (id: string, data: Partial<Recipe>) => void;
  deleteRecipe: (id: string) => void;
  selectRecipe: (recipe: Recipe | null) => void;
  setLoading: (loading: boolean) => void;
}

function gid() {
  return `recipe_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useRecipeStore = create<RecipeStore>()(
  persist(
    (set) => ({
      recipes: [],
      selectedRecipe: null,
      loading: false,
      setRecipes: (recipes) => set({ recipes }),
      addRecipe: (recipe) =>
        set((s) => ({ recipes: [...s.recipes, { ...recipe, id: gid() }] })),
      updateRecipe: (id, data) =>
        set((s) => ({
          recipes: s.recipes.map((r) =>
            r.id === id ? { ...r, ...data } : r,
          ),
        })),
      deleteRecipe: (id) =>
        set((s) => ({
          recipes: s.recipes.filter((r) => r.id !== id),
        })),
      selectRecipe: (recipe) => set({ selectedRecipe: recipe }),
      setLoading: (loading) => set({ loading }),
    }),
    { name: "crucible-recipes" },
  ),
);
