/**
 * @meygod/ui/explorer — the component explorer.
 *
 * The host app renders `<MeyExplorer>` inside `MeyShell` and passes the brand
 * list from core's `listBrands()`. Catalog data lives in `MEY_EXPLORER`.
 */
export { MeyExplorer, type MeyExplorerProps } from "./MeyExplorer";
export { MeyThemeScope, type MeyThemeScopeProps } from "./MeyThemeScope";
export { MeyPropsTable } from "./MeyPropsTable";
export {
  MEY_EXPLORER,
  meyExplorerCategories,
  meyExplorerEntry,
  type MeyExplorerEntry,
  type MeyExplorerExample,
  type MeyExplorerProp,
} from "./registry";
