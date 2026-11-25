"use client"

import { useState } from "react"
import { useSettingStore } from "@/stores/settingStore"
import { PageShell } from "@/components/crucible/PageShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Users } from "lucide-react"

const roleConfig: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  admin: { label: "Admin", variant: "default" },
  editor: { label: "Editor", variant: "secondary" },
  viewer: { label: "Viewer", variant: "outline" },
}

function generateId() {
  return `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function UserManagement() {
  const { users, setUsers } = useSettingStore()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ email: "", role: "viewer" as "admin" | "editor" | "viewer" })

  const handleAdd = () => {
    if (!form.email) return
    setUsers([
      ...users,
      {
        id: generateId(),
        email: form.email,
        role: form.role,
        lastActive: new Date().toISOString(),
      },
    ])
    setForm({ email: "", role: "viewer" })
    setOpen(false)
  }

  const handleRoleChange = (id: string, role: "admin" | "editor" | "viewer") => {
    setUsers(users.map((u) => (u.id === id ? { ...u, role } : u)))
  }

  return (
    <PageShell
      title="Settings"
      description="User Management"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Plus className="mr-1 h-4 w-4" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="user@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, role: v as "admin" | "editor" | "viewer" }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleAdd}>
                Add User
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      {users.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
          <Users className="h-8 w-8" />
          <p className="text-sm">No users configured</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Last Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const role = roleConfig[user.role]
              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.email}</TableCell>
                  <TableCell>
                    <Select
                      value={user.role}
                      onValueChange={(v) =>
                        handleRoleChange(user.id, v as "admin" | "editor" | "viewer")
                      }
                    >
                      <SelectTrigger className="h-8 w-32">
                        <SelectValue>
                          <Badge
                            variant={role?.variant || "outline"}
                            className="mr-1 text-[10px]"
                          >
                            {role?.label || user.role}
                          </Badge>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">
                          <Badge variant="default" className="text-[10px]">
                            Admin
                          </Badge>
                        </SelectItem>
                        <SelectItem value="editor">
                          <Badge variant="secondary" className="text-[10px]">
                            Editor
                          </Badge>
                        </SelectItem>
                        <SelectItem value="viewer">
                          <Badge variant="outline" className="text-[10px]">
                            Viewer
                          </Badge>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(user.lastActive).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </PageShell>
  )
}
