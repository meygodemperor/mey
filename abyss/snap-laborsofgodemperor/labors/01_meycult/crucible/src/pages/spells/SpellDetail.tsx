import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowLeft, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useSpellStore } from "@/stores/spellStore"

const SUIT_LABELS: Record<string, string> = {
  mirrors: "Mirrors (Driftless)",
  pearls: "Pearls (Leviathan)",
  hammers: "Hammers (Masonry)",
  sparks: "Sparks (Recurrence)",
}

const CARD_TYPE_COLORS: Record<string, string> = {
  power: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  support: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  sustained: "bg-purple-500/20 text-purple-400 border-purple-500/30",
}

export default function SpellDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { spells, deleteSpell } = useSpellStore()

  const spell = spells.find((s) => s.id === id)

  if (!spell) {
    return (
      <PageShell title="Spell Not Found">
        <div className="flex flex-col items-center gap-4 py-16">
          <p className="text-[#7a8680]">This tarot card does not exist.</p>
          <Button onClick={() => navigate("/spells")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Spells
          </Button>
        </div>
      </PageShell>
    )
  }

  function handleDelete() {
    if (!spell) return
    deleteSpell(spell.id)
    navigate("/spells")
  }

  const isMajor = spell.arcanaType === "major"

  return (
    <PageShell
      title={spell.name}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => navigate("/spells")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to List
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Spell</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{spell.name}"? This action
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-[#e04a4a] hover:bg-[#e04a4a]/80"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl"
      >
        <Card
          className={cn(
            "overflow-hidden border-2",
            isMajor
              ? "border-yellow-600/30"
              : "border-[#22e06a]/20",
          )}
        >
          <div
            className={cn(
              "px-6 py-3 text-xs font-bold uppercase tracking-[0.2em]",
              isMajor
                ? "bg-yellow-500/10 text-yellow-400"
                : "bg-[#22e06a]/10 text-[#22e06a]",
            )}
          >
            {isMajor ? "✦ Major Arcana" : "◇ Minor Arcana"}
          </div>

          <CardContent className="space-y-6 p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-heading text-3xl font-bold">{spell.name}</h2>
                <p className="mt-1 text-[#7a8680]">{spell.description}</p>
              </div>
              <Badge
                variant="outline"
                className={cn("capitalize", CARD_TYPE_COLORS[spell.cardType])}
              >
                {spell.cardType}
              </Badge>
            </div>

            <Separator className="bg-[#1a3a24]" />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Virtue
                </span>
                <p className="mt-1 capitalize">{spell.virtue}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Suit
                </span>
                <p className="mt-1">
                  {spell.suit ? SUIT_LABELS[spell.suit] : "—"}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Tier
                </span>
                <p className="mt-1 font-mono">T{spell.tier}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Cost
                </span>
                <Badge
                  variant="outline"
                  className="mt-1 border-[#22e06a]/40 bg-[#22e06a]/10 font-mono text-[#22e06a]"
                >
                  {spell.cost}
                </Badge>
              </div>
            </div>

            <Separator className="bg-[#1a3a24]" />

            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                Effect
              </span>
              <pre className="mt-2 rounded bg-[#05120a] p-4 font-mono text-sm leading-relaxed text-[#e8ecea]">
                {JSON.stringify(spell.effect, null, 2)}
              </pre>
            </div>

            {spell.prerequisites.length > 0 && (
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Prerequisites
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {spell.prerequisites.map((p) => (
                    <Badge key={p} variant="outline" className="border-[#1a3a24]">
                      {p}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {spell.image && (
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Card Image
                </span>
                <img
                  src={spell.image}
                  alt={spell.name}
                  className="mt-2 max-h-64 rounded object-contain"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </PageShell>
  )
}
