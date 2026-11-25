// Generic — single-sourced in @meyvoid/core, re-exported here so hosts
// keep one import root. Do NOT re-add local copies (the sin is the second copy).
export { cn } from '@meyvoid/core/cn'
export type { NavLink, LinkComponent } from '@meyvoid/core'
export {
  createSupabaseBrowser,
  chunkedCookieStorage,
  exchangeCodeForSession,
  createPersistStore,
  RequireAuth,
  formatPrice,
  isAbsoluteUrl,
  resolveImage,
  Callout,
  Tooltip,
  TabBar,
  ChipGroup,
  DropdownFilter,
  StatBar,
} from '@meyvoid/core'
export type {
  BrowserOptions,
  BrowserEnv,
  GateUser as SessionProfile,
  CalloutProps,
  CalloutType,
} from '@meyvoid/core'
// NOTE: server-only helpers (next/headers, next/server) live in @meyvoid/core
// but are intentionally NOT re-exported — the barrel ships to client
// components. Deep-import from void:
//   import { createSupabaseServerClient } from '@meyvoid/core/supabase/server'
//   import { updateSession } from '@meyvoid/core/supabase/proxy'
export { COLORS, GLOW, GRADIENTS, FONTS } from './tokens'
export { BRAND } from './brand'
export { PRODUCT, BAZAAR } from './product'

export { default as Sigil } from './brand/Sigil'
export { default as CultEye, GazeProvider, useGaze } from './brand/CultEye'
export { default as Logo } from './brand/Logo'
export { default as BrandName } from './brand/BrandName'
export { default as PyramidName } from './brand/PyramidName'
export {
  InfluenceIcon,
  FateIcon,
  InfluenceText,
  FateText,
  MeyInfluence,
  MeyFate,
} from './brand/TokenIcons'
export type { TokenIconProps } from './brand/TokenIcons'
export { default as LaunchButton } from './brand/LaunchButton'
export { default as CornerGlow } from './brand/CornerGlow'

export { Card } from './ui/card'
export type { CardProps, CardVariant } from './ui/card'
export { CultButton } from './ui/CultButton'
export type { CultButtonProps, CultButtonVariant, CultButtonSize } from './ui/CultButton'
export { RarityBadge } from './ui/RarityBadge'
export { TierBadge, BadgeCategoryChip, BADGE_CATEGORY_ICONS, RESULT_COLORS } from './ui/badges'
export { VIRTUE_META, TIER_NAMES, getVirtueTier, VirtueBar } from './ui/virtues'
export type {
  VirtueName,
  Virtues,
  VirtueXP,
  VirtueTierLevel,
  VirtueTierLabel,
  CultId,
  Category,
  HeroType,
  PredictionResult,
  Rarity,
  BadgeTier,
  BadgeCategory,
} from './game/types'
export { CULT_META, CULT_ORDER, VIRTUE_ORDER, CULT_COLORS, FALLBACK_CULT, getCult } from './game/cults'
export type { CultMeta } from './game/cults'
export { CATEGORY_COLORS, CATEGORY_LABELS, HERO_TYPE_LABELS } from './game/categories'
export { rarityTier, formatVolume, formatDeadline, formatDeadlineShort } from './game/quests'
export type { DensityTier, Deadline } from './game/quests'
export { CultCountdown } from './components/CultCountdown'
export {
  UNVEIL_AT,
  UNVEIL_TZ,
  LIVE_WINDOW_MS,
  unveilPhase,
  unveilDayLabel,
  unveilLocalLabel,
  diffParts,
} from './unveil'
export type { UnveilPhase, CountdownParts } from './unveil'
export { LaunchStage } from './unveil/LaunchStage'
export {
  UnveilHero,
  WhereWhen,
  CardGrid,
  HypeRow,
  NotifyPanel,
} from './unveil/blocks'
export type { WhereWhenProps, UnveilCard, UnveilHeroSizes, UnveilHeroRoutes, HypeRowRoutes } from './unveil/blocks'
export { TabletPanel } from './unveil/Tablet'
export { useUnveilBg, BG_EFFECTS, BG_DEFAULTS, parseBgQuery } from './unveil/bg'
export type { BgEffect } from './unveil/bg'
export { ShimmerButton } from './ui/shimmer-button'
export { AnimatedShinyText } from './ui/animated-shiny-text'
