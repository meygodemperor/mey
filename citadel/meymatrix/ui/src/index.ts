/**
 * @meymatrix/ui — the Mey element library.
 *
 * Twelve elements, their emblem geometry, the static MeyEmblem and the
 * dynamic MeyEye, the MeyProvider default, and the component explorer.
 * Depends on no @meygod/* package.
 */
export {
  ELEMENTS,
  elementMeta,
  isMeyElement,
  isMeyCoreElement,
  MEY_TITLE_ONLY_ELEMENTS,
  type MeyElement,
  type MeyCoreElement,
  type MeyTitleOnlyElement,
  type MeyElementMeta,
} from "./elements";
export { EMBLEMS, emblemSpec, viewportForEye, EMBLEM_EYE_WIDTH, type MeyEmblemSpec } from "./emblems";
export {
  MeyProvider,
  useMeyElement,
  resolveMeyElement,
  type MeyProviderProps,
} from "./provider/MeyProvider";
export {
  MeyModeProvider,
  useMeyMode,
  themeVarsFor,
  registerElementTheme,
  getElementTheme,
  listElementThemes,
  resolveMeyComponent,
  ELEMENT_THEMES,
  themedTokens,
  type MeyMode,
  type MeyModeState,
  type MeyModeProviderProps,
  type MeyElementTheme,
  type MeyElementComponents,
  type MeyElementNav,
  type MeyComponentKey,
} from "./brand";
export {
  MeyButton,
  MEY_BUTTON_SIZES,
  type MeyButtonProps,
  type MeyButtonVariant,
  type MeyButtonSize,
} from "./components";
export { MeyCard, type MeyCardProps } from "./components";
export {
  MeyAxialNav,
  axialNavOrder,
  axialNavCenter,
  type MeyAxialNavProps,
} from "./nav";
export { MeyEye, type MeyEyeProps, type MeyEyeSize } from "./eye";
export {
  MeyGlyph,
  GLYPHS,
  GLYPH_STROKE,
  GLYPH_VIEW_BOX,
  glyphSpec,
  isGlyphDrawn,
  type MeyGlyphProps,
} from "./glyphs";
export {
  MeyGateway,
  GATEWAY_LAYOUT,
  GATEWAY_ORDER,
  GATEWAY_UNITS,
  gatewayEyeWidth,
  type MeyGatewayProps,
} from "./gateway";
export {
  MeyAxialCarousel,
  resolveCarouselElements,
  carouselSlots,
  wrapIndex,
  teleportJumps,
  type MeyAxialCarouselProps,
  type MeyAxialCarouselOrigin,
  type ResolveCarouselElementsArgs,
} from "./carousel";
export {
  MeyAxial,
  AXIAL_SLOTS,
  AXIAL_ORIGINS,
  AXIAL_POSITIONS,
  AXIAL_NUDGE,
  AXIAL_UNITS,
  axialEyeWidth,
  type MeyAxialProps,
  type MeyAxialSlot,
  type MeyAxialOrigin,
} from "./axial";
export {
  MeyTitle,
  MeyChiselLayers,
  meyChiselSteps,
  MEY_TITLE_FONTS,
  MEY_TITLE_FONT_KEYS,
  meyTitleAccent,
  meyTitleVars,
  type MeyTitleProps,
  type MeyTitleImplProps,
  type MeyChiselLayersProps,
  type MeyTitleFont,
} from "./title";
export {
  MEYMATRIX_EXPLORER,
  meyExplorerCategories,
  type MeyExplorerEntry,
  type MeyExplorerProp,
  type MeyExplorerExample,
  type MeyExplorerControl,
  type MeyTuningSliderKnob,
  type MeyTuningSection,
} from "./explorer";
export {
  MeyEditorShell,
  MeyWorkbench,
  MeyPane,
  MeyViewport,
  MeyOutline,
  MeySourceView,
  MeyInspector,
  MeyConsole,
  type MeyEditorShellProps,
  type MeyWorkbenchProps,
  type MeyPaneProps,
  type MeyViewportProps,
  type MeyViewportTransform,
  type MeyOutlineProps,
  type MeyOutlineItem,
  type MeySourceViewProps,
  type MeyInspectorProps,
  type MeyInspectorField,
  type MeyInspectorFieldType,
  type MeyConsoleProps,
  type MeyConsoleRow,
  type MeyConsoleSeverity,
} from "./editor";
export {
  MeyTreeView,
  MeyGraphCanvas,
  type MeyTreeViewProps,
  type MeyTreeViewItem,
  type MeyGraphCanvasProps,
  type MeyGraphNodeDef,
  type MeyGraphEdgeDef,
} from "./tree";
