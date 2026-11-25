import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useSpellStore } from "@/stores/spellStore"

const MAJOR_ARCANA = [
  "The Fool", "The Magician", "The High Priestess", "The Empress",
  "The Emperor", "The Hierophant", "The Lovers", "The Chariot",
  "Strength", "The Hermit", "Wheel of Fortune", "Justice",
  "The Hanged Man", "Death", "Temperance", "The Devil",
  "The Tower", "The Star", "The Moon", "The Sun",
  "Judgement", "The World",
]

const SUITS: { name: string; label: string; border: string; accent: string }[] = [
  { name: "mirrors", label: "Mirrors (Driftless)", border: "border-cyan-500/40", accent: "bg-cyan-500/10 text-cyan-400" },
  { name: "pearls", label: "Pearls (Leviathan)", border: "border-blue-400/40", accent: "bg-blue-400/10 text-blue-400" },
  { name: "hammers", label: "Hammers (Masonry)", border: "border-amber-500/40", accent: "bg-amber-500/10 text-amber-400" },
  { name: "sparks", label: "Sparks (Recurrence)", border: "border-red-500/40", accent: "bg-red-500/10 text-red-400" },
]

const MINOR_RANKS = [
  "Ace", "Two", "Three", "Four", "Five", "Six", "Seven",
  "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King",
]

function minorCardName(rank: string, suit: string): string {
  return `${rank} of ${suit.charAt(0).toUpperCase() + suit.slice(1)}`
}

export default function SpellCategories() {
  const navigate = useNavigate()
  const { spells } = useSpellStore()

  const spellNameSet = new Set(spells.map((s) => s.name.toLowerCase()))

  function hasSpell(name: string): boolean {
    return spellNameSet.has(name.toLowerCase())
  }

  return (
    <PageShell
      title="Arcana Categories"
      description="The complete tarot deck — 22 Major Arcana and 56 Minor Arcana"
    >
      <ScrollArea className="h-full">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-10 pb-8"
        >
          <section>
            <h2 className="mb-4 font-heading text-xl font-bold tracking-wide text-yellow-400">
              ✦ Major Arcana
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {MAJOR_ARCANA.map((name) => {
                const exists = hasSpell(name)
                return (
                  <Card
                    key={name}
                    className={cn(
                      "cursor-pointer border transition-all duration-200 hover:scale-[1.02]",
                      exists
                        ? "border-yellow-600/40 bg-yellow-500/5 shadow-[0_0_12px_rgba(234,179,8,0.08)]"
                        : "border-[#1a3a24] opacity-50",
                    )}
                    onClick={() => {
                      if (exists) {
                        const spell = spells.find(
                          (s) => s.name.toLowerCase() === name.toLowerCase(),
                        )
                        if (spell) navigate(`/spells/${spell.id}`)
                      }
                    }}
                  >
                    <CardContent className="p-3 text-center">
                      <span
                        className={cn(
                          "text-sm font-medium",
                          exists ? "text-yellow-300" : "text-[#7a8680]",
                        )}
                      >
                        {name}
                      </span>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-4 font-heading text-xl font-bold tracking-wide text-[#22e06a]">
              ◇ Minor Arcana
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SUITS.map((suit) => (
                <div key={suit.name}>
                  <h3
                    className={cn(
                      "mb-3 rounded px-3 py-1.5 text-xs font-bold uppercase tracking-[0.15em]",
                      suit.accent,
                    )}
                  >
                    {suit.label}
                  </h3>
                  <div className="space-y-1.5">
                    {MINOR_RANKS.map((rank) => {
                      const cardName = minorCardName(rank, suit.name)
                      const exists = hasSpell(cardName)
                      return (
                        <Card
                          key={cardName}
                          className={cn(
                            "cursor-pointer border transition-all duration-200 hover:scale-[1.01]",
                            exists
                              ? suit.border + " shadow-[0_0_8px_rgba(34,224,106,0.06)]"
                              : "border-[#1a3a24] opacity-40",
                          )}
                          onClick={() => {
                            if (exists) {
                              const spell = spells.find(
                                (s) =>
                                  s.name.toLowerCase() === cardName.toLowerCase(),
                              )
                              if (spell) navigate(`/spells/${spell.id}`)
                            }
                          }}
                        >
                          <CardContent className="p-2 text-center">
                            <span
                              className={cn(
                                "text-xs",
                                exists ? "text-[#e8ecea]" : "text-[#7a8680]",
                              )}
                            >
                              {rank}
                            </span>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </motion.div>
      </ScrollArea>
    </PageShell>
  )
}
