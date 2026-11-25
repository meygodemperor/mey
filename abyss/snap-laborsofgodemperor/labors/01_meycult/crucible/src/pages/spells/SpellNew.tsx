import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowLeft, Save, CheckCircle, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSpellStore, type Spell } from "@/stores/spellStore"

const SUITS = ["mirrors", "pearls", "hammers", "sparks"] as const
const VIRTUES = ["clarity", "humility", "endurance", "overcoming"] as const
const CARD_TYPES = ["power", "support", "sustained"] as const

function isValidJson(str: string): boolean {
  try {
    JSON.parse(str)
    return true
  } catch {
    return false
  }
}

export default function SpellNew() {
  const navigate = useNavigate()
  const { addSpell } = useSpellStore()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [arcanaType, setArcanaType] = useState<"major" | "minor">("minor")
  const [suit, setSuit] = useState<string>("mirrors")
  const [virtue, setVirtue] = useState("clarity")
  const [tier, setTier] = useState("1")
  const [cardType, setCardType] = useState("power")
  const [cost, setCost] = useState("1")
  const [effectRaw, setEffectRaw] = useState("{}")
  const [prereqInput, setPrereqInput] = useState("")
  const [prerequisites, setPrerequisites] = useState<string[]>([])
  const [image, setImage] = useState("")

  const jsonValid = isValidJson(effectRaw)
  let parsedEffect: Record<string, unknown> = {}
  if (jsonValid) {
    try {
      parsedEffect = JSON.parse(effectRaw)
    } catch {
      parsedEffect = {}
    }
  }

  function addPrerequisite() {
    const trimmed = prereqInput.trim()
    if (trimmed && !prerequisites.includes(trimmed)) {
      setPrerequisites([...prerequisites, trimmed])
      setPrereqInput("")
    }
  }

  function removePrerequisite(p: string) {
    setPrerequisites(prerequisites.filter((x) => x !== p))
  }

  function handleSave() {
    if (!name.trim()) return
    const spell: Spell = {
      id: "",
      name: name.trim(),
      description,
      arcanaType,
      suit: arcanaType === "minor" ? (suit as Spell["suit"]) : null,
      virtue,
      tier: Number(tier),
      cardType: cardType as Spell["cardType"],
      cost: Number(cost),
      effect: parsedEffect,
      prerequisites,
      image: image || "",
      createdAt: new Date().toISOString(),
    }
    addSpell(spell)
    navigate("/spells")
  }

  return (
    <PageShell
      title="New Spell"
      description="Create a new tarot card"
      actions={
        <Button variant="ghost" onClick={() => navigate("/spells")}>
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
            placeholder="e.g. The Fool"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="desc">Description</Label>
          <textarea
            id="desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe this tarot card's meaning..."
            className="flex min-h-[80px] w-full resize-y rounded border border-[#1a3a24] bg-transparent px-3 py-2 text-sm text-[#e8ecea] placeholder:text-[#7a8680] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22e06a] focus-visible:ring-offset-0"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Arcana Type</Label>
            <Select
              value={arcanaType}
              onValueChange={(v) => setArcanaType(v as "major" | "minor")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="major">Major Arcana</SelectItem>
                <SelectItem value="minor">Minor Arcana</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {arcanaType === "minor" && (
            <div className="space-y-2">
              <Label>Suit</Label>
              <Select value={suit} onValueChange={setSuit}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUITS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Virtue</Label>
            <Select value={virtue} onValueChange={setVirtue}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VIRTUES.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Tier</Label>
            <Select value={tier} onValueChange={setTier}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Tier 1</SelectItem>
                <SelectItem value="2">Tier 2</SelectItem>
                <SelectItem value="3">Tier 3</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Card Type</Label>
            <Select value={cardType} onValueChange={setCardType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARD_TYPES.map((ct) => (
                  <SelectItem key={ct} value={ct}>
                    {ct.charAt(0).toUpperCase() + ct.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Cost</Label>
            <Input
              type="number"
              min={0}
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            Effect (JSON)
            {effectRaw ? (
              jsonValid ? (
                <CheckCircle className="h-4 w-4 text-[#22e06a]" />
              ) : (
                <XCircle className="h-4 w-4 text-[#e04a4a]" />
              )
            ) : null}
          </Label>
          <textarea
            rows={6}
            value={effectRaw}
            onChange={(e) => setEffectRaw(e.target.value)}
            placeholder='{"type": "draw", "amount": 2}'
            className={cn(
              "flex min-h-[120px] w-full resize-y rounded border border-[#1a3a24] bg-transparent px-3 py-2 font-mono text-sm text-[#e8ecea] placeholder:text-[#7a8680] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22e06a] focus-visible:ring-offset-0",
              effectRaw && !jsonValid && "border-[#e04a4a] focus-visible:ring-[#e04a4a]",
            )}
          />
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                jsonValid
                  ? "border-[#22e06a]/40 bg-[#22e06a]/10 text-[#22e06a]"
                  : "border-[#e04a4a]/40 bg-[#e04a4a]/10 text-[#e04a4a]",
              )}
            >
              {jsonValid ? "Valid JSON" : "Invalid JSON"}
            </Badge>
            <span className="text-xs text-[#7a8680]">
              Effect will be parsed when saved
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Prerequisites</Label>
          <div className="flex gap-2">
            <Input
              value={prereqInput}
              onChange={(e) => setPrereqInput(e.target.value)}
              placeholder="Type a prerequisite and press Add"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  addPrerequisite()
                }
              }}
            />
            <Button type="button" variant="outline" onClick={addPrerequisite}>
              Add
            </Button>
          </div>
          {prerequisites.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {prerequisites.map((p) => (
                <Badge
                  key={p}
                  variant="outline"
                  className="cursor-pointer border-[#1a3a24] hover:border-[#e04a4a]/50 hover:text-[#e04a4a]"
                  onClick={() => removePrerequisite(p)}
                >
                  {p} ×
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>Image URL</Label>
          <Input
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={() => navigate("/spells")}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name.trim() || !jsonValid}>
            <Save className="mr-2 h-4 w-4" />
            Save Spell
          </Button>
        </div>
      </motion.div>
    </PageShell>
  )
}
