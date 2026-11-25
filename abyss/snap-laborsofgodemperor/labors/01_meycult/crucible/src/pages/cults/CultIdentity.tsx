"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useCultStore } from "@/stores/cultStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Save, ArrowLeft } from "lucide-react"

export function CultIdentity() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { cults, updateCult } = useCultStore()
  const cult = cults.find((c) => c.id === id)

  const [form, setForm] = useState({
    name: "",
    element: "",
    primaryColor: "#22e06a",
    secondaryColor: "#0f2218",
    accentColor: "#6effa0",
    description: "",
    philosophy: "",
    originStory: "",
    sigil: "",
    banner: "",
  })

  useEffect(() => {
    if (cult) {
      setForm({
        name: cult.name,
        element: cult.element,
        primaryColor: cult.primaryColor,
        secondaryColor: cult.secondaryColor,
        accentColor: cult.accentColor,
        description: cult.description,
        philosophy: cult.philosophy,
        originStory: cult.originStory,
        sigil: cult.sigil,
        banner: cult.banner,
      })
    }
  }, [cult])

  if (!cult) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg">Cult not found</p>
        <Button variant="link" onClick={() => navigate("/cults")}>
          Back to cults
        </Button>
      </div>
    )
  }

  const handleSave = () => {
    updateCult(id!, {
      name: form.name,
      element: form.element,
      primaryColor: form.primaryColor,
      secondaryColor: form.secondaryColor,
      accentColor: form.accentColor,
      description: form.description,
      philosophy: form.philosophy,
      originStory: form.originStory,
      sigil: form.sigil,
      banner: form.banner,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/cults/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">{cult.name}</h1>
          <p className="text-sm text-muted-foreground">Cult Identity</p>
        </div>
        <div className="ml-auto">
          <Button onClick={handleSave}>
            <Save className="mr-1 h-4 w-4" />
            Save
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">Basic Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Element</Label>
              <Select
                value={form.element}
                onValueChange={(v) => setForm((f) => ({ ...f, element: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select element" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="air">Air</SelectItem>
                  <SelectItem value="water">Water</SelectItem>
                  <SelectItem value="earth">Earth</SelectItem>
                  <SelectItem value="fire">Fire</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">Colors</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Label className="w-28">Primary</Label>
              <Input
                type="color"
                className="h-9 w-16 cursor-pointer p-1"
                value={form.primaryColor}
                onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
              />
              <Input
                value={form.primaryColor}
                onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-3">
              <Label className="w-28">Secondary</Label>
              <Input
                type="color"
                className="h-9 w-16 cursor-pointer p-1"
                value={form.secondaryColor}
                onChange={(e) => setForm((f) => ({ ...f, secondaryColor: e.target.value }))}
              />
              <Input
                value={form.secondaryColor}
                onChange={(e) => setForm((f) => ({ ...f, secondaryColor: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-3">
              <Label className="w-28">Accent</Label>
              <Input
                type="color"
                className="h-9 w-16 cursor-pointer p-1"
                value={form.accentColor}
                onChange={(e) => setForm((f) => ({ ...f, accentColor: e.target.value }))}
              />
              <Input
                value={form.accentColor}
                onChange={(e) => setForm((f) => ({ ...f, accentColor: e.target.value }))}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-base">Narrative</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Philosophy</Label>
              <textarea
                className="flex min-h-[100px] w-full rounded-[--radius] border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={form.philosophy}
                onChange={(e) => setForm((f) => ({ ...f, philosophy: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Origin Story</Label>
              <textarea
                className="flex min-h-[120px] w-full rounded-[--radius] border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={form.originStory}
                onChange={(e) => setForm((f) => ({ ...f, originStory: e.target.value }))}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-base">Media</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Sigil URL</Label>
              <Input
                value={form.sigil}
                onChange={(e) => setForm((f) => ({ ...f, sigil: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Banner URL</Label>
              <Input
                value={form.banner}
                onChange={(e) => setForm((f) => ({ ...f, banner: e.target.value }))}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
