import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowLeft, Save } from "lucide-react"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ConditionOutcomePairs } from "@/components/builders/ConditionOutcomePairs"
import { useRelicStore, type Relic, type ConditionOutcomePair } from "@/stores/relicStore"

const RARITIES = ["common", "uncommon", "rare", "epic", "mythic"] as const

export default function RelicNew() {
  const navigate = useNavigate()
  const { addRelic } = useRelicStore()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [icon, setIcon] = useState("")
  const [rarity, setRarity] = useState("common")
  const [slotType, setSlotType] = useState("relic")
  const [maxCharges, setMaxCharges] = useState("3")
  const [rechargeRate, setRechargeRate] = useState("1")
  const [conditions, setConditions] = useState<ConditionOutcomePair[]>([])
  const [stackable, setStackable] = useState(false)
  const [stackLimit, setStackLimit] = useState("1")
  const [stackGroup, setStackGroup] = useState("")

  function handleSave() {
    if (!name.trim()) return
    const relic: Relic = {
      id: "",
      name: name.trim(),
      description,
      icon,
      rarity,
      slotType,
      maxCharges: Number(maxCharges),
      rechargeRate: Number(rechargeRate),
      conditions,
      stackable,
      stackLimit: stackable ? Number(stackLimit) : 1,
      stackGroup: stackable ? stackGroup : "",
      onChainTokenId: "",
      createdAt: new Date().toISOString(),
    }
    addRelic(relic)
    navigate("/relics")
  }

  return (
    <PageShell
      title="New Relic"
      description="Create a new relic item"
      actions={
        <Button variant="ghost" onClick={() => navigate("/relics")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      }
    >
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        className="max-w-2xl space-y-6"
      >
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ember Shard"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="desc">Description</Label>
          <textarea
            id="desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe this relic..."
            className="flex min-h-[80px] w-full resize-y rounded border border-[#1a3a24] bg-transparent px-3 py-2 text-sm text-[#e8ecea] placeholder:text-[#7a8680] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22e06a] focus-visible:ring-offset-0"
          />
        </div>

        <div className="space-y-2">
          <Label>Icon URL</Label>
          <Input
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="https://..."
          />
          {icon && (
            <div className="mt-2 flex items-center gap-2">
              <img
                src={icon}
                alt="Icon preview"
                className="h-10 w-10 rounded object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none"
                }}
              />
              <span className="text-xs text-[#7a8680]">Preview</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Rarity</Label>
            <Select value={rarity} onValueChange={setRarity}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RARITIES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Slot Type</Label>
            <Input
              value={slotType}
              onChange={(e) => setSlotType(e.target.value)}
              placeholder="e.g. relic, accessory"
            />
          </div>

          <div className="space-y-2">
            <Label>Max Charges</Label>
            <Input
              type="number"
              min={0}
              value={maxCharges}
              onChange={(e) => setMaxCharges(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Recharge Rate</Label>
            <Input
              type="number"
              min={0}
              step={0.1}
              value={rechargeRate}
              onChange={(e) => setRechargeRate(e.target.value)}
            />
          </div>
        </div>

        <Separator className="bg-[#1a3a24]" />

        <div className="space-y-4">
          <ConditionOutcomePairs
            value={conditions}
            onChange={(pairs) =>
              setConditions(pairs as ConditionOutcomePair[])
            }
            maxPairs={8}
          />
        </div>

        <Separator className="bg-[#1a3a24]" />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Stackable</Label>
              <p className="text-xs text-[#7a8680]">
                Allow multiple copies of this relic to stack
              </p>
            </div>
            <Switch checked={stackable} onCheckedChange={setStackable} />
          </div>

          {stackable && (
            <div className="grid grid-cols-2 gap-4 pl-4">
              <div className="space-y-2">
                <Label>Stack Limit</Label>
                <Input
                  type="number"
                  min={1}
                  value={stackLimit}
                  onChange={(e) => setStackLimit(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Stack Group</Label>
                <Input
                  value={stackGroup}
                  onChange={(e) => setStackGroup(e.target.value)}
                  placeholder="e.g. ember_shard"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={() => navigate("/relics")}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name.trim()}>
            <Save className="mr-2 h-4 w-4" />
            Save Relic
          </Button>
        </div>
      </motion.div>
    </PageShell>
  )
}
