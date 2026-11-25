"use client"

import { useState } from "react"
import { useSettingStore } from "@/stores/settingStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Separator } from "@/components/ui/separator"
import { Save, DollarSign, Timer, Skull, Swords } from "lucide-react"

export function GlobalParams() {
  const { globalParams, setGlobalParams } = useSettingStore()
  const [form, setForm] = useState({ ...globalParams })

  const handleSave = () => {
    setGlobalParams({
      fateToUsd: form.fateToUsd,
      minWager: form.minWager,
      maxWager: form.maxWager,
      questTimerHours: form.questTimerHours,
      conclaveVoteDurationHours: form.conclaveVoteDurationHours,
      sacrificeTaxPercent: form.sacrificeTaxPercent,
      maxBoonsPerHero: form.maxBoonsPerHero,
      maxBanesPerHero: form.maxBanesPerHero,
    })
  }

  return (
    <PageShell
      title="Settings"
      description="Global Parameters"
      actions={
        <Button onClick={handleSave}>
          <Save className="mr-1 h-4 w-4" />
          Save
        </Button>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-crucible-accent" />
              <CardTitle className="font-heading text-base">Economy</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Fate to USD Rate</Label>
              <Input
                type="number"
                step={0.01}
                value={form.fateToUsd}
                onChange={(e) => setForm((f) => ({ ...f, fateToUsd: Number(e.target.value) }))}
              />
              <p className="text-xs text-muted-foreground">1 Fate = ${form.fateToUsd} USD</p>
            </div>
            <div className="space-y-1.5">
              <Label>Min Wager (Fate)</Label>
              <Input
                type="number"
                value={form.minWager}
                onChange={(e) => setForm((f) => ({ ...f, minWager: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Max Wager (Fate)</Label>
              <Input
                type="number"
                value={form.maxWager}
                onChange={(e) => setForm((f) => ({ ...f, maxWager: Number(e.target.value) }))}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-crucible-accent" />
              <CardTitle className="font-heading text-base">Quests</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Timer Duration (hours)</Label>
              <Input
                type="number"
                value={form.questTimerHours}
                onChange={(e) =>
                  setForm((f) => ({ ...f, questTimerHours: Number(e.target.value) }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Conclave Vote Duration (hours)</Label>
              <Input
                type="number"
                value={form.conclaveVoteDurationHours}
                onChange={(e) =>
                  setForm((f) => ({ ...f, conclaveVoteDurationHours: Number(e.target.value) }))
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Skull className="h-5 w-5 text-crucible-accent" />
              <CardTitle className="font-heading text-base">Sacrifice</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Tax Percent: {form.sacrificeTaxPercent}%</Label>
              <Slider
                value={[form.sacrificeTaxPercent]}
                onValueChange={([v]) => setForm((f) => ({ ...f, sacrificeTaxPercent: v }))}
                min={0}
                max={100}
                step={1}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-crucible-accent" />
              <CardTitle className="font-heading text-base">Heroes</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Max Boons Per Hero</Label>
              <Input
                type="number"
                value={form.maxBoonsPerHero}
                onChange={(e) =>
                  setForm((f) => ({ ...f, maxBoonsPerHero: Number(e.target.value) }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Max Banes Per Hero</Label>
              <Input
                type="number"
                value={form.maxBanesPerHero}
                onChange={(e) =>
                  setForm((f) => ({ ...f, maxBanesPerHero: Number(e.target.value) }))
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
