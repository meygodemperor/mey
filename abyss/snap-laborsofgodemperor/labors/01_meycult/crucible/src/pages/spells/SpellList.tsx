import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useSpellStore } from "@/stores/spellStore"

const ARCANAS = ["major", "minor"] as const
const SUITS = ["mirrors", "pearls", "hammers", "sparks"] as const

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

export default function SpellList() {
  const navigate = useNavigate()
  const { spells, loading } = useSpellStore()
  const [arcanaFilter, setArcanaFilter] = useState<string>("all")
  const [suitFilter, setSuitFilter] = useState<string>("all")

  const filtered = useMemo(() => {
    return spells.filter((s) => {
      if (arcanaFilter !== "all" && s.arcanaType !== arcanaFilter) return false
      if (suitFilter !== "all" && s.suit !== suitFilter) return false
      return true
    })
  }, [spells, arcanaFilter, suitFilter])

  return (
    <PageShell
      title="Spells (Tarot Cards)"
      description="Manage the tarot deck — Major and Minor Arcana"
      actions={
        <Button onClick={() => navigate("/spells/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Spell
        </Button>
      }
      isLoading={loading}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-40">
            <Select value={arcanaFilter} onValueChange={setArcanaFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Arcana Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Arcana</SelectItem>
                {ARCANAS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a === "major" ? "Major Arcana" : "Minor Arcana"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-48">
            <Select
              value={suitFilter}
              onValueChange={setSuitFilter}
              disabled={arcanaFilter === "major"}
            >
              <SelectTrigger>
                <SelectValue placeholder="Suit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Suits</SelectItem>
                {SUITS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {SUIT_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="rounded border border-[#1a3a24]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Arcana Type</TableHead>
                <TableHead>Suit</TableHead>
                <TableHead>Virtue</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Card Type</TableHead>
                <TableHead className="text-right">Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-12 text-center text-sm text-[#7a8680]"
                  >
                    No spells found. Create your first tarot card.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((spell) => (
                  <TableRow
                    key={spell.id}
                    className="cursor-pointer transition-colors hover:bg-[#0f2218]"
                    onClick={() => navigate(`/spells/${spell.id}`)}
                  >
                    <TableCell className="font-medium">{spell.name}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          spell.arcanaType === "major"
                            ? "border-yellow-600/40 bg-yellow-500/10 text-yellow-400"
                            : "border-[#22e06a]/40 bg-[#22e06a]/10 text-[#22e06a]",
                        )}
                      >
                        {spell.arcanaType === "major" ? "Major" : "Minor"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[#7a8680] text-sm">
                      {spell.suit ? SUIT_LABELS[spell.suit] : "—"}
                    </TableCell>
                    <TableCell className="capitalize">{spell.virtue}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-[#1a3a24] font-mono">
                        T{spell.tier}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("capitalize", CARD_TYPE_COLORS[spell.cardType])}
                      >
                        {spell.cardType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-[#22e06a]">
                      {spell.cost}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>
    </PageShell>
  )
}
