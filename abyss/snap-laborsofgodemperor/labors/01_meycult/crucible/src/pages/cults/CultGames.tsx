"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useCultStore } from "@/stores/cultStore"
import { useGameStore } from "@/stores/gameStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Save, ArrowLeft, Gamepad2 } from "lucide-react"

const gameIcons: Record<string, string> = {
  arena: "⚔️",
  fate_dice: "🎲",
  tarot_duel: "🃏",
  trial: "⚖️",
  gauntlet: "🏃",
  puzzle_box: "🧩",
}

const preferenceOptions = [
  { value: "avoided", label: "Avoided" },
  { value: "neutral", label: "Neutral" },
  { value: "preferred", label: "Preferred" },
]

export function CultGames() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { cults, updateCult } = useCultStore()
  const { games } = useGameStore()
  const cult = cults.find((c) => c.id === id)

  const [preferences, setPreferences] = useState<Record<string, string>>({})
  const [multipliers, setMultipliers] = useState<Record<string, number>>({})

  useEffect(() => {
    if (cult) {
      const prefs: Record<string, string> = {}
      const mults: Record<string, number> = {}
      for (const game of games) {
        const existing = cult.gamePreferences[game.id]
        if (existing) {
          const parts = existing.split(":")
          prefs[game.id] = parts[0] || "neutral"
          mults[game.id] = Number(parts[1]) || 1
        } else {
          prefs[game.id] = "neutral"
          mults[game.id] = 1
        }
      }
      setPreferences(prefs)
      setMultipliers(mults)
    }
  }, [cult, games])

  if (!cult) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg">Cult not found</p>
        <Button variant="link" onClick={() => navigate("/cults")}>Back to cults</Button>
      </div>
    )
  }

  const handleSave = () => {
    const gamePreferences: Record<string, string> = {}
    for (const game of games) {
      gamePreferences[game.id] = `${preferences[game.id] || "neutral"}:${multipliers[game.id] || 1}`
    }
    updateCult(id!, { gamePreferences })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/cults/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">{cult.name}</h1>
          <p className="text-sm text-muted-foreground">Minigame Preferences</p>
        </div>
        <div className="ml-auto">
          <Button onClick={handleSave}>
            <Save className="mr-1 h-4 w-4" />
            Save
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {games.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No games configured yet
          </p>
        )}
        {games.map((game) => (
          <Card key={game.id}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-muted text-lg">
                {gameIcons[game.slug] || <Gamepad2 className="h-5 w-5 text-muted-foreground" />}
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-semibold">{game.name}</p>
                <p className="truncate text-xs text-muted-foreground">{game.description}</p>
              </div>

              <ToggleGroup
                type="single"
                value={preferences[game.id] || "neutral"}
                onValueChange={(v) => {
                  if (v) setPreferences((p) => ({ ...p, [game.id]: v }))
                }}
              >
                {preferenceOptions.map((opt) => (
                  <ToggleGroupItem
                    key={opt.value}
                    value={opt.value}
                    size="sm"
                    className={
                      opt.value === "avoided"
                        ? "data-[state=on]:bg-crucible-no-bg data-[state=on]:text-crucible-no"
                        : opt.value === "preferred"
                          ? "data-[state=on]:bg-crucible-yes-bg data-[state=on]:text-crucible-yes"
                          : ""
                    }
                  >
                    {opt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">×</span>
                <Input
                  type="number"
                  step={0.1}
                  min={0}
                  className="h-8 w-20 text-center text-xs"
                  value={multipliers[game.id] || 1}
                  onChange={(e) =>
                    setMultipliers((m) => ({
                      ...m,
                      [game.id]: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
