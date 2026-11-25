"use client"

import { useState } from "react"
import { NavLink } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  ChevronDown,
  LayoutDashboard,
  Sparkles,
  Scroll,
  Beaker,
  Gamepad2,
  Users,
  Settings,
  CreditCard,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useCrucibleStore } from "@/stores/crucibleStore"
import { Collapsible, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"

interface NavItem {
  label: string
  to: string
}

interface NavGroup {
  label: string
  icon: React.ReactNode
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: "Items",
    icon: <LayoutDashboard className="h-4 w-4" />,
    items: [
      { label: "All Items", to: "/items" },
      { label: "New Item", to: "/items/new" },
      { label: "Categories", to: "/items/categories" },
    ],
  },
  {
    label: "Relics",
    icon: <Scroll className="h-4 w-4" />,
    items: [
      { label: "All Relics", to: "/relics" },
      { label: "New Relic", to: "/relics/new" },
      { label: "Effect Builder", to: "/relics/effects" },
    ],
  },
  {
    label: "Recipes",
    icon: <Beaker className="h-4 w-4" />,
    items: [
      { label: "All Recipes", to: "/recipes" },
      { label: "New Recipe", to: "/recipes/new" },
      { label: "Visual Grid", to: "/recipes/visual" },
    ],
  },
  {
    label: "Games",
    icon: <Gamepad2 className="h-4 w-4" />,
    items: [{ label: "All Games", to: "/games" }],
  },
  {
    label: "Cults",
    icon: <Users className="h-4 w-4" />,
    items: [{ label: "All Cults", to: "/cults" }],
  },
  {
    label: "Cards",
    icon: <CreditCard className="h-4 w-4" />,
    items: [
      { label: "Card Editor", to: "/cards" },
      { label: "Card Builder", to: "/cards/builder" },
      { label: "Card Gallery", to: "/cards/gallery" },
    ],
  },
  {
    label: "Settings",
    icon: <Settings className="h-4 w-4" />,
    items: [
      { label: "Global Params", to: "/settings" },
      { label: "API", to: "/settings/api" },
      { label: "Users", to: "/settings/users" },
      { label: "Theme", to: "/settings/theme" },
    ],
  },
]

function NavGroup({ group, forceExpand }: { group: NavGroup; forceExpand: boolean }) {
  const [open, setOpen] = useState(true)

  if (!forceExpand) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex h-10 w-full items-center justify-center text-sidebar-foreground/60 hover:text-sidebar-accent transition-colors cursor-pointer">
            {group.icon}
          </div>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {group.label}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          className={cn(
            "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm",
            "text-sidebar-foreground/60 hover:text-sidebar-accent hover:bg-sidebar-accent/5",
            "group cursor-pointer transition-colors",
          )}
        >
          {group.icon}
          <span className="flex-1 text-left font-medium">{group.label}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </button>
      </CollapsibleTrigger>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="ml-3 border-l border-sidebar-border pl-3">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  className={({ isActive }) =>
                    cn(
                      "block rounded-sm px-3 py-1.5 text-sm transition-colors",
                      "hover:text-sidebar-accent hover:bg-sidebar-accent/5",
                      isActive
                        ? "border-l-2 border-sidebar-accent bg-sidebar-accent/5 text-sidebar-accent"
                        : "text-sidebar-foreground/60",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Collapsible>
  )
}

function SidebarContent({ forceExpand }: { forceExpand: boolean }) {
  const mainGroups = navGroups.slice(0, 6)
  const settingsGroup = navGroups[6]

  return (
    <>
      <div
        className={cn(
          "flex h-14 items-center border-b border-sidebar-border",
          forceExpand ? "px-4" : "justify-center px-0",
        )}
      >
        <span
          className={cn(
            "font-heading text-lg font-semibold tracking-wider uppercase text-sidebar-accent",
            !forceExpand && "text-base",
          )}
        >
          {forceExpand ? "Crucible" : "C"}
        </span>
      </div>

      <ScrollArea className="flex-1 scrollbar-thin">
        <div className={cn("py-3", !forceExpand && "space-y-0")}>
          {mainGroups.map((group) => (
            <NavGroup key={group.label} group={group} forceExpand={forceExpand} />
          ))}
        </div>
      </ScrollArea>

      <Separator className="bg-sidebar-border" />
      <div className="py-2">
        <NavGroup group={settingsGroup} forceExpand={forceExpand} />
      </div>
    </>
  )
}

export function Sidebar({ variant = "desktop" }: { variant?: "desktop" | "mobile" }) {
  const sidebarOpen = useCrucibleStore((s) => s.sidebarOpen)
  const isSheet = variant === "mobile"

  if (isSheet) {
    return (
      <aside className="flex h-full w-[280px] flex-col bg-sidebar">
        <SidebarContent forceExpand />
      </aside>
    )
  }

  return (
    <motion.aside
      animate={{ width: sidebarOpen ? 280 : 64 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="fixed left-0 top-0 z-30 flex h-screen flex-col overflow-hidden border-r border-sidebar-border bg-sidebar"
    >
      <SidebarContent forceExpand={sidebarOpen} />
    </motion.aside>
  )
}
