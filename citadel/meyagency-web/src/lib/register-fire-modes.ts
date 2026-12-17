import { getElementTheme, registerElementTheme } from "@meymatrix/ui";

/**
 * Fire element modes, widened for THIS app only.
 *
 * The kit's MeyModeProvider clamps the ambient mode to the ELEMENT
 * theme's modes (builtin fire = ["dark"] — the brutal pack is dark-only).
 * The arcade pack (identity: fire) ships dark + light, so without this
 * registration the Night/Day switch clamps light back to dark. The
 * registry MERGES registrations per element; re-registering the builtin
 * fire theme with only `modes` widened keeps every token/nav intact.
 * App-bundle scoped: other apps' bundles never import this module.
 */
const builtinFire = getElementTheme("fire");
registerElementTheme({ ...builtinFire, modes: ["dark", "light"] });
