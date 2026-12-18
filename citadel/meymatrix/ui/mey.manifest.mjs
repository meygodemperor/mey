/**
 * MeyMatrix UI manifest — the single hand-edited source for component
 * registration. `pnpm gen` (scripts/gen.mjs) generates:
 *   - src/brand/keys.gen.ts  (the component-key union)
 *   - docs/KIT.md            (the component table)
 * `gen:check` fails when either is stale. Adding a component = add an entry
 * here + `pnpm gen`. Never hand-edit the generated files.
 *
 * Categories: control | surface | nav | identity | ambient | pattern | workbench | editor
 * `unresolved: true` marks a slot no component resolves via
 * resolveMeyComponent yet (kept for theme override compatibility).
 *
 * @typedef {Object} ManifestEntry
 * @property {"control"|"surface"|"nav"|"identity"|"ambient"|"pattern"|"workbench"|"editor"|"icon"} category
 * @property {"stable"|"experimental"} [status]
 * @property {string} [subpath]  package.json export subpath, when one exists
 * @property {string} [css]      co-located stylesheet, when one exists
 * @property {boolean} [unresolved]
 * @property {string} [pkg]  owning package when not @meymatrix/ui itself
 * @property {string} [description]  one-line cross-link/copy surfaced in docs/KIT.md
 */

