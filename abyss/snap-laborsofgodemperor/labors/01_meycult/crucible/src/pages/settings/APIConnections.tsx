"use client"

import { useState } from "react"
import { useSettingStore } from "@/stores/settingStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Trash2, Plug, Eye, EyeOff } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

function generateId() {
  return `api_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function APIConnections() {
  const { apiConnections, addApiConnection, removeApiConnection } = useSettingStore()
  const [open, setOpen] = useState(false)
  const [masked, setMasked] = useState<Record<string, boolean>>({})
  const [form, setForm] = useState({ name: "", url: "", key: "" })

  const handleAdd = () => {
    if (!form.name || !form.url) return
    addApiConnection({
      id: generateId(),
      name: form.name,
      url: form.url,
      key: form.key,
      enabled: true,
    })
    setForm({ name: "", url: "", key: "" })
    setOpen(false)
  }

  return (
    <PageShell
      title="Settings"
      description="API Connections"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Plus className="mr-1 h-4 w-4" />
              Add Connection
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New API Connection</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Polymarket API"
                />
              </div>
              <div className="space-y-1.5">
                <Label>URL</Label>
                <Input
                  value={form.url}
                  onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://api.example.com/v2"
                />
              </div>
              <div className="space-y-1.5">
                <Label>API Key</Label>
                <Input
                  type="password"
                  value={form.key}
                  onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
                  placeholder="sk-..."
                />
              </div>
              <Button className="w-full" onClick={handleAdd}>
                Add Connection
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      <AnimatePresence mode="popLayout">
        {apiConnections.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
            <Plug className="h-8 w-8" />
            <p className="text-sm">No API connections configured</p>
          </div>
        )}
        <div className="space-y-3">
          {apiConnections.map((conn) => (
            <motion.div
              key={conn.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      conn.enabled ? "bg-crucible-yes-bg text-crucible-yes" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Plug className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{conn.name}</p>
                      <Badge
                        variant={conn.enabled ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {conn.enabled ? "Active" : "Disabled"}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {masked[conn.id]
                        ? conn.url
                        : conn.url.replace(/\/\/(.+?)(:|@)/, "//***$2")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() =>
                        setMasked((m) => ({ ...m, [conn.id]: !m[conn.id] }))
                      }
                    >
                      {masked[conn.id] ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                    <Switch
                      checked={conn.enabled}
                      onCheckedChange={() => {
                        const updated = apiConnections.map((c) =>
                          c.id === conn.id ? { ...c, enabled: !c.enabled } : c,
                        )
                        useSettingStore.setState({ apiConnections: updated })
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-crucible-no hover:text-crucible-no"
                      onClick={() => removeApiConnection(conn.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </AnimatePresence>
    </PageShell>
  )
}
