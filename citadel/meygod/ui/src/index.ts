/**
 * @meygod/ui — the brand-agnostic Mey primitive layer.
 *
 * Pure, emblem-free building blocks. This package resolves **no** registry and
 * never imports `@meygod/core`; `@meygod/core` proxies re-skin these per brand
 * (and may replace their implementation). Import the base theme from
 * `@meygod/core/styles/theme.css`, then this package's `styles/ui.css`.
 */

// --- Foundation ------------------------------------------------------------
export { cn } from "./cn";
export type {
  MeyBrandKey,
  MeySize,
  MeyTone,
  MeyMotion,
  MeyLinkComponent,
  MeyBaseProps,
  MeyAsLink,
} from "./types";

// --- Primitives ------------------------------------------------------------
export { MeyButton, type MeyButtonProps, type MeyButtonSize, type MeyButtonTone } from "./components/MeyButton";
export { MeyCard, type MeyCardProps } from "./components/MeyCard";
export { MeyTag, type MeyTagProps } from "./components/MeyTag";
export { MeyAnchor, type MeyAnchorProps } from "./components/MeyAnchor";

// --- Feedback / state ------------------------------------------------------
export {
  MeySkeleton,
  MeySkeletonText,
  type MeySkeletonProps,
  type MeySkeletonTextProps,
} from "./components/MeySkeleton";
export { MeyLoading, type MeyLoadingProps } from "./components/MeyLoading";
export { MeyError, type MeyErrorProps, type MeyActionEnvelope } from "./components/MeyError";
export { MeyEmpty, type MeyEmptyProps } from "./components/MeyEmpty";

// --- Forms -----------------------------------------------------------------
export {
  MeyField,
  MeyInput,
  MeyTextarea,
  MeySelect,
  type MeyFieldProps,
  type MeyFieldError,
  type MeyInputProps,
  type MeyTextareaProps,
  type MeySelectProps,
} from "./components/MeyField";

// --- Icons -----------------------------------------------------------------
export { MeyIcon, MEY_ICON_NAMES, type MeyIconProps, type MeyIconName } from "./components/MeyIcon";

// --- Effects ---------------------------------------------------------------
export { MeyBorderBeam, type MeyBorderBeamProps } from "./components/MeyBorderBeam";

// --- Overlays (Mey-owned a11y) ---------------------------------------------
export { MeyModal, type MeyModalProps } from "./components/overlay/MeyModal";
export { MeyDrawer, type MeyDrawerProps, type MeyDrawerSide } from "./components/overlay/MeyDrawer";
export {
  MeyMenu,
  MeyMenuItem,
  type MeyMenuProps,
  type MeyMenuItemProps,
  type MeyMenuAlign,
} from "./components/overlay/MeyMenu";

// --- Overlay hooks (escape hatch for custom overlays) ----------------------
export { useEscape, useFocusTrap, useScrollLock, useOutsideClick } from "./hooks/overlay";

// --- Forms (TanStack Form adapter; also @meygod/ui/forms) ------------------
export { meyFieldError, type MeyTanstackField } from "./forms";
