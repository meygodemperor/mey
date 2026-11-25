import { COLORS } from '../tokens'
import type { CultId, VirtueName } from './types'

/** The four cults — single source. Merged from 5 page-local copies
 * (Temple/QuestDetail/HeroProfile/Profile/Onboarding). Colors double as the
 * canonical virtue palette (each cult is element-bound to one virtue). */
export interface CultMeta {
  id: CultId
  name: string
  element: string
  description: string
  color: string
  virtue: VirtueName
  virtueLabel: string
  bonus: string
}

export const CULT_META: Record<CultId, CultMeta> = {
  driftless: {
    id: 'driftless',
    name: 'The Driftless',
    element: 'Air',
    description: 'Empty, yet inexhaustible. Masters of detachment who see through the fog.',
    color: '#06b6d4',
    virtue: 'clarity',
    virtueLabel: 'Clarity',
    bonus: '+10% when holding positions untouched for a cycle',
  },
  leviathan: {
    id: 'leviathan',
    name: 'Leviathan',
    element: 'Water',
    description: 'Grace flows downward. The lowest place is the highest.',
    color: '#3b82f6',
    virtue: 'humility',
    virtueLabel: 'Humility',
    bonus: 'Grace Pool: tithe winnings for mercy on ruin',
  },
  masonry: {
    id: 'masonry',
    name: 'The Masonry',
    element: 'Earth',
    description: 'Bear and forbear. The ground does not flee the storm.',
    color: '#f59e0b',
    virtue: 'endurance',
    virtueLabel: 'Endurance',
    bonus: 'Grounding Lock: outcome-independent returns',
  },
  recurrence: {
    id: 'recurrence',
    name: 'The Recurrence',
    element: 'Fire',
    description: 'Burn, and become. Loss is the only fuel that matters.',
    color: '#ef4444',
    virtue: 'overcoming',
    virtueLabel: 'Overcoming',
    bonus: 'Will-to-Power: losses multiply future payout',
  },
}

export const CULT_ORDER: CultId[] = ['driftless', 'leviathan', 'masonry', 'recurrence']

export const VIRTUE_ORDER: VirtueName[] = ['clarity', 'humility', 'endurance', 'overcoming']

/** Flat id→color map (Temple/HeroProfile shape). */
export const CULT_COLORS: Record<CultId, string> = {
  driftless: CULT_META.driftless.color,
  leviathan: CULT_META.leviathan.color,
  masonry: CULT_META.masonry.color,
  recurrence: CULT_META.recurrence.color,
}

/** Fallback for unknown/uninitiated cult ids (was '#666'/'#6b7280' literals). */
export const FALLBACK_CULT: CultMeta = {
  id: 'driftless',
  name: 'Uninitiated',
  element: '',
  description: 'Join a cult to unlock your powers.',
  color: COLORS.textMuted,
  virtue: 'clarity',
  virtueLabel: '',
  bonus: '',
}

/** Safe lookup — never undefined. */
export function getCult(id: string): CultMeta {
  return (CULT_META as Record<string, CultMeta>)[id] ?? FALLBACK_CULT
}
