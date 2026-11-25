import { createBrowserRouter, Navigate } from "react-router-dom";
import { DashboardLayout } from "./layouts/DashboardLayout";

import ItemList from "./pages/items/ItemList";
import ItemNew from "./pages/items/ItemNew";
import ItemDetail from "./pages/items/ItemDetail";
import ItemEdit from "./pages/items/ItemEdit";
import ItemPreview from "./pages/items/ItemPreview";
import ItemCategories from "./pages/items/ItemCategories";

import SpellList from "./pages/spells/SpellList";
import SpellNew from "./pages/spells/SpellNew";
import SpellDetail from "./pages/spells/SpellDetail";
import SpellCategories from "./pages/spells/SpellCategories";

import RelicList from "./pages/relics/RelicList";
import RelicNew from "./pages/relics/RelicNew";
import RelicDetail from "./pages/relics/RelicDetail";
import EffectBuilder from "./pages/relics/EffectBuilder";

import RecipeList from "./pages/recipes/RecipeList";
import RecipeNew from "./pages/recipes/RecipeNew";
import RecipeDetail from "./pages/recipes/RecipeDetail";
import RecipeEdit from "./pages/recipes/RecipeEdit";
import RecipeVisualGrid from "./pages/recipes/RecipeVisualGrid";

import GameList from "./pages/games/GameList";
import GameMetadata from "./pages/games/GameMetadata";
import MinigameList from "./pages/games/MinigameList";
import MinigameConfig from "./pages/games/MinigameConfig";
import GameItems from "./pages/games/GameItems";
import { LootTableEditor } from "./pages/games/LootTableEditor";
import { CultRewardMapping } from "./pages/games/CultRewardMapping";

import CardTemplateList from "./pages/cards/CardTemplateList";
import CardEditor from "./pages/cards/CardEditor";
import CardBuilder from "./pages/cards/CardBuilder";
import CardGallery from "./pages/cards/CardGallery";

import { CultList } from "./pages/cults/CultList";
import { CultIdentity } from "./pages/cults/CultIdentity";
import { CultLoadout } from "./pages/cults/CultLoadout";
import { CultAbilities } from "./pages/cults/CultAbilities";
import { CultGames } from "./pages/cults/CultGames";
import { CultHierarchy } from "./pages/cults/CultHierarchy";

