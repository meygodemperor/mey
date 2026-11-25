"use client"

import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useHotkeys } from "react-hotkeys-hook"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"

const modules = [
  { label: "Items", value: "items" },
  { label: "Spells", value: "spells" },
  { label: "Relics", value: "relics" },
  { label: "Recipes", value: "recipes" },
  { label: "Games", value: "games" },
  { label: "Cults", value: "cults" },
  { label: "Settings", value: "settings" },
]

const createActions = [
  { label: "New Item", value: "items/new" },
  { label: "New Spell", value: "spells/new" },
  { label: "New Relic", value: "relics/new" },
  { label: "New Recipe", value: "recipes/new" },
  { label: "New Game", value: "games/new" },
]

export function CommandPalette() {
  const [open, setOpen] = React.useState(false)
  const navigate = useNavigate()

  useHotkeys("meta+k,ctrl+k", (e) => {
    e.preventDefault()
    setOpen(true)
  })

  const handleSelect = (path: string) => {
    setOpen(false)
    navigate(`/${path}`)
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigate">
          {modules.map((m) => (
            <CommandItem
              key={m.value}
              value={m.value}
              onSelect={() => handleSelect(m.value)}
            >
              {m.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Create">
          {createActions.map((a) => (
            <CommandItem
              key={a.value}
              value={a.value}
              onSelect={() => handleSelect(a.value)}
            >
              {a.label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
