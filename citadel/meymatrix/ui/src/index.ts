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
  MEY_WORDMARK_ONLY_ELEMENTS,
  type MeyElement,
  type MeyCoreElement,
  type MeyWordmarkOnlyElement,
  type MeyElementMeta,
} from "./elements";
export { EMBLEMS, SHARED_VIEW_BOX, emblemSpec, viewportForEye, EMBLEM_EYE_WIDTH, type MeyEmblemSpec } from "./emblems";
export {
  MeyProvider,
  useMeyElement,
  resolveMeyElement,
  type MeyProviderProps,
} from "./provider/MeyProvider";
export {
  MeyTheme,
  getMeyTheme,
  listMeyThemes,
  type MeyThemeProps,
  type MeyThemeMeta,
  MeyModeProvider,
  useMeyMode,
  themeVarsFor,
  elementAccent,
  useMeyElementTheme,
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
  MeyOgCard,
  type MeyOgCardProps,
} from "./brand";
export {
  MEY_FONTS,
  MEY_FONT_KEYS,
  MEY_FONT_ROLE_VAR,
  ELEMENT_FONTS,
  isMeyFont,
  meyFontStack,
  getElementFonts,
  getElementFont,
  elementFontVars,
  type MeyFontFace,
  type MeyFontKey,
  type MeyFontRole,
  type MeyElementFonts,
} from "./brand";
export {
  MeyButton,
  MEY_BUTTON_SIZES,
  type MeyButtonProps,
  type MeyButtonVariant,
  type MeyButtonSize,
} from "./components";
export { MeyCard, type MeyCardProps } from "./components";
export { MeyGoogleButton, type MeyGoogleButtonProps } from "./components/MeyGoogleButton";
export { MeySlideshow, type MeySlide, type MeySlideContext, type MeySlideshowProps } from "./components/MeySlideshow";
export { MeySlideshowShell, type MeySlideshowShellProps } from "./components/MeySlideshowShell";
export { MeyMasterDetailLayout, type MeyMasterDetailLayoutProps } from "./components/MeyMasterDetailLayout";
export { MeyActionCard, type MeyActionCardProps } from "./components/MeyActionCard";
export { MeyTable, type MeyTableProps, type MeyTableColumn } from "./components/MeyTable";
export { MeyPageHeader, type MeyPageHeaderProps } from "./components/MeyPageHeader";
export {
  MeyMessageBubble,
  type MeyMessageBubbleProps,
  MeyToolCallCard,
  type MeyToolCallCardProps,
  MeySessionRow,
  type MeySessionRowProps,
  MeyComposer,
  type MeyComposerProps,
  MeyPermissionCard,
  type MeyPermissionCardProps,
  type MeyPermissionDecision,
  MeyBugTicket,
  type MeyBugTicketProps,
  type MeyBugTicketStatus,
  type MeyBugTicketEnvironment,
  type MeyBugTicketHistoryEntry,
  type MeyBugTicketSubagent,
  type MeyBugTicketSubagentImage,
  MeyMiniMandala,
  type MeyMiniMandalaProps,
  type MeyMiniMandalaItem,
  type MeyMiniMandalaOrigin,
  MeyChatComposer,
  type MeyChatComposerProps,
  type MeyChatComposerAttachment,
  type MeyChatComposerMenuItem,
  MeyToolCall,
  type MeyToolCallProps,
  type MeyToolCallStatus,
  MeyToolRun,
  toolDisplayName,
  type MeyToolRunProps,
  type MeyToolRunTool,
  MeyDiffView,
  type MeyDiffViewProps,
  MeyMarkdown,
  type MeyMarkdownProps,
  MeyQuestionCard,
  type MeyQuestionCardProps,
  type MeyQuestion,
  type MeyQuestionOption,
  MeyTodoPanel,
  type MeyTodoPanelProps,
  type MeyTodoItem,
  type MeyTodoStatus,
  MeyUsageMeter,
  formatCompactCount,
  formatNumber,
  formatDateShort,
  formatDateLong,
  formatMoneyCents,
  type MeyUsageMeterProps,
  MeyModelPicker,
  type MeyModelPickerProps,
  type MeyModelOption,
  MeyAgentPicker,
  type MeyAgentPickerProps,
  type MeyAgentOption,
  MeyWorkingIndicator,
  type MeyWorkingIndicatorProps,
  MeyTranscript,
  type MeyTranscriptProps,
  type MeyTranscriptMessage,
  type MeyTranscriptPart,
  MeySessionList,
  type MeySessionListProps,
  type MeySessionListItem,
  MeyContextPanel,
  type MeyContextPanelProps,
  type MeyContextPanelRawItem,
  MeyReviewPanel,
  type MeyReviewPanelProps,
  type MeyReviewFile,
  MeyTabStrip,
  type MeyTabStripProps,
  type MeyTabStripTab,
} from "./chat";
export { MeyScrollbar } from "./scrollbar";
export {
  MeyAxialNav,
  axialNavOrder,
  axialNavCenter,
  type MeyAxialNavProps,
  type MeyNavLinkProps,
  MeyRailNav,
  type MeyRailNavProps,
  type MeyRailNavItem,
  MeyDockNav,
  type MeyDockNavProps,
  type MeyDockNavItem,
  MeyActivityBar,
  type MeyActivityBarProps,
  type MeyActivityBarItem,
  MeyAppMapNav,
  defineAppMap,
  type MeyAppMapNavProps,
  type MeyAppMap,
  type MeyAppMapEntry,
} from "./nav";
export {
  MeyEye,
  CENTER_PUPIL_DIAMETER_FRACTION,
  eyeDeadBelowFraction,
  type MeyEyeProps,
  type MeyEyeSize,
} from "./eye";
export { MeyIcon, MEY_ICON_NAMES, type MeyIconProps, type MeyIconName } from "./icons";
export {
  MeyEyeTag,
  type MeyEyeTagVariant,
  type MeyEyeTagSize,
  type MeyEyeTagProps,
  type MeyEyeTagImplProps,
} from "./eye/MeyEyeTag";
export { MeyEyeElementProvider, useMeyEyeElement } from "./eye/context";
export { MeyEyePicker, type MeyEyePickerProps, type MeyEyePickerImplProps } from "./eye/MeyEyePicker";
export {
  MeyShrineEyePicker,
  type MeyShrineEyePickerProps,
  type MeyShrineEyePickerImplProps,
} from "./eye/MeyShrineEyePicker";
export {
  MeyGlyph,
  GLYPHS,
  GLYPH_STROKE,
  GLYPH_VIEW_BOX,
  MEY_GLYPH_ELEMENTS,
  glyphSpec,
  isGlyphDrawn,
  type MeyGlyphProps,
} from "./glyphs";
export {
  MeyGateway,
  GATEWAY_SEATS,
  GATEWAY_SEATLESS,
  GATEWAY_ELEMENTS,
  GATEWAY_LAYOUT,
  GATEWAY_ORDER,
  GATEWAY_UNITS,
  GATEWAY_EXTENDED_UNITS,
  GATEWAY_WAY_GAP,
  GATEWAY_WAY_POSITION,
  gatewayEyeWidth,
  type MeyGatewaySeat,
  type MeyGatewayElement,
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
  MeyStatusBar,
  MeyStatusBarItem,
  type MeyStatusBarProps,
  type MeyStatusBarItemProps,
  MeyEditorTabs,
  type MeyEditorTabsProps,
  type MeyEditorTab,
  MeyQuickInput,
  type MeyQuickInputProps,
  type MeyQuickItem,
  MeyTitleBar,
  MeyTitleBarButton,
  MeyTitleBarNav,
  type MeyTitleBarProps,
  type MeyTitleBarButtonProps,
  MeyBreadcrumb,
  type MeyBreadcrumbProps,
  type MeyBreadcrumbItem,
  MeyMinimap,
  type MeyMinimapProps,
  MeyTerminal,
  type MeyTerminalProps,
  MeyMenu,
  type MeyMenuProps,
  type MeyMenuItem,
  MeySettingRow,
  type MeySettingRowProps,
} from "./editor";
export {
  MeyTreeView,
  MeyGraphCanvas,
  MeyGraphEditor,
  type MeyTreeViewProps,
  type MeyTreeViewItem,
  type MeyGraphCanvasProps,
  type MeyGraphNodeDef,
  type MeyGraphEdgeDef,
  type MeyGraphEditorProps,
  type MeyGraphEditorValue,
  type MeyGraphEditorNode,
  type MeyGraphEditorEdge,
  type MeyGraphEditorKind,
} from "./tree";
export { MeyShell, type MeyShellProps, type MeyShellApi } from "./shell";
export { MeyPageChrome, type MeyPageChromeProps } from "./shell";
export {
  MeyFABSection,
  type MeyFABItem,
  type MeyFABSectionProps,
  type MeyFABSectionImplProps,
} from "./fabs";
export {
  MeySkeleton,
  MeySkeletonText,
  type MeySkeletonProps,
  type MeySkeletonTextProps,
  type MeySkeletonImplProps,
} from "./feedback";
export {
  MeyError,
  type MeyErrorProps,
  type MeyErrorImplProps,
  type MeyActionEnvelope,
} from "./feedback";
export { MeyEmpty, type MeyEmptyProps, type MeyEmptyImplProps, MeyToasts,
  type MeyToastsProps,
  type MeyToastItem,
  type MeyToastTone,
  MeyStatusDot,
  type MeyStatusDotProps,
  type MeyStatusTone,
} from "./feedback";
export {
  MeyCustomizeProvider,
  useMeyCustomize,
  useMeyCustomizeOptional,
  MEY_LOGO_GLOWS,
  type MeyCustomizeConfig,
  type MeyThemeState,
  type MeyFontOption,
  type MeyEffectOption,
} from "./customize";
export {
  MeyActionButton,
  MEY_ACTION_DIAMETERS,
  meyActionInk,
  MeyActionIconMark,
  type MeyActionIcon,
  type MeyActionSize,
  type MeyActionButtonProps,
  type MeyActionButtonImplProps,
} from "./components/MeyActionButton";
export {
  MeyEditableList,
  type MeyEditableListProps,
  type MeyEditableListImplProps,
} from "./components/MeyEditableList";
export {
  MeyVerdict,
  type MeyVerdictValue,
  type MeyVerdictProps,
  type MeyVerdictImplProps,
} from "./components/MeyVerdict";
export {
  MeyCountdown,
  type MeyCountdownProps,
  type MeyCountdownImplProps,
} from "./components/MeyCountdown";
export {
  MeyDialog,
  type MeyDialogSize,
  type MeyDialogProps,
  type MeyDialogImplProps,
} from "./components/MeyDialog";
export {
  MeyDivider,
  type MeyDividerProps,
  type MeyDividerImplProps,
} from "./components/MeyDivider";
export {
  MeyGlyphCard,
  type MeyGlyphCardProps,
  type MeyGlyphCardImplProps,
} from "./components/MeyGlyphCard";
export { MeyGlyphFrieze, type MeyGlyphFriezeProps } from "./components/MeyGlyphFrieze";
export { MeyHashScroll } from "./components/MeyHashScroll";
export {
  MeyLandingHero,
  type MeyLandingHeroProps,
  type MeyLandingHeroImplProps,
} from "./components/MeyLandingHero";
export {
  MeyTablet,
  type MeyTabletProps,
  type MeyTabletImplProps,
} from "./components/MeyTablet";
export {
  MeyDatePicker,
  type MeyDatePickerProps,
  type MeyDatePickerImplProps,
} from "./components/MeyDatePicker";
export {
  MeyCalendarPicker,
  meyTodayISO,
  type MeyCalendarPickerProps,
  type MeyCalendarPickerImplProps,
} from "./components/MeyCalendarPicker";
export {
  MeyNav,
  type MeyNavShape,
  type MeyNavItem,
  type MeyNavProps,
  type MeyNavImplProps,
} from "./nav/MeyNav";
export {
  MeyInput,
  type MeyInputProps,
  type MeyInputImplProps,
} from "./controls";
export { MeyTextarea, type MeyTextareaProps, type MeyTextareaImplProps } from "./controls";
export { MeyLabel, type MeyLabelProps, type MeyLabelImplProps } from "./controls";
export { MeySelect, type MeySelectProps, type MeySelectImplProps } from "./controls";
export { MeySwitch, type MeySwitchProps, type MeySwitchImplProps } from "./controls";
export {
  MeyTabs,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTabsContent,
  MeyTabLabel,
  type MeyTabsProps,
  type MeyTabsImplProps,
  type MeyTabsValueProps,
  type MeyTabsTriggerProps,
  type MeyTabsContentProps,
  type MeyTabLabelProps,
} from "./controls";
export {
  MeyMandalaTabs,
  MeyMandalaTabsFlowSpacer,
  MeyMandalaTabChain,
  type MeyMandalaTab,
  type MeyMandalaTabsOrigin,
  type MeyMandalaTabsProps,
  type MeyMandalaTabsFlowSpacerProps,
  type MeyMandalaTabsOpenReason,
  type MeyMandalaTabChainEye,
  type MeyMandalaTabChainProps,
} from "./controls";
export { MeyTag, type MeyTagProps, type MeyTagImplProps, type MeyTagVariant } from "./controls";
export { MeyKbd, MeyKbdSequence, type MeyKbdSequenceProps } from "./controls";
export { MeyStepper, type MeyStepperProps, type MeyStepperStep } from "./controls";
export { MeyStepSection, type MeyStepSectionProps } from "./controls";
export { MeyReviewList, type MeyReviewListProps, type MeyReviewRow } from "./controls";
export { MeyLogo, type MeyLogoProps } from "./lockups";
export { MeyCultName, type MeyCultNameProps } from "./lockups";
export { MeyCryptoName, type MeyCryptoNameProps } from "./lockups";
export {
  MeyInfluenceIcon,
  MeyFateIcon,
  MeyInfluenceText,
  MeyFateText,
  type MeyTokenIconProps,
} from "./lockups";
export {
  MeyBackground,
  MeyCornerGlow,
  type MeyBackgroundProps,
  type MeyBackgroundImplProps,
  type MeyBackgroundLayer,
} from "./background";
export {
  MeyWordmark,
  type MeyWordmarkProps,
  type MeyWordmarkImplProps,
} from "./wordmark";
export { MeyInlineWordmark, type MeyInlineWordmarkProps } from "./wordmark";
export {
  MeyHeroWordmark,
  type MeyHeroWordmarkProps,
  type MeyHeroWordmarkImplProps,
} from "./wordmark";
export {
  MeyQR,
  type MeyQRProps,
  type MeyQRImplProps,
} from "./qr";
export {
  MeyMap,
  MeyMapLegend,
  BELLVILLE_ATHLETICS,
  MEY_MAP_VENUES,
  MEY_MAP_KIND_LABELS,
  MEY_MAP_KIND_TONE,
  meyMapTone,
  type MeyMapProps,
  type MeyMapImplProps,
  type MeyMapLegendProps,
  type MeyMapPoint,
  type MeyMapZone,
  type MeyMapKind,
  type MeyMapBasemap,
  type MeyMapVenue,
  type MeyMapCamera,
  type MeyMapBounds,
} from "./map";
export {
  MeyMatterCard,
  type MeyMatterCardProps,
  type MeyMatterTally,
  MeyTallyBar,
  type MeyTallyBarProps,
  MeyWeightExplorer,
  type MeyWeightExplorerProps,
  type MeyWeightFactors,
  MeyArchiveTimeline,
  type MeyArchiveTimelineProps,
  type MeyArchiveEntry,
} from "./gov";
export { MeyLedgerTimeline, type MeyLedgerTimelineProps, type MeyLedgerTimelineEntry } from "./ledger";
export { MeyOpportunityCard, type MeyOpportunityCardProps, MeyRespondControl, type MeyRespondControlProps } from "./works";
export { MeyAcademyCard, type MeyAcademyCardProps } from "./academy/MeyAcademyCard";
export { MeyAcademyContextCard, type MeyAcademyContextCardProps, type MeyAcademyContextItem } from "./academy/MeyAcademyContextCard";
export { MeyAcademyDossier, type MeyAcademyDossierProps } from "./academy/MeyAcademyDossier";
