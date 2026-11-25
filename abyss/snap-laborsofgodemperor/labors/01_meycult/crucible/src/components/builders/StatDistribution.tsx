"use client"

import { useCallback, useMemo } from "react"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from "recharts"
import { Minus, Plus } from "lucide-react"

const VIRTUE_NAMES: Record<string, string> = {
  wisdom: "Wisdom",
  courage: "Courage",
  prudence: "Prudence",
  skill: "Skill",
  temperance: "Temperance",
  justice: "Justice",
}

function getTier(value: number): { label: string; color: string } {
  if (value <= 4) return { label: "Novice", color: "#9d9d9d" }
  if (value <= 9) return { label: "Initiate", color: "#1eff00" }
  if (value <= 14) return { label: "Adept", color: "#0070dd" }
  return { label: "Master", color: "#a335ee" }
}

interface StatDistributionProps {
  virtues: Record<string, number>
  onChange: (virtues: Record<string, number>) => void
  maxPoints?: number
  maxPerStat?: number
  readOnly?: boolean
}

const DEFAULT_VIRTUES = ["wisdom", "courage", "prudence", "skill", "temperance", "justice"]

export function StatDistribution({
  virtues,
  onChange,
  maxPoints = 80,
  maxPerStat = 20,
  readOnly = false,
}: StatDistributionProps) {
  const totalSpent = useMemo(
    () => Object.values(virtues).reduce((s, v) => s + v, 0),
    [virtues],
  )
  const pointsRemaining = maxPoints - totalSpent

  const canIncrement = useCallback(
    (key: string) => {
      if (readOnly) return false
      if (pointsRemaining <= 0) return false
      return (virtues[key] ?? 0) < maxPerStat
    },
    [readOnly, pointsRemaining, virtues, maxPerStat],
  )

  const canDecrement = useCallback(
    (key: string) => {
      if (readOnly) return false
      return (virtues[key] ?? 0) > 0
    },
    [readOnly, virtues],
  )

  const adjust = useCallback(
    (key: string, delta: number) => {
      const current = virtues[key] ?? 0
      const next = current + delta
      if (next < 0 || next > maxPerStat) return
      if (delta > 0 && pointsRemaining <= 0) return
      onChange({ ...virtues, [key]: next })
    },
    [virtues, onChange, maxPerStat, pointsRemaining],
  )

  const radarData = useMemo(
    () =>
      DEFAULT_VIRTUES.map((key) => ({
        virtue: VIRTUE_NAMES[key],
        value: virtues[key] ?? 0,
        fullMark: maxPerStat,
      })),
    [virtues, maxPerStat],
  )

  const setPreset = useCallback(
    (preset: Record<string, number>) => {
      const merged = { ...virtues }
      for (const [k, v] of Object.entries(preset)) {
        merged[k] = v
      }
      onChange(merged)
    },
    [virtues, onChange],
  )

  return (
    <Card className="border-[#1a3a24]">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="font-heading text-sm uppercase tracking-widest text-[#7a8680]">
          Stat Distribution
        </CardTitle>
        <Badge
          variant="outline"
          className={cn(
            "font-mono text-xs",
            pointsRemaining <= 0
              ? "border-[#22e06a]/50 text-[#22e06a]"
              : "border-[#7a8680]/30 text-[#7a8680]",
          )}
        >
          {pointsRemaining} / {maxPoints} pts left
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setPreset({
                wisdom: 10,
                courage: 10,
                prudence: 10,
                skill: 10,
                temperance: 10,
                justice: 10,
              })
            }
            className="border-[#1a3a24] text-xs"
          >
            Balanced
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setPreset({
                wisdom: 18,
                courage: 12,
                prudence: 4,
                skill: 18,
                temperance: 4,
                justice: 4,
              })
            }
            className="border-[#1a3a24] text-xs"
          >
            Glass Cannon
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setPreset({
                wisdom: 6,
                courage: 6,
                prudence: 18,
                skill: 6,
                temperance: 18,
                justice: 6,
              })
            }
            className="border-[#1a3a24] text-xs"
          >
            Fortress
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {DEFAULT_VIRTUES.map((key) => {
              const val = virtues[key] ?? 0
              const tier = getTier(val)
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-sm capitalize tracking-wide">
                      {VIRTUE_NAMES[key]}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {val}
                      </span>
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px]"
                        style={{
                          borderColor: `${tier.color}40`,
                          color: tier.color,
                        }}
                      >
                        {tier.label}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canDecrement(key)}
                      onClick={() => adjust(key, -1)}
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded border border-[#1a3a24] transition-colors",
                        canDecrement(key)
                          ? "hover:border-[#22e06a]/50 hover:text-[#22e06a]"
                          : "cursor-not-allowed opacity-30",
                      )}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <Slider
                      value={[val]}
                      min={0}
                      max={maxPerStat}
                      step={1}
                      disabled={readOnly}
                      onValueChange={([v]) => {
                        if (v !== undefined) {
                          const diff = v - val
                          if (diff > 0 && pointsRemaining <= 0) return
                          onChange({ ...virtues, [key]: v })
                        }
                      }}
                      className="flex-1"
                    />
                    <button
                      type="button"
                      disabled={!canIncrement(key)}
                      onClick={() => adjust(key, 1)}
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded border border-[#1a3a24] transition-colors",
                        canIncrement(key)
                          ? "hover:border-[#22e06a]/50 hover:text-[#22e06a]"
                          : "cursor-not-allowed opacity-30",
                      )}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke="#1a3a24" />
                <PolarAngleAxis
                  dataKey="virtue"
                  tick={{ fill: "#7a8680", fontSize: 10 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  tick={false}
                  axisLine={false}
                  domain={[0, maxPerStat]}
                />
                <Radar
                  name="Virtues"
                  dataKey="value"
                  stroke="#22e06a"
                  fill="#22e06a"
                  fillOpacity={0.3}
                  strokeWidth={2}
                  dot={{ fill: "#22e06a", r: 3 }}
                  activeDot={{ r: 5, fill: "#22e06a" }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
