"use client"

import { useCallback } from "react"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { motion } from "framer-motion"

interface EffectValue {
  trigger: string
  action: string
  target: string
  value: number
  condition?: string
}

interface EffectGrammarProps {
  value: EffectValue
  onChange: (effect: EffectValue) => void
  triggers?: string[]
  actions?: string[]
  targets?: string[]
}

const DEFAULT_TRIGGERS = [
  "on_quest_start",
  "on_quest_complete",
  "on_quest_fail",
  "on_combat_start",
  "on_combat_end",
  "on_turn_start",
  "on_turn_end",
  "on_wager_placed",
  "on_wager_won",
  "on_wager_lost",
  "on_fate_earned",
  "on_market_buy",
  "on_hero_died",
  "on_hero_survived",
  "on_item_equipped",
  "on_item_unequipped",
  "on_card_played",
  "on_card_drawn",
  "on_card_discarded",
  "if_hp_below_X",
  "if_no_cards_in_hand",
  "on_cult_decree",
  "on_ascension",
  "on_sacrifice",
]

const DEFAULT_ACTIONS = [
  "gain",
  "lose",
  "add",
  "subtract",
  "multiply",
  "divide",
  "increase",
  "decrease",
  "set",
  "apply",
  "remove",
  "heal",
  "deal_damage",
  "resurrect",
  "refund",
  "tax",
  "double",
  "halve",
  "draw",
  "discard",
  "exhaust",
  "upgrade",
]

const DEFAULT_TARGETS = [
  "hp",
  "max_hp",
  "block",
  "energy",
  "strength",
  "dexterity",
  "clarity",
  "humility",
  "endurance",
  "overcoming",
  "card_draw",
  "card_cost",
  "damage_dealt",
  "damage_taken",
  "fate",
  "gold",
  "tax_rate",
  "earnings_mult",
  "wager_mult",
  "quest_difficulty",
  "loot_quality",
  "shop_discount",
  "hero_life_status",
  "vote_weight",
  "wager_pool",
  "sacrifice_penalty",
  "oracle_insight",
  "market_price",
  "serenity",
  "grace",
  "will",
  "conclave_influence",
  "boon_slots",
  "bane_slots",
  "decay_rate",
  "quest_reward_mult",
  "token_yield",
  "sacrifice_tax",
  "hero_power",
  "cult_rank_progress",
]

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
  on_cult_decree: "Cult Decree Passes",
  on_ascension: "Player Ascends",
  on_sacrifice: "Sacrifice Made",
}

