/** Shared Cult game types. App re-exports these from @/types (compat) —
 * the game-specific remainder (Quest, Hero, Player, Wager, …) stays app-owned
 * until a second brand needs it. */

export type VirtueName = 'clarity' | 'humility' | 'endurance' | 'overcoming'

export type Virtues = Record<VirtueName, number>

export type VirtueXP = Record<VirtueName, number>

export type VirtueTierLevel = 0 | 1 | 2 | 3

export type VirtueTierLabel = 'shifting' | 'refined' | 'uncommon' | 'rare' | 'mythic'

export type CultId = 'driftless' | 'leviathan' | 'masonry' | 'recurrence'

export type Category = 'POLITICS' | 'TECH' | 'CRYPTO' | 'SPORTS' | 'CULTURE' | 'WORLD' | 'FINANCE' | 'SCIENCE' | 'AI' | 'GAMING' | 'ENTERTAINMENT'

export type HeroType = 'person' | 'nation' | 'sports_team' | 'crypto' | 'corporation' | 'organization'

export type PredictionResult = 'PENDING' | 'WON' | 'LOST'

export type Rarity = 'common' | 'uncommon' | 'rare' | 'mythic'

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum'

export type BadgeCategory = 'VIRTUE' | 'LOYALTY' | 'COLLECTION' | 'MARKET'
