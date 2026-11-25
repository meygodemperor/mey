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
import { useRelicStore } from "@/stores/relicStore"

const RARITY_LABELS: Record<string, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  mythic: "Mythic",
}

const RARITY_COLORS: Record<string, string> = {
  common: "text-[#9d9d9d] border-[#9d9d9d]/40",
  uncommon: "text-[#1eff00] border-[#1eff00]/40",
  rare: "text-[#0070dd] border-[#0070dd]/40",
  epic: "text-[#a335ee] border-[#a335ee]/40",
  mythic: "text-[#ff8000] border-[#ff8000]/40",
}

const TRIGGER_LABELS: Record<string, string> = {
  on_quest_start: "Quest Starts",
  on_quest_complete: "Quest Completes",
  on_quest_fail: "Quest Fails",
  on_combat_start: "Combat Starts",
  on_combat_end: "Combat Ends",
  on_turn_start: "Turn Starts",
  on_turn_end: "Turn Ends",
  on_wager_placed: "Wager Placed",
  on_wager_won: "Wager Won",
  on_wager_lost: "Wager Lost",
  on_fate_earned: "Fate Earned",
  on_market_buy: "Market Buy",
  on_hero_died: "Hero Dies",
  on_hero_survived: "Hero Survives",
  on_item_equipped: "Item Equipped",
  on_item_unequipped: "Item Unequipped",
  on_card_played: "Card Played",
  on_card_drawn: "Card Drawn",
  on_card_discarded: "Card Discarded",
  if_hp_below_X: "HP Below Threshold",
  if_no_cards_in_hand: "No Cards In Hand",
}

const OUTCOME_LABELS: Record<string, string> = {
  gain: "Gain",
  lose: "Lose",
  add: "Add",
  subtract: "Subtract",
  multiply: "Multiply",
  divide: "Divide",
  increase: "Increase",
  decrease: "Decrease",
  set: "Set",
  apply: "Apply",
  remove: "Remove",
  heal: "Heal",
  deal_damage: "Deal Damage",
  resurrect: "Resurrect",
  refund: "Refund",
  tax: "Tax",
  double: "Double",
  halve: "Halve",
  draw: "Draw",
  discard: "Discard",
  exhaust: "Exhaust",
  upgrade: "Upgrade",
}

export default function RelicDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { relics, deleteRelic } = useRelicStore()

  const relic = relics.find((r) => r.id === id)

  if (!relic) {
    return (
      <PageShell title="Relic Not Found">
        <div className="flex flex-col items-center gap-4 py-16">
          <p className="text-[#7a8680]">This relic does not exist.</p>
          <Button onClick={() => navigate("/relics")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Relics
          </Button>
        </div>
      </PageShell>
    )
  }

  function handleDelete() {
    if (!relic) return
    deleteRelic(relic.id)
    navigate("/relics")
  }

  return (
    <PageShell
      title={relic.name}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => navigate("/relics")}>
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
                <AlertDialogTitle>Delete Relic</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{relic.name}"? This action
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
        className="max-w-2xl space-y-6"
      >
        <Card
          className={cn(
            "overflow-hidden border-2",
            RARITY_COLORS[relic.rarity] ?? "border-[#1a3a24]",
          )}
        >
          <CardContent className="space-y-6 p-6">
            <div className="flex items-start gap-4">
              {relic.icon && (
                <img
                  src={relic.icon}
                  alt={relic.name}
                  className="h-14 w-14 rounded object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none"
                  }}
                />
              )}
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-heading text-3xl font-bold">
                      {relic.name}
                    </h2>
                    <p className="mt-1 text-[#7a8680]">{relic.description}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "capitalize",
                      RARITY_COLORS[relic.rarity],
                    )}
                  >
                    {RARITY_LABELS[relic.rarity] ?? relic.rarity}
                  </Badge>
                </div>
              </div>
            </div>

            <Separator className="bg-[#1a3a24]" />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Slot Type
                </span>
                <p className="mt-1">{relic.slotType}</p>
              </div>
              <div />
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Max Charges
                </span>
                <p className="mt-1 font-mono">{relic.maxCharges}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                  Recharge Rate
                </span>
                <p className="mt-1 font-mono">{relic.rechargeRate}</p>
              </div>
            </div>

            <Separator className="bg-[#1a3a24]" />

            <div className="space-y-4">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                Condition / Outcome Pairs ({relic.conditions.length})
              </span>
              {relic.conditions.length === 0 ? (
                <p className="text-sm text-[#7a8680]">No conditions defined.</p>
              ) : (
                <div className="space-y-2">
                  {relic.conditions.map((pair, i) => (
                    <Card
                      key={i}
                      className="border-l-4 border-l-[#22e06a] border-[#1a3a24] bg-[#0a1a10]"
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 text-sm">
                          <Badge
                            variant="outline"
                            className="border-cyan-500/40 bg-cyan-500/10 text-cyan-400"
                          >
                            {TRIGGER_LABELS[pair.trigger] ?? pair.trigger}
                          </Badge>
                          <span className="text-lg text-[#22e06a]">→</span>
                          <Badge
                            variant="outline"
                            className="border-purple-500/40 bg-purple-500/10 text-purple-400"
                          >
                            {OUTCOME_LABELS[pair.outcome] ?? pair.outcome}
                          </Badge>
                          <span className="font-mono text-[#22e06a]">
                            {pair.value}
                          </span>
                        </div>
                        <div className="mt-2 flex gap-4 text-xs text-[#7a8680]">
                          <span>
                            Cooldown:{" "}
                            <span className="font-mono text-[#e8ecea]">
                              {pair.cooldown}h
                            </span>
                          </span>
                          <span>
                            Duration:{" "}
                            <span className="text-[#e8ecea] capitalize">
                              {pair.duration}
                            </span>
                          </span>
                          <span>
                            Stacking:{" "}
                            <span className="text-[#e8ecea] capitalize">
                              {pair.stacking}
                            </span>
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {(relic.stackable || relic.stackGroup) && (
              <>
                <Separator className="bg-[#1a3a24]" />
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                      Stackable
                    </span>
                    <p className="mt-1">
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
                    </p>
                  </div>
                  {relic.stackable && (
                    <>
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                          Stack Limit
                        </span>
                        <p className="mt-1 font-mono">{relic.stackLimit}</p>
                      </div>
                      {relic.stackGroup && (
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-widest text-[#7a8680]">
                            Stack Group
                          </span>
                          <p className="mt-1">{relic.stackGroup}</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </PageShell>
  )
}
