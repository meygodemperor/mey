import { User, Globe, Trophy, Bitcoin, Building2, Landmark } from 'lucide-react'
import type { Category, HeroType } from './types'

/** Quest taxonomy — single source (was duplicated in Temple/QuestDetail).
 * Hexes stay literal: no theme tokens exist for categories (P0 lock). */
export const CATEGORY_COLORS: Record<Category, string> = {
  POLITICS: '#3b82f6', TECH: '#8b5cf6', CRYPTO: '#f59e0b', SPORTS: '#22c55e', CULTURE: '#ec4899',
  WORLD: '#dc2626', FINANCE: '#06b6d4', SCIENCE: '#6366f1', AI: '#d946ef', GAMING: '#84cc16', ENTERTAINMENT: '#f97316',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  POLITICS: 'Politics', TECH: 'Tech', CRYPTO: 'Crypto', SPORTS: 'Sports', CULTURE: 'Culture',
  WORLD: 'World', FINANCE: 'Finance', SCIENCE: 'Science', AI: 'AI', GAMING: 'Gaming', ENTERTAINMENT: 'Entertainment',
}

export const HERO_TYPE_LABELS: Record<HeroType, { label: string; icon: typeof User }> = {
  person: { label: 'People', icon: User },
  nation: { label: 'Nations', icon: Globe },
  sports_team: { label: 'Sports', icon: Trophy },
  crypto: { label: 'Crypto', icon: Bitcoin },
  corporation: { label: 'Corps', icon: Building2 },
  organization: { label: 'Orgs', icon: Landmark },
}
