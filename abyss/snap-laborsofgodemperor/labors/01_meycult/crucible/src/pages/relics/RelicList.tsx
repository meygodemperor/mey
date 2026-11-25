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
import { useRelicStore } from "@/stores/relicStore"

const RARITIES = ["common", "uncommon", "rare", "epic", "mythic"] as const

const RARITY_LABELS: Record<string, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  mythic: "Mythic",
}

const RARITY_COLORS: Record<string, string> = {
  common: "text-[#9d9d9d] border-[#9d9d9d]/40 bg-[#9d9d9d]/10",
  uncommon: "text-[#1eff00] border-[#1eff00]/40 bg-[#1eff00]/10",
  rare: "text-[#0070dd] border-[#0070dd]/40 bg-[#0070dd]/10",
  epic: "text-[#a335ee] border-[#a335ee]/40 bg-[#a335ee]/10",
  mythic: "text-[#ff8000] border-[#ff8000]/40 bg-[#ff8000]/10",
}

export default function RelicList() {
  const navigate = useNavigate()
  const { relics, loading } = useRelicStore()
  const [rarityFilter, setRarityFilter] = useState<string>("all")

  const filtered = useMemo(() => {
    if (rarityFilter === "all") return relics
    return relics.filter((r) => r.rarity === rarityFilter)
  }, [relics, rarityFilter])

  return (
    <PageShell
      title="Relics"
      description="Manage relic items with condition/outcome effect pairs"
      actions={
        <Button onClick={() => navigate("/relics/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Relic
        </Button>
      }
      isLoading={loading}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="w-40">
          <Select value={rarityFilter} onValueChange={setRarityFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Rarity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rarities</SelectItem>
              {RARITIES.map((r) => (
                <SelectItem key={r} value={r}>
                  {RARITY_LABELS[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded border border-[#1a3a24]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Rarity</TableHead>
                <TableHead>Slot Type</TableHead>
                <TableHead>Max Charges</TableHead>
                <TableHead>Recharge Rate</TableHead>
                <TableHead>Stackable</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-sm text-[#7a8680]"
                  >
                    No relics found. Create your first relic.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((relic) => (
                  <TableRow
                    key={relic.id}
                    className="cursor-pointer transition-colors hover:bg-[#0f2218]"
                    onClick={() => navigate(`/relics/${relic.id}`)}
                  >
                    <TableCell className="font-medium">{relic.name}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("capitalize", RARITY_COLORS[relic.rarity])}
                      >
                        {RARITY_LABELS[relic.rarity] ?? relic.rarity}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-[#7a8680]">
                      {relic.slotType}
                    </TableCell>
                    <TableCell className="font-mono">{relic.maxCharges}</TableCell>
                    <TableCell className="font-mono">{relic.rechargeRate}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          relic.stackable
                            ? "border-[#22e06a]/40 bg-[#22e06a]/10 text-[#22e06a]"
                            : "border-[#7a8680]/40 bg-[#7a8680]/10 text-[#7a8680]"
                        }
                      >
                        {relic.stackable ? "Yes" : "No"}
                      </Badge>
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
