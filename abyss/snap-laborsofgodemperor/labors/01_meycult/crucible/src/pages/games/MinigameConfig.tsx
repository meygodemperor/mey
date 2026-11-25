"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useGameStore, type Minigame } from "@/stores/gameStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"

export default function MinigameConfig() {
  const { slug, mid } = useParams()
  const navigate = useNavigate()
  const { games, updateMinigame } = useGameStore()

  const game = games.find((g) => g.slug === slug)
  const minigame = game?.minigames.find((m) => m.id === mid)

  const [name, setName] = useState("")
  const [type, setType] = useState<Minigame["type"]>("pve")
  const [minPlayers, setMinPlayers] = useState(1)
  const [maxPlayers, setMaxPlayers] = useState(4)
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(120)
  const [entryCost, setEntryCost] = useState(0)
  const [cooldownHours, setCooldownHours] = useState(0)
  const [status, setStatus] = useState("draft")
  const [difficultyCurve, setDifficultyCurve] = useState<number[]>([1, 2, 3, 4, 5])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (minigame) {
      setName(minigame.name)
      setType(minigame.type)
      setMinPlayers(minigame.minPlayers)
      setMaxPlayers(minigame.maxPlayers)
      setTimeLimitSeconds(minigame.timeLimitSeconds)
      setEntryCost(minigame.entryCost)
      setCooldownHours(minigame.cooldownHours)
      setStatus(minigame.status)
      setDifficultyCurve(
        minigame.difficultyCurve.length > 0
          ? minigame.difficultyCurve
          : [1, 2, 3, 4, 5],
      )
    }
  }, [minigame])

  if (!game || !minigame) {
    return (
      <PageShell title="Minigame Not Found">
        <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
          <p className="text-sm">Could not find that minigame</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 border-[#1a3a24]"
            onClick={() => navigate(`/games/${slug}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </PageShell>
    )
  }

  function addCurvePoint() {
    setDifficultyCurve((prev) => [...prev, prev[prev.length - 1] + 1])
  }

  function updateCurvePoint(index: number, value: number) {
    setDifficultyCurve((prev) =>
      prev.map((v, i) => (i === index ? value : v)),
    )
  }

  function removeCurvePoint(index: number) {
    if (difficultyCurve.length <= 1) return
    setDifficultyCurve((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    updateMinigame(slug!, mid!, {
      name: name.trim(),
      type,
      minPlayers,
      maxPlayers,
      timeLimitSeconds,
      entryCost,
      cooldownHours,
      status,
      difficultyCurve,
    })
    await new Promise((r) => setTimeout(r, 100))
    setSaving(false)
    navigate(`/games/${slug}`)
  }

  return (
    <PageShell
      title="Minigame Configuration"
      description={`Editing: ${minigame.name}`}
      actions={
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate(`/games/${slug}`)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto grid max-w-2xl grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
          <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
            General
          </h3>

          <div className="space-y-2">
            <Label htmlFor="mg-name">Name</Label>
            <Input
              id="mg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border-[#1a3a24] bg-[#05120a]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mg-type">Type</Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as Minigame["type"])}
            >
              <SelectTrigger
                id="mg-type"
                className="border-[#1a3a24] bg-[#05120a]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-[#1a3a24] bg-[#0a1a10]">
                {["pve", "pvp", "coop", "competitive"].map((t) => (
                  <SelectItem
                    key={t}
                    value={t}
                    className="capitalize text-[#e8ecea] focus:bg-[#22e06a]/10"
                  >
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="mg-status">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger
                id="mg-status"
                className="border-[#1a3a24] bg-[#05120a]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-[#1a3a24] bg-[#0a1a10]">
                {["active", "inactive", "draft"].map((s) => (
                  <SelectItem
                    key={s}
                    value={s}
                    className="capitalize text-[#e8ecea] focus:bg-[#22e06a]/10"
                  >
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4">
          <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
            Gameplay
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="min-players">Min Players</Label>
              <Input
                id="min-players"
                type="number"
                min={1}
                max={100}
                value={minPlayers}
                onChange={(e) => setMinPlayers(Number(e.target.value))}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-players">Max Players</Label>
              <Input
                id="max-players"
                type="number"
                min={1}
                max={100}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="time-limit">Time Limit (seconds)</Label>
            <Input
              id="time-limit"
              type="number"
              min={0}
              value={timeLimitSeconds}
              onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
              className="border-[#1a3a24] bg-[#05120a]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="entry-cost">Entry Cost (Fate)</Label>
              <Input
                id="entry-cost"
                type="number"
                min={0}
                value={entryCost}
                onChange={(e) => setEntryCost(Number(e.target.value))}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cooldown">Cooldown (hours)</Label>
              <Input
                id="cooldown"
                type="number"
                min={0}
                value={cooldownHours}
                onChange={(e) => setCooldownHours(Number(e.target.value))}
                className="border-[#1a3a24] bg-[#05120a]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
              Difficulty Curve
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={addCurvePoint}
              className="border-[#1a3a24] h-7 text-xs hover:border-[#22e06a]/50 hover:text-[#22e06a]"
            >
              <Plus className="mr-1 h-3 w-3" />
              Add Point
            </Button>
          </div>

          <p className="text-[10px] text-[#7a8680]">
            Each value represents the difficulty multiplier at a given tier
          </p>

          <div className="flex flex-wrap gap-2">
            {difficultyCurve.map((point, index) => (
              <div
                key={index}
                className="flex items-center gap-1.5 rounded border border-[#1a3a24] bg-[#05120a] px-2 py-1"
              >
                <span className="font-mono text-[10px] text-[#7a8680]">
                  T{index + 1}:
                </span>
                <Input
                  type="number"
                  min={0}
                  step={0.1}
                  value={point}
                  onChange={(e) =>
                    updateCurvePoint(index, Number(e.target.value))
                  }
                  className="h-6 w-14 border-0 bg-transparent p-0 text-center font-mono text-xs text-[#e8ecea]"
                />
                <button
                  type="button"
                  onClick={() => removeCurvePoint(index)}
                  disabled={difficultyCurve.length <= 1}
                  className="rounded p-0.5 text-[#7a8680] hover:text-[#e04a4a] disabled:opacity-30"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </PageShell>
  )
}
