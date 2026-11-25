"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useCultStore } from "@/stores/cultStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Save, ArrowLeft, Zap, Shield } from "lucide-react"

const mechanicOptions = [
  { value: "ignore_externality", label: "Ignore Externality" },
  { value: "remove_bane", label: "Remove Bane" },
  { value: "boost_virtue", label: "Boost Virtue" },
  { value: "extra_draw", label: "Extra Draw" },
  { value: "reduced_cost", label: "Reduced Cost" },
  { value: "fate_multiplier", label: "Fate Multiplier" },
  { value: "block_grant", label: "Block Grant" },
  { value: "heal_on_win", label: "Heal on Win" },
  { value: "double_loot", label: "Double Loot" },
  { value: "sacrifice_bonus", label: "Sacrifice Bonus" },
  { value: "vote_weight_bonus", label: "Vote Weight Bonus" },
]

export function CultAbilities() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { cults, updateCult } = useCultStore()
  const cult = cults.find((c) => c.id === id)

  const [passive, setPassive] = useState({
    passiveName: "",
    passiveDescription: "",
    passiveMechanic: "",
    passiveValue: 0,
  })
  const [active, setActive] = useState({
    activeName: "",
    activeDescription: "",
    activeMechanic: "",
    activeValue: 0,
    activeCooldownDays: 0,
  })

  useEffect(() => {
    if (cult) {
      setPassive({
        passiveName: cult.passiveName,
        passiveDescription: cult.passiveDescription,
        passiveMechanic: cult.passiveMechanic,
        passiveValue: cult.passiveValue,
      })
      setActive({
        activeName: cult.activeName,
        activeDescription: cult.activeDescription,
        activeMechanic: cult.activeMechanic,
        activeValue: cult.activeValue,
        activeCooldownDays: cult.activeCooldownDays,
      })
    }
  }, [cult])

  if (!cult) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg">Cult not found</p>
        <Button variant="link" onClick={() => navigate("/cults")}>Back to cults</Button>
      </div>
    )
  }

  const handleSave = () => {
    updateCult(id!, { ...passive, ...active })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/cults/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">{cult.name}</h1>
          <p className="text-sm text-muted-foreground">Cult Abilities</p>
        </div>
        <div className="ml-auto">
          <Button onClick={handleSave}>
            <Save className="mr-1 h-4 w-4" />
            Save
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-crucible-accent/20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-crucible-accent" />
              <CardTitle className="font-heading text-base">Passive Ability</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={passive.passiveName}
                onChange={(e) => setPassive((f) => ({ ...f, passiveName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-[--radius] border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={passive.passiveDescription}
                onChange={(e) => setPassive((f) => ({ ...f, passiveDescription: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mechanic</Label>
              <Select
                value={passive.passiveMechanic}
                onValueChange={(v) => setPassive((f) => ({ ...f, passiveMechanic: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select mechanic" />
                </SelectTrigger>
                <SelectContent>
                  {mechanicOptions.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Value</Label>
              <Input
                type="number"
                value={passive.passiveValue}
                onChange={(e) => setPassive((f) => ({ ...f, passiveValue: Number(e.target.value) }))}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-crucible-accent/20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-crucible-accent" />
              <CardTitle className="font-heading text-base">Active Ability</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={active.activeName}
                onChange={(e) => setActive((f) => ({ ...f, activeName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-[--radius] border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={active.activeDescription}
                onChange={(e) => setActive((f) => ({ ...f, activeDescription: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mechanic</Label>
              <Select
                value={active.activeMechanic}
                onValueChange={(v) => setActive((f) => ({ ...f, activeMechanic: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select mechanic" />
                </SelectTrigger>
                <SelectContent>
                  {mechanicOptions.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Value</Label>
              <Input
                type="number"
                value={active.activeValue}
                onChange={(e) => setActive((f) => ({ ...f, activeValue: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Cooldown (days)</Label>
              <Input
                type="number"
                value={active.activeCooldownDays}
                onChange={(e) =>
                  setActive((f) => ({ ...f, activeCooldownDays: Number(e.target.value) }))
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
