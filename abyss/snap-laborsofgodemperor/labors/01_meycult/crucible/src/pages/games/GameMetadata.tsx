"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { useGameStore } from "@/stores/gameStore"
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
import { ArrowLeft, Info } from "lucide-react"

export default function GameMetadata() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { games, updateGame } = useGameStore()

  const game = games.find((g) => g.slug === slug)

  const [name, setName] = useState("")
  const [gameSlug, setGameSlug] = useState("")
  const [description, setDescription] = useState("")
  const [icon, setIcon] = useState("")
  const [banner, setBanner] = useState("")
  const [status, setStatus] = useState("draft")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (game) {
      setName(game.name)
      setGameSlug(game.slug)
      setDescription(game.description)
      setIcon(game.icon)
      setBanner(game.banner)
      setStatus(game.status)
    }
  }, [game])

  if (!game) {
    return (
      <PageShell title="Game Not Found">
        <div className="flex flex-col items-center justify-center py-16 text-[#7a8680]">
          <p className="text-sm">Could not find that game</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 border-[#1a3a24]"
            onClick={() => navigate("/games")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Games
          </Button>
        </div>
      </PageShell>
    )
  }

  function handleNameChange(value: string) {
    setName(value)
    setGameSlug(value.toLowerCase().replace(/\s+/g, "-"))
  }

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    updateGame(slug!, {
      name: name.trim(),
      slug: gameSlug,
      description: description.trim(),
      icon,
      banner,
      status,
    })
    await new Promise((r) => setTimeout(r, 100))
    setSaving(false)
  }

  return (
    <PageShell
      title="Game Metadata"
      description={`Editing: ${game.name}`}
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
        className="mx-auto max-w-xl space-y-5"
      >
        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-5">
          <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
            General
          </h3>

          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="border-[#1a3a24] bg-[#05120a]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <div className="relative">
              <Input
                id="slug"
                value={gameSlug}
                onChange={(e) => setGameSlug(e.target.value)}
                className="border-[#1a3a24] bg-[#05120a] font-mono text-sm"
              />
              <div className="mt-1 flex items-center gap-1 text-[10px] text-[#7a8680]">
                <Info className="h-3 w-3" />
                Used in API routes
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border-[#1a3a24] bg-[#05120a]"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-5">
          <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
            Branding
          </h3>

          <div className="space-y-2">
            <Label htmlFor="icon">Icon</Label>
            <Input
              id="icon"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="icon name or URL"
              className="border-[#1a3a24] bg-[#05120a]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="banner">Banner URL</Label>
            <Input
              id="banner"
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              placeholder="https://..."
              className="border-[#1a3a24] bg-[#05120a]"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-[#1a3a24] bg-[#0a1a10] p-5">
          <h3 className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
            Status
          </h3>

          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="border-[#1a3a24] bg-[#05120a]">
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
      </motion.div>
    </PageShell>
  )
}
