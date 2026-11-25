"use client"

import { Outlet } from "react-router-dom"
import { Menu, PanelLeftClose, PanelLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCrucibleStore } from "@/stores/crucibleStore"
import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Sidebar } from "./Sidebar"
import { Breadcrumbs } from "./Breadcrumbs"
import { Toaster as SonnerToaster } from "sonner"

export function DashboardLayout() {
  const { sidebarOpen, toggleSidebar } = useCrucibleStore()

  return (
    <TooltipProvider delayDuration={300}>
      <div className="relative min-h-screen bg-background text-foreground">
        {/* Desktop sidebar */}
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {/* Main content area */}
        <div
          className={cn(
            "transition-all duration-300 ease-in-out",
            "lg:ml-[280px]",
            !sidebarOpen && "lg:ml-16",
          )}
        >
          {/* Top bar */}
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-sm">
            {/* Mobile menu trigger */}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden text-muted-foreground hover:text-sidebar-accent"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[280px] border-sidebar-border bg-sidebar p-0"
              >
                <Sidebar variant="mobile" />
              </SheetContent>
            </Sheet>

            {/* Desktop toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="hidden lg:inline-flex text-muted-foreground hover:text-sidebar-accent"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeft className="h-4 w-4" />
              )}
            </Button>

            <Breadcrumbs />

            {/* Command palette hint */}
            <div className="ml-auto flex items-center">
              <kbd className="hidden h-6 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
                <span className="text-xs">&#8984;</span>K
              </kbd>
            </div>
          </header>

          {/* Page content */}
          <main className="p-6">
            <Outlet />
          </main>
        </div>
      </div>
      <SonnerToaster position="bottom-center" richColors theme="dark" />
    </TooltipProvider>
  )
}