/** @type {Record<string, ManifestEntry>} */
export const entries = {
  MeyMasterDetailLayout: { category: "pattern", css: "components/mey-master-detail-layout.css" },
  MeyActionCard: { category: "pattern", css: "components/mey-action-card.css" },
  MeyIcon: { category: "icon", subpath: "icon" },
  MeyKbd: { category: "control", css: "controls/controls.css" },
  MeyKbdSequence: { category: "control", css: "controls/controls.css" },
  MeyButton: { category: "control", subpath: "button", css: "components/mey-button.css" },
  MeyGoogleButton: { category: "control", subpath: "google-button", css: "components/mey-button.css" },
  MeySlideshow: { category: "pattern", subpath: "slideshow", css: "components/mey-slideshow.css" },
  MeySlideshowShell: { category: "pattern", subpath: "slideshow-shell", css: "components/mey-slideshow.css" },
  MeyActionButton: { category: "control", subpath: "action-button", css: "components/mey-action-button.css" },
  MeyInput: { category: "control", subpath: "input", css: "controls/controls.css" },
  MeyTextarea: { category: "control", subpath: "textarea", css: "controls/controls.css" },
  MeyLabel: { category: "control", subpath: "label", css: "controls/controls.css" },
  MeySelect: { category: "control", subpath: "select", css: "controls/controls.css" },
  MeySwitch: { category: "control", subpath: "switch", css: "controls/controls.css" },
  MeyTabs: { category: "control", subpath: "tabs", css: "controls/mey-tabs.css", description: "MeyTabs — traditional tabs management (strip + panels); the general system. MeyMandalaTabs is its mandala special case." },
  MeyMandalaTabs: { category: "control", subpath: "mandala-tabs", css: "controls/mey-mandala-tabs.css", description: "MeyMandalaTabs — mandala special case of MeyTabs: a tab strip that opens as its mandala. Traditional panel tabs use MeyTabs." },
  MeyTag: { category: "control", subpath: "tag", css: "controls/controls.css" },
  MeyStepper: { category: "control" },
  MeyStepSection: { category: "control" },
  MeyReviewList: { category: "control" },
  MeyDatePicker: { category: "control" },
  MeyCalendarPicker: { category: "control" },

  MeyCard: { category: "surface", subpath: "card", css: "components/card.css" },
  MeyTable: { category: "surface", subpath: "table", css: "components/mey-table.css" },
  MeyPageHeader: { category: "pattern", subpath: "page-header", css: "components/mey-page-header.css" },
  MeyTablet: { category: "surface", subpath: "tablet", css: "components/surfaces.css" },
  MeyGlyphCard: { category: "surface", subpath: "glyph-card", css: "components/surfaces.css" },
  MeyDialog: { category: "surface", subpath: "dialog", css: "components/mey-dialog.css" },
  MeyDivider: { category: "surface", subpath: "divider", css: "components/surfaces.css" },
  MeyVerdict: { category: "surface", subpath: "verdict" },
  MeyEditableList: { category: "surface", subpath: "editable-list" },
  MeyCountdown: { category: "surface", subpath: "countdown", css: "components/countdown.css" },
  MeyMatterCard: { category: "pattern", subpath: "gov", css: "gov/gov.css", description: "MeyMatterCard — one Council matter: type/scope/status labels, linked title, weighted tally bar. Presentational companion to @meymatrix/gov." },
  MeyTallyBar: { category: "pattern", subpath: "gov", css: "gov/gov.css", description: "MeyTallyBar — weighted for/against/abstain split as one labelled image. Presentational companion to @meymatrix/gov." },
  MeyWeightExplorer: { category: "pattern", subpath: "gov", css: "gov/gov.css", description: "MeyWeightExplorer — base × stake × competence = weight breakdown. Renders primitive factors structurally identical to @meymatrix/gov WeightFactors; ui stays engine-dependency-free." },
  MeyArchiveTimeline: { category: "pattern", subpath: "gov", css: "gov/gov.css", description: "MeyArchiveTimeline — hash-chained closed decisions with outcome and short hash. Presentational companion to @meymatrix/gov." },
  MeyLedgerTimeline: { category: "pattern", subpath: "ledger", css: "ledger/ledger.css", description: "MeyLedgerTimeline — open-record timeline: kind, label, date, short hash. Presentational companion to @meymatrix/ledger." },
  MeyOpportunityCard: { category: "pattern", subpath: "works", css: "works/works.css", description: "MeyOpportunityCard — one Call opportunity: kind/status labels, place, urgency. Presentational companion to @meymatrix/works." },
  MeyRespondControl: { category: "control", subpath: "works", css: "works/works.css", description: "MeyRespondControl — client aria-pressed Respond/Responded toggle for an opportunity. Presentational companion to @meymatrix/works." },
  MeyAcademyCard: { category: "pattern", subpath: "academy", css: "academy/academy.css", description: "MeyAcademyCard — one guide: linked title, summary, reading time. Presentational companion to @meymatrix/academy." },
  MeyAcademyContextCard: { category: "pattern", subpath: "academy", css: "academy/academy.css", description: "MeyAcademyContextCard — in-context guidance rail: heading plus matched guide links. Presentational companion to @meymatrix/academy." },
  MeyAcademyDossier: { category: "pattern", subpath: "academy", css: "academy/academy.css", description: "MeyAcademyDossier — compiled matter/opportunity explainer: summary, affected line, clause chips. Presentational companion to @meymatrix/academy." },

  MeyNav: { category: "nav", subpath: "nav", css: "nav/nav.css" },
  MeyRailNav: { category: "nav", subpath: "nav", css: "nav/mey-rail-nav.css" },
  MeyDockNav: { category: "nav", subpath: "nav", css: "nav/mey-dock-nav.css" },
  MeyActivityBar: { category: "nav", subpath: "nav", css: "nav/mey-activity-bar.css" },
  MeyAxialNav: { category: "nav", css: "nav/voices.css" },
  MeyAppMapNav: { category: "nav", subpath: "nav", css: "nav/voices.css" },
  MeyShell: { category: "nav", subpath: "shell", unresolved: true },

  MeyWordmark: { category: "identity", subpath: "wordmark", css: "wordmark/wordmark.css" },
  MeyInlineWordmark: { category: "identity", css: "wordmark/wordmark.css" },
  MeyHeroWordmark: { category: "identity", css: "wordmark/hero-wordmark.css" },
  MeyTitle: { category: "identity" },
  MeyEyeTag: { category: "identity", css: "eye/eye-tag.css" },
  MeyEyePicker: { category: "identity", css: "eye/mey-eye-picker.css" },
  MeyShrineEyePicker: { category: "identity", css: "eye/mey-shrine-eye-picker.css" },
  MeyLogo: { category: "identity", unresolved: true },

  MeyBackground: { category: "ambient", subpath: "background", css: "background/background.css" },

  MeyLandingHero: { category: "pattern", css: "components/MeyLandingHero.css" },
  MeyFABSection: { category: "pattern", css: "fabs/mey-fab-section.css" },
  MeyMessageBubble: { category: "pattern", css: "chat/chat.css" },
  MeyToolCallCard: { category: "pattern", css: "chat/chat.css" },
  MeySessionRow: { category: "pattern", css: "chat/chat.css" },
  MeyComposer: { category: "pattern", css: "chat/chat.css" },
  MeyChatComposer: { category: "pattern", css: "chat/chat.css" },
  MeyToolCall: { category: "pattern", css: "chat/chat.css" },
  MeyToolRun: { category: "pattern", css: "chat/chat.css" },
  MeyDiffView: { category: "pattern", css: "chat/chat.css" },
  MeyMarkdown: { category: "pattern", css: "chat/chat.css" },
  MeyQuestionCard: { category: "pattern", css: "chat/chat.css" },
  MeyTodoPanel: { category: "pattern", css: "chat/chat.css" },
  MeyUsageMeter: { category: "pattern", css: "chat/chat.css" },
  MeyModelPicker: { category: "pattern", css: "chat/chat.css" },
  MeyAgentPicker: { category: "pattern", css: "chat/chat.css" },
  MeyWorkingIndicator: { category: "pattern", css: "chat/chat.css" },
  MeyTranscript: { category: "pattern", css: "chat/chat.css" },
  MeySessionList: { category: "pattern", css: "chat/chat.css" },
  MeyContextPanel: { category: "pattern", css: "chat/chat.css" },
  MeyReviewPanel: { category: "pattern", css: "chat/chat.css" },
  MeyTabStrip: { category: "pattern", css: "chat/chat.css" },
  MeyPermissionCard: { category: "pattern", css: "chat/chat.css" },
  MeyMiniMandala: { category: "pattern", css: "chat/chat.css" },
  MeyBugTicket: { category: "pattern", css: "chat/chat.css" },
  MeyScrollbar: { category: "pattern", subpath: "scrollbar", css: "scrollbar/scrollbar.css" },
  MeyMap: { category: "pattern", css: "map/map.css" },
  MeyQR: { category: "pattern", subpath: "qr" },
  MeySkeleton: { category: "pattern", css: "feedback/feedback.css" },
  MeyEmpty: { category: "pattern", css: "feedback/feedback.css" },
  MeyError: { category: "pattern", css: "feedback/feedback.css" },

  MeyEditorShell: { category: "workbench" },
  MeyWorkbench: { category: "workbench" },
  MeyPane: { category: "workbench" },
  MeyViewport: { category: "workbench" },
  MeyOutline: { category: "workbench" },
  MeySourceView: { category: "workbench" },
  MeyInspector: { category: "workbench" },
  MeyConsole: { category: "workbench" },
  MeyStatusBar: { category: "workbench", css: "editor/mey-status-bar.css" },
  MeyEditorTabs: { category: "workbench", css: "editor/mey-editor-tabs.css" },
  MeyQuickInput: { category: "workbench", css: "editor/mey-quick-input.css" },
  MeyTitleBar: { category: "workbench", css: "editor/mey-title-bar.css" },
  MeyBreadcrumb: { category: "workbench", css: "editor/mey-breadcrumb.css" },
  MeyMinimap: { category: "workbench", css: "editor/mey-minimap.css" },
  MeyTerminal: { category: "workbench", css: "editor/mey-terminal.css" },
  MeyMenu: { category: "workbench", css: "editor/mey-menu.css" },
  MeySettingRow: { category: "workbench", css: "editor/mey-setting-row.css" },
  MeyToasts: { category: "pattern", css: "feedback/mey-toast.css" },
  MeyStatusDot: { category: "pattern", css: "feedback/mey-status-dot.css" },
  MeyOgCard: { category: "pattern", subpath: "og" },
  MeyTreeView: { category: "workbench", unresolved: true },
  MeyGraphEditor: { category: "workbench", subpath: "graph-editor", css: "tree/mey-graph-editor.css" },
  MeyGraphCanvas: { category: "workbench", unresolved: true },

  MeyUnveilCountdown: { category: "editor", subpath: "meycult", unresolved: true },
  MeyBlockNoteView: { category: "editor", pkg: "@meymatrix/editor", unresolved: true },
};

