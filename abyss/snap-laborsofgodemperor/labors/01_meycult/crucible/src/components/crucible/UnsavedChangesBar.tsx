"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"

interface UnsavedChangesBarProps {
  isDirty: boolean
  onSave: () => void
  onDiscard: () => void
}

export function UnsavedChangesBar({
  isDirty,
  onSave,
  onDiscard,
}: UnsavedChangesBarProps) {
  if (!isDirty) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -32, opacity: 0 }}
        className="flex items-center justify-between border-b border-[#22e06a]/30 bg-[#22e06a]/10 px-4 py-1.5"
      >
        <p className="text-xs font-medium text-[#22e06a]">Unsaved changes</p>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-muted-foreground hover:text-foreground"
            onClick={onDiscard}
          >
            Discard
          </Button>
          <Button
            size="sm"
            className="h-7 bg-[#22e06a] text-xs text-black hover:bg-[#22e06a]/90"
            onClick={onSave}
          >
            Save
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
