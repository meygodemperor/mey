import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { createPokemonTemplate } from "@/lib/pokemonTemplateFactory";
import { PageShell } from "@/components/crucible/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, Copy, FileDown, FileUp, Sparkles } from "lucide-react";

export default function CardTemplateList() {
  const navigate = useNavigate();
  const templates = useCardTemplateStore((s) => s.templates);
  const deleteTemplate = useCardTemplateStore((s) => s.deleteTemplate);
  const duplicateTemplate = useCardTemplateStore((s) => s.duplicateTemplate);
  const selectTemplate = useCardTemplateStore((s) => s.selectTemplate);
  const newTemplate = useCardTemplateStore((s) => s.newTemplate);
  const loadTemplates = useCardTemplateStore((s) => s.loadTemplates);
  const exportYaml = useCardTemplateStore((s) => s.exportYaml);
  const importYaml = useCardTemplateStore((s) => s.importYaml);
  const addTemplate = useCardTemplateStore((s) => s.addTemplate);

  const [newName, setNewName] = useState("");
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");

  useState(() => {
    loadTemplates();
  });

  function handleCreate() {
    if (!newName.trim()) return;
    newTemplate(newName.trim());
    setNewName("");
    setNewDialogOpen(false);
  }

  function handleCreatePokemon() {
    if (!newName.trim()) return;
    const tmpl = createPokemonTemplate(newName.trim(), "Water");
    addTemplate(tmpl);
    setNewName("");
    setNewDialogOpen(false);
  }

  function handleEdit(template: typeof templates[0]) {
    selectTemplate(template);
    navigate(`/cards/editor/${encodeURIComponent(template.metadata.name)}`);
  }

  function handleExport(template: typeof templates[0]) {
    const yamlText = exportYaml(template);
    const blob = new Blob([yamlText], { type: "text/yaml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template.metadata.name.replace(/\s+/g, "_").toLowerCase()}.yaml`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport() {
    const parsed = importYaml(importText);
    if (parsed) {
      addTemplate(parsed);
      setImportText("");
      setImportError("");
      setImportDialogOpen(false);
    } else {
      setImportError("Invalid YAML template file.");
    }
  }

  return (
    <PageShell
      title="Card Editor"
      description="Create and manage card templates"
      actions={
        <div className="flex gap-2">
          <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <FileUp className="h-4 w-4" /> Import
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Import Template</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>YAML Content</Label>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    className="mt-1 h-48 w-full rounded border border-border bg-background p-3 font-mono text-sm text-foreground"
                    placeholder="Paste YAML template here..."
                  />
                </div>
                {importError && (
                  <p className="text-sm text-crucible-no">{importError}</p>
                )}
                <Button onClick={handleImport}>Import</Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={newDialogOpen} onOpenChange={setNewDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> New Template
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Template</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Template Name</Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Tarot Major Arcana"
                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleCreate}>Create Generic</Button>
                  <Button
                    variant="secondary"
                    className="gap-2"
                    onClick={handleCreatePokemon}
                  >
                    <Sparkles className="h-4 w-4" /> Pokémon Card
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      {templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg text-muted-foreground">No templates yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first card template to get started
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              setNewDialogOpen(true);
            }}
          >
            Create Template
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template, i) => (
            <motion.div
              key={template.metadata.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card
                className="group cursor-pointer transition-all hover:border-crucible-accent/50 hover:shadow-lg hover:shadow-crucible-accent/5"
                onClick={() => handleEdit(template)}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="font-heading text-base">
                    {template.metadata.name}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {template.metadata.card_width}×{template.metadata.card_height}px ·{" "}
                    {template.metadata.dpi} DPI · {template.layers.length} layers
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateTemplate(template);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleExport(template);
                      }}
                    >
                      <FileDown className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-crucible-no opacity-0 group-hover:opacity-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Template</AlertDialogTitle>
                          <AlertDialogDescription>
                            Delete "{template.metadata.name}"? This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteTemplate(template.metadata.name)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