const ACTION_LABELS: Record<string, string> = {
  gain: "Gain",
  lose: "Lose",
  add: "Add",
  subtract: "Subtract",
  multiply: "Multiply By",
  divide: "Divide By",
  increase: "Increase",
  decrease: "Decrease",
  set: "Set To",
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

const TARGET_LABELS: Record<string, string> = {
  hp: "HP",
  max_hp: "Max HP",
  block: "Block",
  energy: "Energy",
  strength: "Strength",
  dexterity: "Dexterity",
  clarity: "Clarity",
  humility: "Humility",
  endurance: "Endurance",
  overcoming: "Overcoming",
  card_draw: "Card Draw",
  card_cost: "Card Cost",
  damage_dealt: "Damage Dealt",
  damage_taken: "Damage Taken",
  fate: "Fate",
  gold: "Gold",
  tax_rate: "Tax Rate",
  earnings_mult: "Earnings Multiplier",
  wager_mult: "Wager Multiplier",
  quest_difficulty: "Quest Difficulty",
  loot_quality: "Loot Quality",
  shop_discount: "Shop Discount",
  hero_life_status: "Hero Life Status",
  vote_weight: "Vote Weight",
  wager_pool: "Wager Pool",
  sacrifice_penalty: "Sacrifice Penalty",
  oracle_insight: "Oracle Insight",
  market_price: "Market Price",
  serenity: "Serenity",
  grace: "Grace",
  will: "Will",
  conclave_influence: "Conclave Influence",
  boon_slots: "Boon Slots",
  bane_slots: "Bane Slots",
  decay_rate: "Decay Rate",
  quest_reward_mult: "Quest Reward Multiplier",
  token_yield: "Token Yield",
  sacrifice_tax: "Sacrifice Tax",
  hero_power: "Hero Power",
  cult_rank_progress: "Cult Rank Progress",
}

function segmentClass(base: string) {
  return cn(
    "rounded px-1.5 py-0.5 font-mono text-sm font-semibold",
    base === "trigger" && "bg-[#22e06a]/20 text-[#22e06a]",
    base === "action" && "bg-[#6effa0]/20 text-[#6effa0]",
    base === "target" && "bg-[#b8ff33]/20 text-[#b8ff33]",
    base === "value" && "bg-[#22e06a]/10 text-[#e8ecea]",
    base === "condition" && "bg-[#e04a4a]/20 text-[#e04a4a]",
  )
}

export function EffectGrammar({
  value,
  onChange,
  triggers,
  actions,
  targets,
}: EffectGrammarProps) {
  const triggerList = triggers ?? DEFAULT_TRIGGERS
  const actionList = actions ?? DEFAULT_ACTIONS
  const targetList = targets ?? DEFAULT_TARGETS

  const update = useCallback(
    (patch: Partial<EffectValue>) => {
      onChange({ ...value, ...patch })
    },
    [value, onChange],
  )

  const sentenceParts: Array<{ key: string; text: string; type: string }> = [
    { key: "when", text: "When", type: "keyword" },
    {
      key: "trigger",
      text: TRIGGER_LABELS[value.trigger] ?? value.trigger,
      type: "trigger",
    },
    { key: "then", text: "then", type: "keyword" },
    {
      key: "action",
      text: ACTION_LABELS[value.action] ?? value.action,
      type: "action",
    },
    {
      key: "target",
      text: TARGET_LABELS[value.target] ?? value.target,
      type: "target",
    },
    { key: "by", text: "by", type: "keyword" },
    { key: "value", text: String(value.value ?? 0), type: "value" },
  ]

  if (value.condition) {
    sentenceParts.push(
      { key: "if", text: "if", type: "keyword" },
      { key: "condition", text: value.condition, type: "condition" },
    )
  }

  return (
    <Card className="border-[#1a3a24]">
      <CardHeader className="pb-3">
        <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
          Effect Grammar
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <motion.div
          layout
          className="rounded border border-[#22e06a]/20 bg-[#22e06a]/5 p-3 font-heading text-base tracking-wide"
        >
          {sentenceParts.map((part) =>
            part.type === "keyword" ? (
              <span key={part.key} className="mx-1 text-[#7a8680]">
                {part.text}
              </span>
            ) : (
              <span key={part.key} className={segmentClass(part.type)}>
                {part.text}
              </span>
            ),
          )}
        </motion.div>

        <div className="grid grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <label className="ui-label text-[#7a8680]">Trigger</label>
            <Select
              value={value.trigger}
              onValueChange={(v) => update({ trigger: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select trigger" />
              </SelectTrigger>
              <SelectContent>
                {triggerList.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TRIGGER_LABELS[t] ?? t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="ui-label text-[#7a8680]">Action</label>
            <Select
              value={value.action}
              onValueChange={(v) => update({ action: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select action" />
              </SelectTrigger>
              <SelectContent>
                {actionList.map((a) => (
                  <SelectItem key={a} value={a}>
                    {ACTION_LABELS[a] ?? a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="ui-label text-[#7a8680]">Target</label>
            <Select
              value={value.target}
              onValueChange={(v) => update({ target: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select target" />
              </SelectTrigger>
              <SelectContent>
                {targetList.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TARGET_LABELS[t] ?? t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="ui-label text-[#7a8680]">Value</label>
            <Input
              type="number"
              value={value.value}
              onChange={(e) => update({ value: Number(e.target.value) })}
              className="font-mono"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="ui-label text-[#7a8680]">
            Condition{" "}
            <span className="text-[#7a8680]/50">(optional)</span>
          </label>
          <Input
            value={value.condition ?? ""}
            onChange={(e) =>
              update({
                condition: e.target.value || undefined,
              })
            }
            placeholder="e.g. hp < 10"
            className="font-mono text-sm"
          />
        </div>
      </CardContent>
    </Card>
  )
}
