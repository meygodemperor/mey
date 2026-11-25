"use client"

import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { Plus, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { PageShell } from "@/components/crucible/PageShell"
import { DataTable } from "@/components/data-table/data-table"
import { DataTableFacetedFilter } from "@/components/data-table/data-table-faceted-filter"
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { useItemStore } from "@/stores/itemStore"
import { useCrucibleStore } from "@/stores/crucibleStore"
import { getRarity } from "@/lib/rarity"
import type { ColumnDef } from "@tanstack/react-table"
import type { Item } from "@/stores/itemStore"

const BASE_TYPE_OPTIONS = [
  { label: "Weapon", value: "weapon" },
  { label: "Armor", value: "armor" },
  { label: "Relic", value: "relic" },
  { label: "Consumable", value: "consumable" },
  { label: "Material", value: "material" },
]

const SOURCE_OPTIONS = [
  { label: "Crafting", value: "crafting" },
  { label: "Loot", value: "loot" },
  { label: "Quest", value: "quest" },
  { label: "Shop", value: "shop" },
  { label: "Event", value: "event" },
]

const TIER_OPTIONS = [1, 2, 3, 4, 5].map((t) => ({
  label: `Tier ${t}`,
  value: String(t),
}))

function formatDate(dateStr: string) {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export default function ItemList() {
  const navigate = useNavigate()
  const { items, loading } = useItemStore()
  const setCurrentPage = useCrucibleStore((s) => s.setCurrentPage)
  const [searchText, setSearchText] = useState("")
  const [tierFilter, setTierFilter] = useState<string[]>([])
  const [baseTypeFilter, setBaseTypeFilter] = useState<string[]>([])
  const [sourceFilter, setSourceFilter] = useState<string[]>([])

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (searchText) {
        const q = searchText.toLowerCase()
        if (!item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q))
          return false
      }
      if (tierFilter.length > 0 && !tierFilter.includes(String(item.tier))) return false
      if (baseTypeFilter.length > 0 && !baseTypeFilter.includes(item.baseType)) return false
      if (sourceFilter.length > 0 && !sourceFilter.includes(item.source)) return false
      return true
    })
  }, [items, searchText, tierFilter, baseTypeFilter, sourceFilter])

  const columns: ColumnDef<Item>[] = [
    {
      id: "name",
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Name" />
      ),
      cell: ({ row }) => {
        const item = row.original
        const rarity = getRarity(item.tier as 1 | 2 | 3 | 4 | 5)
        return (
          <div className="flex items-center gap-3">
            {item.image ? (
              <img
                src={item.image}
                alt=""
                className="h-8 w-8 rounded object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded bg-[#1a3a24] text-[10px] text-[#7a8680]">
                ?
              </div>
            )}
            <span className="font-medium" style={{ color: rarity.color }}>
              {item.name}
            </span>
          </div>
        )
      },
    },
    {
      id: "tier",
      accessorKey: "tier",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Tier" />
      ),
      cell: ({ row }) => {
        const tier = row.original.tier
        const rarity = getRarity(tier as 1 | 2 | 3 | 4 | 5)
        return (
          <Badge
            variant="outline"
            className="font-mono text-xs"
            style={{
              borderColor: `${rarity.color}40`,
              color: rarity.color,
            }}
          >
            T{tier}
          </Badge>
        )
      },
      filterFn: (row, id, filterValues) => {
        return filterValues.includes(String(row.getValue(id)))
      },
    },
    {
      id: "baseType",
      accessorKey: "baseType",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Base Type" />
      ),
      cell: ({ row }) => (
        <span className="capitalize text-[#7a8680]">
          {row.original.baseType}
        </span>
      ),
    },
    {
      id: "source",
      accessorKey: "source",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Source" />
      ),
      cell: ({ row }) => (
        <span className="capitalize text-[#7a8680]">
          {row.original.source}
        </span>
      ),
    },
    {
      id: "ilvl",
      accessorKey: "ilvl",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="iLvl" />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.ilvl}</span>
      ),
    },
    {
      id: "priceFate",
      accessorKey: "priceFate",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Price" />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-sm text-[#22e06a]">
          {row.original.priceFate > 0
            ? `${row.original.priceFate} Fate`
            : "—"}
        </span>
      ),
    },
    {
      id: "createdAt",
      accessorKey: "createdAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created" />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-[#7a8680]">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
  ]

  return (
    <PageShell
      title="Items"
      description="Browse and manage all game items"
      actions={
        <Button onClick={() => navigate("/items/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Item
        </Button>
      }
      isLoading={loading}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a8680]" />
            <Input
              placeholder="Search items..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-9"
            />
          </div>
          <DataTableFacetedFilter
            title="Tier"
            options={TIER_OPTIONS}
          />
          <DataTableFacetedFilter
            title="Base Type"
            options={BASE_TYPE_OPTIONS}
          />
          <DataTableFacetedFilter
            title="Source"
            options={SOURCE_OPTIONS}
          />
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          onRowClick={(row) => navigate(`/items/${row.id}`)}
        />
      </motion.div>
    </PageShell>
  )
}
