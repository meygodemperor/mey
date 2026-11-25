/** Shared quest-display formatters — single source (Temple impls win).
 *
 * Rarity language note — three separate tracks, do NOT merge:
 * - Rarity (common/uncommon/rare/mythic): ITEM rarity (relics, loot).
 * - rarityTier() (Common…Mythic + Refined/Shifting): QUEST density scale.
 * - VirtueTierLabel (shifting/refined/uncommon/rare/mythic): VIRTUE tier names.
 * Same words, different axes. The overlap is game lore, not a bug. */

export interface DensityTier {
  label: string
  color: string
}

/** Quest density → tier (thresholds 85/60/40/25/15). Colors stay literal (P0 lock). */
export function rarityTier(d: number): DensityTier {
  if (d >= 85) return { label: 'Mythic', color: '#ef4444' }
  if (d >= 60) return { label: 'Rare', color: '#f0c040' }
  if (d >= 40) return { label: 'Uncommon', color: '#8b5cf6' }
  if (d >= 25) return { label: 'Refined', color: '#3b82f6' }
  if (d >= 15) return { label: 'Shifting', color: '#22c55e' }
  return { label: 'Common', color: '#9ca3af' }
}

export function formatVolume(v: number): string {
  if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`
  if (v >= 1000) return `${(v / 1000).toFixed(0)}K`
  return `${v}`
}

export interface Deadline {
  text: string
  urgent: boolean
}

/** Rich deadline (Temple impl): needs `now` for live ticking. */
export function formatDeadline(closesIn: string, now: number): Deadline {
  if (!closesIn) return { text: '', urgent: false }
  const d = new Date(closesIn)
  if (isNaN(d.getTime())) return { text: '', urgent: false }
  const diff = d.getTime() - now
  if (diff < 0) return { text: 'Closed', urgent: true }
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const mins = Math.floor((diff % 3600000) / 60000)
  const secs = Math.floor((diff % 60000) / 1000)
  if (days >= 2) return { text: `Closes ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, urgent: false }
  if (days >= 1) return { text: `Ends in ${days}d ${hours}h`, urgent: true }
  if (hours >= 1) return { text: `Ends in ${hours}h ${mins}m`, urgent: true }
  return { text: `Ends in ${mins}m ${secs}s`, urgent: true }
}

/** Short deadline string (QuestDetail impl): no `now` needed. */
export function formatDeadlineShort(closesIn: string): string {
  const d = new Date(closesIn)
  if (isNaN(d.getTime())) return closesIn
  const diff = d.getTime() - Date.now()
  if (diff < 0) return 'Closed'
  const days = Math.floor(diff / 86400000)
  if (days > 0) return `${days}d remaining`
  const hours = Math.floor(diff / 3600000)
  return `${hours}h remaining`
}
