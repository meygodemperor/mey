"use client"

import { useNavigate } from "react-router-dom"
import { useCultStore } from "@/stores/cultStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Users } from "lucide-react"
import { motion } from "framer-motion"

const sigilMap: Record<string, React.ReactNode> = {
  driftless: (
    <svg viewBox="0 0 80 80" className="h-16 w-16">
      <circle cx="40" cy="40" r="28" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="40" cy="40" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="12" y1="40" x2="68" y2="40" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <line x1="40" y1="12" x2="40" y2="68" stroke="currentColor" strokeWidth="1" opacity="0.5" />
    </svg>
  ),
  leviathan: (
    <svg viewBox="0 0 80 80" className="h-16 w-16">
      <path d="M12 60 Q 28 20, 40 40 Q 52 60, 68 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M20 68 Q 34 32, 40 48 Q 46 64, 60 28" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="40" cy="40" r="3" fill="currentColor" />
    </svg>
  ),
  masonry: (
    <svg viewBox="0 0 80 80" className="h-16 w-16">
      <rect x="16" y="16" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="16" y1="40" x2="64" y2="40" stroke="currentColor" strokeWidth="1" />
      <line x1="40" y1="16" x2="40" y2="64" stroke="currentColor" strokeWidth="1" />
      <rect x="28" y="28" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
    </svg>
  ),
  recurrence: (
    <svg viewBox="0 0 80 80" className="h-16 w-16">
      <polygon points="40,12 64,60 16,60" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <polygon points="40,24 56,56 24,56" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="40" cy="42" r="4" fill="currentColor" opacity="0.8" />
    </svg>
  ),
}

const virtueMap: Record<string, string> = {
  driftless: "Clarity",
  leviathan: "Humility",
  masonry: "Endurance",
  recurrence: "Overcoming",
}

export function CultList() {
  const navigate = useNavigate()
  const { cults, loading } = useCultStore()

  return (
    <PageShell
      title="Cults"
      description="The four founding cults of MeyCult"
      actions={
        <Button variant="outline" onClick={() => navigate("/cults/new")}>
          <Plus className="mr-1 h-4 w-4" />
          New Cult
        </Button>
      }
      isLoading={loading}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cults.map((cult, i) => (
          <motion.div
            key={cult.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <Card
              className="cursor-pointer transition-all hover:border-crucible-accent/40 hover:shadow-[0_0_24px_rgba(34,224,106,0.08)]"
              style={{ borderLeft: `3px solid ${cult.primaryColor}` }}
              onClick={() => navigate(`/cults/${cult.id}`)}
            >
              <CardContent className="flex flex-col items-center gap-3 p-5 text-center">
                <div className="text-crucible-accent" style={{ color: cult.primaryColor }}>
                  {sigilMap[cult.id] || (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-lg font-bold">
                      {cult.name.charAt(0)}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-heading text-lg font-semibold">{cult.name}</h3>
                  <p className="text-xs text-muted-foreground">{cult.element}</p>
                </div>

                <Badge variant="outline" className="text-xs">
                  {virtueMap[cult.id] || "Virtue"}
                </Badge>

                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {cult.description}
                </p>

                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span>-- members</span>
                </div>

                <div className="flex gap-1">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: cult.primaryColor }}
                    title="Primary"
                  />
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: cult.secondaryColor }}
                    title="Secondary"
                  />
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: cult.accentColor }}
                    title="Accent"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </PageShell>
  )
}