/** Theme packs (source of truth). `base` is the defaults layer; `neutral`
 * extends it; the five voiced packs alias onto today's element-theme data
 * (zero visual change) until their own CSS packs land in Phase 2+3. */
/** @type {Record<string, { label: string, identity: string, modes: string[], extends: string, css: string, status: string }>} */
export const themes = {
  base: { label: "Base", identity: "none", modes: ["dark"], extends: "-", css: "src/themes/base/theme.css", status: "stable" },
  neutral: { label: "Neutral", identity: "any", modes: ["dark", "light"], extends: "base", css: "src/themes/neutral/theme.css", status: "stable" },
  porcelain: { label: "Porcelain", identity: "sun", modes: ["light"], extends: "base", css: "src/themes/porcelain/theme.css", status: "stable" },
  brutal: { label: "Brutal", identity: "fire", modes: ["dark"], extends: "base", css: "src/themes/brutal/theme.css", status: "stable" },
  paper: { label: "Paper", identity: "lightning", modes: ["light", "dark"], extends: "base", css: "src/themes/paper/theme.css", status: "stable" },
  signal: { label: "Signal", identity: "style", modes: ["dark"], extends: "base", css: "src/themes/signal/theme.css", status: "stable" },
  way: { label: "Way", identity: "way", modes: ["dark", "light"], extends: "base", css: "src/themes/way/theme.css", status: "stable" },
  geist: { label: "Geist", identity: "delta", modes: ["dark", "light"], extends: "base", css: "src/themes/geist/theme.css", status: "experimental" },
  lantern: { label: "Lantern", identity: "halo", modes: ["dark", "light"], extends: "base", css: "src/themes/lantern/theme.css", status: "experimental" },
  furnace: { label: "Furnace", identity: "ember", modes: ["dark", "light"], extends: "base", css: "src/themes/furnace/theme.css", status: "experimental" },
  terminal: { label: "Terminal", identity: "shadow", modes: ["dark", "light"], extends: "base", css: "src/themes/terminal/theme.css", status: "experimental" },
  study: { label: "Study", identity: "quill", modes: ["dark","light"], extends: "base", css: "src/themes/study/theme.css", status: "experimental" },
  pow: { label: "Pow", identity: "burst", modes: ["dark","light"], extends: "base", css: "src/themes/pow/theme.css", status: "experimental" },
  flare: { label: "Flare", identity: "sun", modes: ["light"], extends: "base", css: "src/themes/flare/theme.css", status: "experimental" },
  struggle: { label: "Struggle", identity: "abyss", modes: ["dark","light"], extends: "base", css: "src/themes/struggle/theme.css", status: "experimental" },
  orrery: { label: "Orrery", identity: "orbit", modes: ["dark","light"], extends: "base", css: "src/themes/orrery/theme.css", status: "experimental" },
  earth: { label: "Earth", identity: "earth", modes: ["dark","light"], extends: "base", css: "src/themes/earth/theme.css", status: "experimental" },
  water: { label: "Water", identity: "water", modes: ["dark","light"], extends: "base", css: "src/themes/water/theme.css", status: "experimental" },
  arcade: { label: "Arcade", identity: "fire", modes: ["dark", "light"], extends: "base", css: "src/themes/arcade/theme.css", status: "experimental" },
  cloister: { label: "Cloister", identity: "air", modes: ["dark","light"], extends: "base", css: "src/themes/cloister/theme.css", status: "experimental" },
  fortress: { label: "Fortress", identity: "sky", modes: ["dark","light"], extends: "base", css: "src/themes/fortress/theme.css", status: "experimental" },
  observatory: { label: "Observatory", identity: "shadow", modes: ["dark", "light"], extends: "base", css: "src/themes/observatory/theme.css", status: "experimental" },
  probe: { label: "Probe", identity: "tree", modes: ["dark", "light"], extends: "base", css: "src/themes/probe/theme.css", status: "experimental" },
  charge: { label: "Charge", identity: "lightning", modes: ["dark","light"], extends: "base", css: "src/themes/charge/theme.css", status: "experimental" },
  depot: { label: "Depot", identity: "cross", modes: ["dark", "light"], extends: "base", css: "src/themes/depot/theme.css", status: "experimental" },
  aperture: { label: "Aperture", identity: "wheel", modes: ["dark","light"], extends: "base", css: "src/themes/aperture/theme.css", status: "experimental" },
};