import { GlobalParams } from "./pages/settings/GlobalParams";
import { APIConnections } from "./pages/settings/APIConnections";
import { UserManagement } from "./pages/settings/UserManagement";
import { ThemeSettings } from "./pages/settings/ThemeSettings";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <DashboardLayout />,
    handle: { breadcrumb: "Dashboard" },
    children: [
      { index: true, element: <Navigate to="/items" replace /> },

      // Items (7 routes)
      {
        path: "items",
        element: <ItemList />,
        handle: { breadcrumb: "Items" },
      },
      {
        path: "items/new",
        element: <ItemNew />,
        handle: { breadcrumb: "New Item" },
      },
      {
        path: "items/:id",
        element: <ItemDetail />,
        handle: { breadcrumb: "Item Detail" },
      },
      {
        path: "items/:id/edit",
        element: <ItemEdit />,
        handle: { breadcrumb: "Edit Item" },
      },
      {
        path: "items/:id/preview",
        element: <ItemPreview />,
        handle: { breadcrumb: "Preview" },
      },
      {
        path: "items/categories",
        element: <ItemCategories />,
        handle: { breadcrumb: "Categories" },
      },

      // Spells (4 routes)
      {
        path: "spells",
        element: <SpellList />,
        handle: { breadcrumb: "Spells" },
      },
      {
        path: "spells/new",
        element: <SpellNew />,
        handle: { breadcrumb: "New Spell" },
      },
      {
        path: "spells/:id",
        element: <SpellDetail />,
        handle: { breadcrumb: "Spell Detail" },
      },
      {
        path: "spells/categories",
        element: <SpellCategories />,
        handle: { breadcrumb: "Arcana" },
      },

      // Relics (4 routes)
      {
        path: "relics",
        element: <RelicList />,
        handle: { breadcrumb: "Relics" },
      },
      {
        path: "relics/new",
        element: <RelicNew />,
        handle: { breadcrumb: "New Relic" },
      },
      {
        path: "relics/:id",
        element: <RelicDetail />,
        handle: { breadcrumb: "Relic Detail" },
      },
      {
        path: "relics/effects",
        element: <EffectBuilder />,
        handle: { breadcrumb: "Effect Builder" },
      },

      // Recipes (5 routes)
      {
        path: "recipes",
        element: <RecipeList />,
        handle: { breadcrumb: "Recipes" },
      },
      {
        path: "recipes/new",
        element: <RecipeNew />,
        handle: { breadcrumb: "New Recipe" },
      },
      {
        path: "recipes/:id",
        element: <RecipeDetail />,
        handle: { breadcrumb: "Recipe Detail" },
      },
      {
        path: "recipes/:id/edit",
        element: <RecipeEdit />,
        handle: { breadcrumb: "Edit Recipe" },
      },
      {
        path: "recipes/visual",
        element: <RecipeVisualGrid />,
        handle: { breadcrumb: "Visual Grid" },
      },

      // Games (7 routes)
      {
        path: "games",
        element: <GameList />,
        handle: { breadcrumb: "Games" },
      },
      {
        path: "games/:slug",
        element: <GameMetadata />,
        handle: { breadcrumb: "Game" },
      },
      {
        path: "games/:slug/metadata",
        element: <GameMetadata />,
        handle: { breadcrumb: "Metadata" },
      },
      {
        path: "games/:slug/minigames",
        element: <MinigameList />,
        handle: { breadcrumb: "Minigames" },
      },
      {
        path: "games/:slug/minigames/:mid",
        element: <MinigameConfig />,
        handle: { breadcrumb: "Minigame Config" },
      },
      {
        path: "games/:slug/items",
        element: <GameItems />,
        handle: { breadcrumb: "Game Items" },
      },
      {
        path: "games/:slug/loot-tables",
        element: <LootTableEditor />,
        handle: { breadcrumb: "Loot Tables" },
      },
      {
        path: "games/:slug/cult-rewards",
        element: <CultRewardMapping />,
        handle: { breadcrumb: "Cult Rewards" },
      },

      // Cards (4 routes)
      {
        path: "cards",
        element: <CardTemplateList />,
        handle: { breadcrumb: "Cards" },
      },
      {
        path: "cards/editor/:templateName",
        element: <CardEditor />,
        handle: { breadcrumb: "Card Editor" },
      },
      {
        path: "cards/editor",
        element: <CardEditor />,
        handle: { breadcrumb: "Card Editor" },
      },
      {
        path: "cards/builder",
        element: <CardBuilder />,
        handle: { breadcrumb: "Card Builder" },
      },
      {
        path: "cards/gallery",
        element: <CardGallery />,
        handle: { breadcrumb: "Card Gallery" },
      },

      // Cults (6 routes)
      {
        path: "cults",
        element: <CultList />,
        handle: { breadcrumb: "Cults" },
      },
      {
        path: "cults/:id",
        element: <CultIdentity />,
        handle: { breadcrumb: "Cult Detail" },
      },
      {
        path: "cults/:id/identity",
        element: <CultIdentity />,
        handle: { breadcrumb: "Identity" },
      },
      {
        path: "cults/:id/loadout",
        element: <CultLoadout />,
        handle: { breadcrumb: "Loadout" },
      },
      {
        path: "cults/:id/abilities",
        element: <CultAbilities />,
        handle: { breadcrumb: "Abilities" },
      },
      {
        path: "cults/:id/games",
        element: <CultGames />,
        handle: { breadcrumb: "Games" },
      },
      {
        path: "cults/:id/hierarchy",
        element: <CultHierarchy />,
        handle: { breadcrumb: "Hierarchy" },
      },

      // Settings (4 routes)
      {
        path: "settings",
        element: <GlobalParams />,
        handle: { breadcrumb: "Settings" },
      },
      {
        path: "settings/api",
        element: <APIConnections />,
        handle: { breadcrumb: "API Connections" },
      },
      {
        path: "settings/users",
        element: <UserManagement />,
        handle: { breadcrumb: "Users" },
      },
      {
        path: "settings/theme",
        element: <ThemeSettings />,
        handle: { breadcrumb: "Theme" },
      },
    ],
  },
]);
