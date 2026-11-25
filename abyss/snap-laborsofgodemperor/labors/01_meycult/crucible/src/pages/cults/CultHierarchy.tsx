"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useCultStore, type CultHierarchyTier } from "@/stores/cultStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Save, ArrowLeft, Trophy } from "lucide-react"

const tierColors = [
  { bg: "border-l-muted", text: "text-muted-foreground" },
  { bg: "border-l-crucible-info/40", text: "text-crucible-info" },
  { bg: "border-l-crucible-yes/60", text: "text-crucible-yes" },
  { bg: "border-l-crucible-accent", text: "text-crucible-accent" },
]

const tierLabels = ["Tier 1", "Tier 2", "Tier 3", "Tier 4"]
const tierDescriptions = [
  "Initiate rank — first steps into the cult",
  "Established member — growing influence",
  "Elite circle — significant power and trust",
  "Pinnacle rank — the inner sanctum",
]

export function CultHierarchy() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { cults, setHierarchy } = useCultStore()
  const cult = cults.find((c) => c.id === id)

  const [tiers, setTiers] = useState<CultHierarchyTier[]>([...Array(4)].map((_, i) => ({
    tier: i + 1,
    title: "",
    requiredWins: 0,
    requiredWagered: 0,
    requiredTokenStake: 0,
    votingPowerCap: 0,
  })))

  useEffect(() => {
    if (cult?.hierarchy?.length) {
      setTiers([...cult.hierarchy].sort((a, b) => a.tier - b.tier))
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

  const updateTier = (index: number, data: Partial<CultHierarchyTier>) => {
    setTiers((prev) =>
      prev.map((t, i) => (i === index ? { ...t, ...data } : t)),
    )
  }

  const handleSave = () => setHierarchy(id!, tiers)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/cults/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">{cult.name}</h1>
          <p className="text-sm text-muted-foreground">Rank Hierarchy</p>
        </div>
        <div className="ml-auto">
          <Button onClick={handleSave}>
            <Save className="mr-1 h-4 w-4" />
            Save
          </Button>
        </div>
      </div>

      <div className="relative space-y-3">
        {tiers.map((tier, i) => (
          <div key={i} className="relative">
            {i > 0 && (
              <div className="absolute -top-3 left-6 h-3 w-px bg-gradient-to-b from-transparent to-crucible-accent/20" />
            )}
            <Card
              className={`border-l-4 ${tierColors[i].bg} transition-all hover:border-l-crucible-accent`}
            >
              <CardContent className="p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full bg-muted ${tierColors[i].text}`}
                  >
                    <Trophy className="h-4 w-4" />
                  </div>
                  <div>
                    <p className={`font-heading text-sm font-semibold ${tierColors[i].text}`}>
                      {tierLabels[i]}
                    </p>
                    <p className="text-xs text-muted-foreground">{tierDescriptions[i]}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Title</Label>
                    <Input
                      value={tier.title}
                      onChange={(e) => updateTier(i, { title: e.target.value })}
                      placeholder={tierLabels[i]}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Required Wins</Label>
                    <Input
                      type="number"
                      value={tier.requiredWins}
                      onChange={(e) => updateTier(i, { requiredWins: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Wagered Fate</Label>
                    <Input
                      type="number"
                      value={tier.requiredWagered}
                      onChange={(e) => updateTier(i, { requiredWagered: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Token Stake</Label>
                    <Input
                      type="number"
                      value={tier.requiredTokenStake}
                      onChange={(e) => updateTier(i, { requiredTokenStake: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Voting Power Cap</Label>
                    <Input
                      type="number"
                      value={tier.votingPowerCap}
                      onChange={(e) => updateTier(i, { votingPowerCap: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  )
}
