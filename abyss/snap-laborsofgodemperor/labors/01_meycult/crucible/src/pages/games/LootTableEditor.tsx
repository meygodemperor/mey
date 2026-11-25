import { useParams } from "react-router-dom";
import { useGameStore } from "@/stores/gameStore";
import { useItemStore } from "@/stores/itemStore";
import { PageShell } from "@/components/crucible/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useState } from "react";
import type { LootTable, LootTableEntry } from "@/stores/gameStore";
import { Plus, Trash2, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

export function LootTableEditor() {
  const { slug } = useParams<{ slug: string }>();
  const game = useGameStore((s) => s.games.find((g) => g.slug === slug));
  const addLootTable = useGameStore((s) => s.addLootTable);
  const updateGame = useGameStore((s) => s.updateGame);
  const items = useItemStore((s) => s.items);
  const [newTableOpen, setNewTableOpen] = useState(false);
  const [tableName, setTableName] = useState("");

  if (!game) {
    return <PageShell title="Loot Tables" description="Game not found." actions={undefined}>
      <div>Game not found.</div>
    </PageShell>;
  }

  const g = game;

  function handleCreateTable() {
    if (!tableName.trim()) return;
    addLootTable(slug!, {
      id: `loot_${Date.now()}`,
      name: tableName,
      entries: [],
    });
    setTableName("");
    setNewTableOpen(false);
  }

  function handleUpdateEntries(index: number, entries: LootTableEntry[]) {
    const tables = [...g.lootTables];
    tables[index] = { ...tables[index], entries };
    updateGame(slug!, { lootTables: tables });
  }

  function handleAddEntry(tableIndex: number) {
    const tables = [...g.lootTables];
    tables[tableIndex] = {
      ...tables[tableIndex],
      entries: [
        ...tables[tableIndex].entries,
        { itemId: "", itemName: "", weight: 1000, guaranteed: false },
      ],
    };
    updateGame(slug!, { lootTables: tables });
  }

  function handleRemoveEntry(tableIndex: number, entryIndex: number) {
    const tables = [...g.lootTables];
    tables[tableIndex] = {
      ...tables[tableIndex],
      entries: tables[tableIndex].entries.filter((_, i) => i !== entryIndex),
    };
    updateGame(slug!, { lootTables: tables });
  }

  function handleEntryChange(
    tableIndex: number,
    entryIndex: number,
    field: keyof LootTableEntry,
    value: string | number | boolean,
  ) {
    const tables = [...g.lootTables];
    const entries = [...tables[tableIndex].entries];
    entries[entryIndex] = { ...entries[entryIndex], [field]: value };
    tables[tableIndex] = { ...tables[tableIndex], entries };
    updateGame(slug!, { lootTables: tables });
  }

  return (
    <PageShell
      title="Loot Tables"
      description={`Managing loot for ${g.name}`}
      actions={
        <Dialog open={newTableOpen} onOpenChange={setNewTableOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> New Table
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Loot Table</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Table Name</Label>
                <Input
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  placeholder="e.g. Combat Rewards"
                />
              </div>
              <Button onClick={handleCreateTable}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-6">
        {g.lootTables.map((table, ti) => (
          <motion.div
            key={table.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-heading">{table.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {table.entries.map((entry, ei) => (
                  <div
                    key={ei}
                    className="flex items-center gap-3 p-3 rounded border border-border bg-muted/30"
                  >
                    <Select
                      value={entry.itemId}
                      onValueChange={(v) => {
                        const item = items.find((i) => i.id === v);
                        handleEntryChange(ti, ei, "itemId", v);
                        handleEntryChange(
                          ti,
                          ei,
                          "itemName",
                          item?.name ?? v,
                        );
                      }}
                    >
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Select item" />
                      </SelectTrigger>
                      <SelectContent>
                        {items.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground">Weight</Label>
                      <Input
                        type="number"
                        value={entry.weight}
                        onChange={(e) =>
                          handleEntryChange(
                            ti,
                            ei,
                            "weight",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="w-20"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground">%</Label>
                      <span className="text-sm font-mono tabular-nums w-12">
                        {((entry.weight / Math.max(1, table.entries.reduce((s, e) => s + e.weight, 0))) * 100).toFixed(1)}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        handleEntryChange(ti, ei, "guaranteed", !entry.guaranteed)
                      }
                      className={`p-1.5 rounded transition-colors ${
                        entry.guaranteed
                          ? "text-crucible-accent bg-crucible-accent/10"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4" />
                    </button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveEntry(ti, ei)}
                    >
                      <Trash2 className="h-4 w-4 text-crucible-no" />
                    </Button>
                  </div>
                ))}

                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => handleAddEntry(ti)}
                >
                  <Plus className="h-3 w-3" /> Add Entry
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        {g.lootTables.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No loot tables yet. Create one to start defining drop distributions.</p>
          </div>
        )}
      </div>
    </PageShell>
  );
}
