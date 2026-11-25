import { useCallback, useState } from "react"
import { motion } from "framer-motion"
import { Save, Upload, Trash2 } from "lucide-react"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ConditionOutcomePairs } from "@/components/builders/ConditionOutcomePairs"
import type { ConditionOutcomePair } from "@/stores/relicStore"

const STORAGE_KEY = "crucible-effect-builder-templates"

interface StoredTemplate {
  pairs: ConditionOutcomePair[]
  savedAt: string
}

export default function EffectBuilder() {
  const [pairs, setPairs] = useState<ConditionOutcomePair[]>([])

  const handleSaveTemplate = useCallback(() => {
    const template: StoredTemplate = {
      pairs,
      savedAt: new Date().toISOString(),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(template))
  }, [pairs])

  const handleLoadTemplate = useCallback(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    try {
      const template: StoredTemplate = JSON.parse(raw)
      if (template.pairs) {
        setPairs(template.pairs)
      }
    } catch {
      // ignore corrupt data
    }
  }, [])

  const handleClear = useCallback(() => {
    setPairs([])
  }, [])

  const hasSaved = localStorage.getItem(STORAGE_KEY) !== null

  return (
    <PageShell
      title="Effect Builder"
      description="Design and test relic effect pairs"
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl space-y-6"
      >
        <p className="text-sm text-[#7a8680]">
          Create condition/outcome pairs for relic effects. Each pair defines a
          trigger event and what happens when it fires. You can save your work as a
          template and reload it later.
        </p>

        <ConditionOutcomePairs
          value={pairs}
          onChange={(p) => setPairs(p as ConditionOutcomePair[])}
          maxPairs={8}
        />

        <Separator className="bg-[#1a3a24]" />

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleSaveTemplate}
            disabled={pairs.length === 0}
          >
            <Save className="mr-2 h-4 w-4" />
            Save as Template
          </Button>
          <Button
            variant="outline"
            onClick={handleLoadTemplate}
            disabled={!hasSaved}
          >
            <Upload className="mr-2 h-4 w-4" />
            Load Template
          </Button>
          <Button
            variant="ghost"
            onClick={handleClear}
            disabled={pairs.length === 0}
            className="ml-auto text-[#e04a4a] hover:bg-[#e04a4a]/10 hover:text-[#e04a4a]"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Clear All
          </Button>
        </div>

        {hasSaved && (
          <p className="text-xs text-[#7a8680]">
            A saved template exists in local storage. Click "Load Template" to
            restore it.
          </p>
        )}
      </motion.div>
    </PageShell>
  )
}
