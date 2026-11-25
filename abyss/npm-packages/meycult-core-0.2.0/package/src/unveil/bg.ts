/**
 * MeyCult Unveil background state. Kept set: glyphs, veil, ash, breath.
 * The six retired layers live in @meyvoid/core backgrounds for reuse.
 */
import { createPersistStore } from '@meyvoid/core'

export type BgEffect = 'wall' | 'runes' | 'veil' | 'ash' | 'breath'

export const BG_EFFECTS: Array<{ id: BgEffect; label: string }> = [
  { id: 'wall', label: 'Pyramid Wall' },
  { id: 'runes', label: 'Egyptian Glyphs' },
  { id: 'veil', label: 'Veil Fog' },
  { id: 'ash', label: 'Ash Flow-Field' },
  { id: 'breath', label: 'Breath Vignette' },
]

export const BG_DEFAULTS: BgEffect[] = ['wall', 'runes', 'veil', 'ash', 'breath']

/** Fresh defaults — also used to reset stale persisted sets on version bump. */
const BG_INITIAL = {
  effects: BG_DEFAULTS,
  density: 75,
  speed: 0.6,
  opacity: 0.8,
  grain: true,
} as const

interface BgState {
  effects: BgEffect[]
  density: number // 0-100
  speed: number // 0-2
  opacity: number // 0-1
  grain: boolean
  toggle: (e: BgEffect) => void
  setMany: (e: BgEffect[]) => void
  set: (p: Partial<Pick<BgState, 'density' | 'speed' | 'opacity' | 'grain'>>) => void
  reset: () => void
}

export const useUnveilBg = createPersistStore<BgState>(
  'meycult-unveil-bg-v1',
  3,
  (set) => ({
    ...BG_INITIAL,
    toggle: (e) =>
      set((s) => ({
        effects: s.effects.includes(e)
          ? s.effects.filter((x) => x !== e)
          : [...s.effects, e],
      })),
    setMany: (effects) => set({ effects }),
    set: (p) => set(p),
    reset: () => set({ ...BG_INITIAL }),
  }),
  {
    // version bumps reset to fresh defaults (new effects ship enabled)
    migrate: () => ({ ...BG_INITIAL }) as unknown as BgState,
  },
)

/** Read-only ?bg=veil,runes share param (applied once on mount). */
export function parseBgQuery(search: string): BgEffect[] | null {
  const m = new URLSearchParams(search).get('bg')
  if (!m) return null
  const ids = m.split(',').map((s) => s.trim()) as BgEffect[]
  const valid = ids.filter((id) => BG_EFFECTS.some((e) => e.id === id))
  return valid.length ? valid : null
}