/**
 * Non-slot public surfaces (identity/geometry, providers, subcomponents,
 * print/axial families). These are NOT MeyComponentKey slots — they exist
 * so tooling (MCP mey_components) can answer for the whole public API.
 * `kind`: identity | provider | module. `subpath`: package export, when
 * the surface has its own (@meymatrix/ui/<subpath>); absent = root barrel.
 */
/** @type {Record<string, { kind: string, subpath?: string, css?: string }>} */
export const exports = {
  MeyEye: { kind: "identity", css: "eye/eye.css" },
  MeyGlyph: { kind: "identity", subpath: "glyph" },
  MeyCultName: { kind: "identity" },
  MeyCryptoName: { kind: "identity" },
  MeyGateway: { kind: "identity", subpath: "gateway" },
  MeyGlyphFrieze: { kind: "identity", css: "components/surfaces.css" },
  MeyAxial: { kind: "module", subpath: "axial" },
  MeyAxialCards: { kind: "module", subpath: "axial" },
  MeyAxialCarousel: { kind: "module", subpath: "carousel" },
  MeyAxialFloatingActionCarousel: { kind: "module", subpath: "carousel" },
  MeyPrintDeck: { kind: "module", subpath: "print", css: "print/print.css" },
  MeyPrintFitBadge: { kind: "module", subpath: "print" },
  MeyMapLegend: { kind: "module" },
  MeyPageChrome: { kind: "module" },
  MeyHashScroll: { kind: "module" },
  MeyCornerGlow: { kind: "module" },
  MeySkeletonText: { kind: "module" },
  MeyMandalaTabChain: { kind: "module", subpath: "mandala-tabs" },
  MeyMandalaTabsFlowSpacer: { kind: "module", subpath: "mandala-tabs" },
  MeyTabsList: { kind: "module" },
  MeyTabsTrigger: { kind: "module" },
  MeyTabsContent: { kind: "module" },
  MeyTabLabel: { kind: "module" },
  MeyProvider: { kind: "provider" },
  MeyModeProvider: { kind: "provider" },
  MeyTheme: { kind: "provider" },
  MeyCustomizeProvider: { kind: "provider" },
};
