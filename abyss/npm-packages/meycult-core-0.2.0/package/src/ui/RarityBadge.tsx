import { cn } from '@meyvoid/core/cn'
import type { Rarity } from '../game/types'

const RARITY_COLORS: Record<Rarity, string> = {
  common: 'bg-surface text-text-muted border-surface',
  uncommon: 'bg-green-900/40 text-green-400 border-green-700/40',
  rare: 'bg-blue-900/40 text-blue-400 border-blue-700/40',
  mythic: 'bg-premium-500/20 text-premium-400 border-premium-500/40',
}

/** Item rarity badge. (Quest-density tiers live in game/quests.ts — separate track.) */
export function RarityBadge({ rarity }: { rarity: string }) {
  return (
    <span className={cn('text-[10px] font-bold uppercase px-2 py-0.5 rounded border tracking-widest', RARITY_COLORS[rarity as Rarity] ?? RARITY_COLORS.common)}>
      {rarity}
    </span>
  )
}
