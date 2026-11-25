"use client"

import { useCallback, useMemo } from "react"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Plus, X } from "lucide-react"

interface Pair {
  trigger: string
  outcome: string
  value: number
  cooldown: number
  duration: string
  stacking: string
}

interface ConditionOutcomePairsProps {
  value: Pair[]
  onChange: (pairs: Pair[]) => void
  maxPairs?: number
}

const TRIGGER_OPTIONS = [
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
]

const OUTCOME_OPTIONS = [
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

const DURATION_OPTIONS = [
  { value: "permanent", label: "Permanent" },
  { value: "temporary", label: "Temporary" },
  { value: "quest", label: "Quest" },
  { value: "combat", label: "Combat" },
]

const STACKING_OPTIONS = [
  { value: "none", label: "None" },
  { value: "additive", label: "Additive" },
  { value: "multiplicative", label: "Multiplicative" },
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

const EMPTY_PAIR: Pair = {
  trigger: "",
  outcome: "",
  value: 0,
  cooldown: 0,
  duration: "permanent",
  stacking: "none",
}

function SortablePairCard({
  pair,
  index,
  onChange,
  onRemove,
}: {
  pair: Pair
  index: number
  onChange: (index: number, patch: Partial<Pair>) => void
  onRemove: (index: number) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `pair-${index}` })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const update = useCallback(
    (patch: Partial<Pair>) => onChange(index, patch),
    [index, onChange],
  )

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded border-l-4 border-[#22e06a] bg-[#0a1a10] p-3 transition-all",
        isDragging && "shadow-lg",
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          className="mt-2 cursor-grab touch-none text-[#7a8680] hover:text-[#22e06a] active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-[1fr_auto_1fr_80px] items-end gap-2">
            <div className="space-y-1">
              <label className="ui-label text-[#7a8680]">Trigger</label>
              <Select
                value={pair.trigger}
                onValueChange={(v) => update({ trigger: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Trigger" />
                </SelectTrigger>
                <SelectContent>
                  {TRIGGER_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TRIGGER_LABELS[t] ?? t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex h-9 items-center pb-1">
              <span className="text-lg text-[#22e06a]">→</span>
            </div>

            <div className="space-y-1">
              <label className="ui-label text-[#7a8680]">Outcome</label>
              <Select
                value={pair.outcome}
                onValueChange={(v) => update({ outcome: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Outcome" />
                </SelectTrigger>
                <SelectContent>
                  {OUTCOME_OPTIONS.map((o) => (
                    <SelectItem key={o} value={o}>
                      {OUTCOME_LABELS[o] ?? o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="ui-label text-[#7a8680]">Value</label>
              <Input
                type="number"
                value={pair.value}
                onChange={(e) =>
                  update({ value: Number(e.target.value) })
                }
                className="h-9 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="ui-label text-[#7a8680]">Cooldown (hrs)</label>
              <Input
                type="number"
                value={pair.cooldown}
                onChange={(e) =>
                  update({ cooldown: Number(e.target.value) })
                }
                className="h-9 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="ui-label text-[#7a8680]">Duration</label>
              <Select
                value={pair.duration}
                onValueChange={(v) => update({ duration: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATION_OPTIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="ui-label text-[#7a8680]">Stacking</label>
              <Select
                value={pair.stacking}
                onValueChange={(v) => update({ stacking: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STACKING_OPTIONS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(index)}
          className="mt-2 rounded p-1 text-[#7a8680] hover:bg-[#e04a4a]/20 hover:text-[#e04a4a]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function ConditionOutcomePairs({
  value,
  onChange,
  maxPairs = 4,
}: ConditionOutcomePairsProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const sortedIds = useMemo(
    () => value.map((_, i) => `pair-${i}`),
    [value],
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      if (!over || active.id === over.id) return

      const oldIndex = sortedIds.indexOf(active.id as string)
      const newIndex = sortedIds.indexOf(over.id as string)
      if (oldIndex === -1 || newIndex === -1) return

      const updated = [...value]
      const [moved] = updated.splice(oldIndex, 1)
      updated.splice(newIndex, 0, moved)
      onChange(updated)
    },
    [value, onChange, sortedIds],
  )

  const updatePair = useCallback(
    (index: number, patch: Partial<Pair>) => {
      const updated = value.map((p, i) =>
        i === index ? { ...p, ...patch } : p,
      )
      onChange(updated)
    },
    [value, onChange],
  )

  const removePair = useCallback(
    (index: number) => {
      onChange(value.filter((_, i) => i !== index))
    },
    [value, onChange],
  )

  const addPair = useCallback(() => {
    if (value.length >= maxPairs) return
    onChange([...value, { ...EMPTY_PAIR }])
  }, [value, onChange, maxPairs])

  return (
    <Card className="border-[#1a3a24]">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
          Condition / Outcome Pairs
        </CardTitle>
        <span className="font-mono text-xs text-[#7a8680]">
          {value.length}/{maxPairs}
        </span>
      </CardHeader>
      <CardContent className="space-y-3">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sortedIds}
            strategy={verticalListSortingStrategy}
          >
            {value.map((pair, i) => (
              <SortablePairCard
                key={`pair-${i}`}
                pair={pair}
                index={i}
                onChange={updatePair}
                onRemove={removePair}
              />
            ))}
          </SortableContext>
        </DndContext>

        {value.length < maxPairs && (
          <Button
            variant="outline"
            size="sm"
            onClick={addPair}
            className="w-full border-dashed border-[#1a3a24] text-[#7a8680] hover:border-[#22e06a]/50 hover:text-[#22e06a]"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Pair
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
